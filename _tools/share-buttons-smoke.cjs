// Check the complete Web Share payload on every footer. No native sheet or clipboard is used.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');
const { pages, viewer } = require('./metadata.cjs');

const footers = pages().filter(file => file !== viewer && file !== '404.html' && !file.endsWith('/gene.html'));
const samples = footers.filter(file => file.endsWith('index.html') || file.endsWith('projects/idv.html'));
const modes = ['native', 'legacy', 'cancel', 'native-denial', 'no-share', 'no-can-share', 'clipboard-denial', 'no-clipboard'];

// Playwright installs these replacements before any page script gets a chance to share.
function mockSharing() {
    const mode = new URL(location.href).searchParams.get('scenario');
    const calls = [];
    const share = async data => {
        calls.push({ share: data });
        if (mode === 'cancel') throw new DOMException('Declined', 'AbortError');
        if (mode === 'native-denial') throw new DOMException('Denied', 'NotAllowedError');
    };
    const canShare = data => {
        calls.push({ canShare: data });
        if (mode === 'no-can-share') throw new DOMException('Denied', 'NotAllowedError');
        return mode !== 'clipboard-denial' && mode !== 'no-clipboard';
    };
    const clipboard = {
        async writeText(url) {
            calls.push({ copy: url });
            if (mode === 'clipboard-denial') throw new DOMException('Denied', 'NotAllowedError');
        }
    };
    Object.defineProperties(navigator, {
        share: { value: mode === 'no-share' ? undefined : share },
        // Older implementations expose share() without canShare().
        canShare: { value: mode === 'legacy' ? undefined : canShare },
        clipboard: { value: mode === 'no-clipboard' ? undefined : clipboard }
    });
    window.shareProbe = { calls };
}

async function checkPage(page, file, mode) {
    const url = 'https://rayawa.top/' + file.replace(/(^|\/)index\.html$/, '$1');
    const label = file + ' ' + mode;
    await page.goto(site + file + '?scenario=' + mode + '&utm_source=local-check#site-footer',
        { waitUntil: 'domcontentloaded' });
    assert.ok(await page.evaluate(() => !!window.shareProbe), label);
    const title = await page.locator('meta[property="og:title"]').getAttribute('content');
    assert.ok(title, label);
    await page.locator('.footer-share').click();
    const result = await page.evaluate(() => {
        const output = document.querySelector('.share-result');
        const input = output.querySelector('input');
        return {
            calls: window.shareProbe.calls,
            status: output.textContent,
            copied: document.querySelector('.footer-share').dataset.copied,
            input: input?.value || null,
            selected: !!input && document.activeElement === input &&
                input.selectionStart === 0 && input.selectionEnd === input.value.length
        };
    });

    const calls = [];
    if (mode !== 'legacy' && mode !== 'no-share') calls.push({ canShare: { title, url } });
    if (['native', 'legacy', 'cancel', 'native-denial'].includes(mode)) calls.push({ share: { title, url } });
    if (['no-share', 'no-can-share', 'clipboard-denial'].includes(mode)) calls.push({ copy: url });
    assert.deepEqual(result.calls, calls, label);
    if (['native-denial', 'clipboard-denial', 'no-clipboard'].includes(mode)) {
        assert.equal(result.input, url, label);
        assert.ok(result.selected, label);
    } else {
        assert.equal(result.input, null, label);
        assert.equal(result.status, ['no-share', 'no-can-share'].includes(mode) ? result.copied : '', label);
    }
}

async function check(browser, engine) {
    const context = await localContext(browser, {
        viewport: { width: 390, height: 844 }, reducedMotion: 'reduce'
    });
    let count = 0;
    try {
        // Keep layout and scripts, skipping media and all non-local or non-GET requests.
        await context.route('**/*', route => {
            const request = route.request();
            if (request.method() !== 'GET' || !request.url().startsWith(site) ||
                !['document', 'script', 'stylesheet', 'font'].includes(request.resourceType())) {
                return route.fulfill({ status: 204 });
            }
            return route.fallback();
        });
        await context.addInitScript(mockSharing);
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        for (const mode of modes) {
            for (const file of mode === 'native' ? footers : samples) {
                await checkPage(page, file, mode);
                count++;
            }
        }
        console.log('%s %s passed %d mocked sharing checks.', engine, browser.version(), count);
    } finally {
        await context.close();
    }
}

runChecks(check).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
