// Check the files actually chosen by the browser, including slow and failed loads.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

async function loaded(page) {
    await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    await page.waitForFunction(() => !document.body.classList.contains('fonts-loading'));
}

async function check(browser) {
    const context = await localContext(browser, { viewport: {width: 1366, height: 768}, reducedMotion: 'reduce' });
    let release;
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(10000);
        const errors = [];
        const fonts = new Set();
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => {
            const match = response.url().match(/\/(?:chinese-fonts|archivo)\/([\w-]+)\.woff2/);
            if (match) fonts.add(match[1]);
        });
        for (const [file, expected] of [
            ['', ['chapter-latin', 'home-display-sc', 'home-text-sc']],
            ['en/', ['chapter-latin', 'labels-sc']], ['fr/', ['chapter-latin', 'labels-sc']],
            ['life/books.html', ['display-sc', 'text-sc']],
            ['fr/projects/Hi3861-readme.html', ['text-sc']]
        ]) {
            fonts.clear();
            await page.goto(site + file);
            if (file.endsWith('Hi3861-readme.html')) await page.waitForSelector('.pe-toc a[href="#quick-start"]');
            await loaded(page);
            assert.deepEqual([...fonts].sort(), expected, file || '/');
        }

        // Hold the body font in flight. Both the first wheel turn and
        // native links must work before the font succeeds or fails.
        for (const mode of ['wheel', 'link', 'failure']) {
            const wheel = mode === 'wheel';
            await page.emulateMedia({reducedMotion: wheel ? 'no-preference' : 'reduce'});
            const gate = new Promise(resolve => { release = resolve; });
            const font = '**/chinese-fonts/home-text-sc.woff2*';
            await page.route(font, async route => {
                await gate;
                if (mode === 'failure') await route.abort('failed');
                else await route.fallback();
            });
            const pending = page.waitForRequest(font);
            await page.goto(site + '?test=' + mode, {waitUntil: 'domcontentloaded'});
            await pending;
            if (wheel) {
                await page.waitForSelector('html:not(.is-opening)');
                await page.mouse.move(120, 400);
                await page.mouse.wheel(0, 120);
                await page.waitForFunction(() => Math.abs(scrollY - innerHeight) <= 1);
            } else {
                await page.click('.home-nav-links a[href="#bridge-projects"]');
            }
            await page.waitForFunction(() => !document.body.classList.contains('fonts-loading'));
            release();
            await loaded(page);
            await page.unroute(font);
            await page.waitForFunction(id => Math.abs(document.getElementById(id).getBoundingClientRect().top) <= 2,
                wheel ? 'overview' : 'bridge-projects');
            if (wheel) {
                await page.mouse.wheel(0, -120);
                await page.waitForFunction(() => scrollY < 2);
            } else {
                assert.equal(await page.locator('.home-nav-links [aria-current]').getAttribute('href'), '#bridge-projects');
            }
        }
        assert.deepEqual(errors, []);
    } finally {
        release?.();
        await context.close();
    }
}

runChecks(async (browser, engine) => {
    await check(browser);
    console.log(engine, 'font checks passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
