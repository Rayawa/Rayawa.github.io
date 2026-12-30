// Verify both the collection and the per-row preview, including variable-length captions.
const assert = require('node:assert/strict');
const { localContext, site, runChecks } = require('./browser-site.cjs');

const sizes = [
    [320, 568], [390, 844], [667, 375], [700, 900], [701, 900], [768, 1024],
    [844, 390], [959, 720], [960, 680], [1024, 768], [1100, 780], [1101, 781],
    [1180, 820], [1366, 768], [1600, 800], [1920, 1080]
];

async function inspect() {
    const section = document.querySelector('#projects');
    const one = selector => section.querySelector(selector);
    const all = selector => Array.from(section.querySelectorAll(selector));
    const visible = el => el.getClientRects().length && getComputedStyle(el).visibility === 'visible';
    const settled = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const select = one('.project-picker select');
    const cards = all('[data-project-card]');
    const other = all('.home-archive-item');
    const labels = all('[data-project-tab]');
    if (one('details, summary, #project-descriptions')) throw Error('Unexpected project disclosure');
    let count = 0;
    await document.fonts.ready;
    await settled();
    if (Boolean(visible(select)) === Boolean(visible(labels[0]))) throw Error('Expected one filter control');

    for (const button of all('[data-project-layout]')) {
        button.click();
        for (const tab of labels) {
            const key = tab.dataset.projectTab;
            function check(result, message) {
                if (!result) throw Error(`${innerWidth}×${innerHeight} ${section.dataset.layout} ${key} ${message}`);
            }
            if (visible(select)) {
                select.value = key;
                select.dispatchEvent(new Event('change'));
            } else tab.click();
            const wanted = cards.filter(card => key === 'all' || key === 'all-main' ||
                (key === 'featured' ? card.dataset.featured === 'true' : card.dataset.categories.split(' ').includes(key)));
            const shown = [...wanted, ...(['archive','all'].includes(key) ? other : [])];
            check(section.dataset.layout === button.dataset.projectLayout && button.ariaPressed === 'true', 'layout');
            check(tab.ariaPressed === 'true' && select.value === key, 'filter synchronization');
            check([...cards, ...other].every(card => Boolean(visible(card)) === shown.includes(card)), 'matching rows');
            check(wanted.every((card, i) => Number(card.querySelector('.home-work-num').textContent) === i + 1), 'numbering');
            check(document.documentElement.scrollWidth <= innerWidth + 1, 'page overflow');
            for (const card of shown) {
                const paired = card.closest('.has-exhibit');
                for (const el of card.querySelectorAll('h4, h4 a, p')) {
                    if ((paired && el.closest('.project-briefing')) || (!paired && el.matches('.home-project-summary'))) {
                        check(!visible(el), 'duplicated brief ' + el.className);
                        continue;
                    }
                    check(visible(el) && el.scrollWidth <= el.clientWidth + 2, 'clipped ' + el.innerText.slice(0, 55));
                }
                if (other.includes(card)) {
                    check(card.querySelectorAll('.home-project-stack span').length >= 2, 'archive tags');
                    check(Boolean(card.querySelector('a[href]')) !== card.matches('.is-static'), 'archive destination');
                }
            }
            count++;
        }
        labels[0].click();
        await settled();
        const title = one('#projects-title');
        const header = one('.home-projects-header');
        const positions = [];
        for (const card of [cards[5], cards[9]]) {
            card.scrollIntoView({block: 'start', behavior: 'instant'});
            await settled();
            const heading = title.getBoundingClientRect();
            const nav = document.getElementById('navbar').getBoundingClientRect();
            const pinned = header.getBoundingClientRect();
            const tools = one('.project-toolbar').getBoundingClientRect();
            if (pinned.top < nav.bottom - 1 || pinned.bottom > innerHeight / 2 + 1 ||
                heading.bottom > pinned.bottom || tools.bottom > pinned.bottom ||
                card.getBoundingClientRect().top < pinned.bottom - 1) {
                throw Error(section.dataset.layout + ' title, filters or focused project covered');
            }
            positions.push(heading.top);
        }
        if (Math.abs(positions[0] - positions[1]) > 1) throw Error('project heading scrolled away');
    }
    return count;
}

async function previewRows() {
    const row = document.querySelectorAll('[data-project-card]');
    const preview = document.querySelector('.has-exhibit .project-exhibit');
    if (!preview) throw Error('Missing paired layout');
    row[5].scrollIntoView({block: 'center', behavior: 'instant'});
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const edge = document.querySelector('.home-projects-header').getBoundingClientRect().bottom;
    for (const card of row) {
        card.dispatchEvent(new PointerEvent('pointermove', { bubbles: true }));
        const box = preview.getBoundingClientRect();
        const name = card.querySelector('h4 a');
        if (document.querySelectorAll('[data-project-card][aria-current="true"]').length !== 1 ||
            !card.matches('.is-previewed[aria-current="true"]') ||
            preview.querySelector('.project-exhibit-link').href !== name.href ||
            preview.querySelector('.project-exhibit-desc').textContent !== card.querySelector('.home-project-desc').textContent.trim() ||
            preview.querySelector('.project-exhibit-stack').textContent !== card.querySelector('.home-project-stack').textContent.trim() ||
            preview.querySelector('.project-current-name').textContent !== name.firstChild.textContent.trim() ||
            preview.querySelector('.home-project-media.is-previewed').href !== name.href) {
            throw Error('Preview does not match ' + name.textContent);
        }
        if (box.bottom > innerHeight - 8 || box.top < edge || preview.scrollHeight > preview.clientHeight + 1 ||
            preview.querySelector('.project-frames').clientHeight < 115) {
            throw Error(`${innerWidth}×${innerHeight} clipped preview ${name.textContent}`);
        }
    }
    return row.length;
}

async function check(browser, engine) {
    const context = await localContext(browser, {reducedMotion: 'reduce'});
    const errors = [];
    let count = 0, previews = 0;
    try {
        const page = await context.newPage();
        page.on('pageerror', error => errors.push(error.message));
        page.setDefaultTimeout(12000);
        for (const language of ['', 'en/', 'fr/']) {
            await page.goto(site + language + '#projects');
            await page.waitForSelector('.home-ready #projects[data-layout]');
            for (const [width, height] of sizes) {
                await page.setViewportSize({width, height});
                try {
                    count += await page.evaluate(inspect);
                    if (width >= 960 && height >= 680) {
                        await page.evaluate(() => {
                            document.querySelector('[data-project-layout=index]').click();
                            document.querySelector('[data-project-tab=all]').click();
                        });
                        previews += await page.evaluate(previewRows);
                    }
                } catch (error) {
                    throw Error(`${language || 'zh'} ${width}×${height} ${error.message}`);
                }
            }
            // Pointer activity and the reading line must never silently change
            // the href the keyboard user is about to activate.
            const links = page.locator('[data-project-card] h4 a');
            const preview = page.locator('.project-exhibit-link');
            await links.nth(3).focus();
            const target = await links.nth(3).getAttribute('href');
            assert.equal(await preview.getAttribute('href'), target);
            await preview.focus();
            await links.nth(5).hover();
            assert.equal(await preview.getAttribute('href'), target);
            await links.nth(5).focus();
            assert.equal(await preview.getAttribute('href'), await links.nth(5).getAttribute('href'));
            const selected = page.locator('[data-project-tab=featured]');
            await selected.click();
            await selected.focus();
            await page.setViewportSize({width: 390, height: 844});
            await page.waitForFunction(() => document.activeElement === document.querySelector('.project-picker select'));
            await page.setViewportSize({width: 1440, height: 900});
            await page.waitForFunction(() => document.activeElement?.dataset.projectTab === 'featured');
            assert.equal(await selected.getAttribute('aria-pressed'), 'true');
            // A wider label can overflow the same rail without a window resize.
            const wideLabels = await page.addStyleTag({content: '.home-filter-btn { font-size: 3rem; }'});
            await page.waitForFunction(() => document.activeElement === document.querySelector('.project-picker select'));
            assert.equal(await page.locator('.project-picker select').inputValue(), 'featured');
            await wideLabels.evaluate(el => el.remove());
            await page.waitForFunction(() => document.activeElement?.dataset.projectTab === 'featured');
        }
        assert.deepEqual(errors, []);
        console.log(engine, count, 'filter/layout states and', previews, 'previews passed');
    } finally {
        await context.close();
    }
}

runChecks(check).catch(error => { console.error(error); process.exitCode = 1; });
