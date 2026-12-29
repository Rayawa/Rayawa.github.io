// Real visits and history traversal through the portfolio, served by browser-site.cjs.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

const locales = ['zh-CN', 'fr', 'en'];
const journeys = [
    { width: 390, height: 844, open: 'cover', filter: 'featured' },
    { width: 768, height: 1024, open: 'title', filter: 'harmony-ascend', reduced: true },
    { width: 1280, height: 720, open: 'keyboard', filter: 'featured', reduced: true },
    { width: 1920, height: 1080, open: 'preview', filter: 'harmony-ascend' }
].flatMap(device => locales.map((lang, i) => ({
    ...device, lang, next: locales[(i + (device.open === 'preview' ? 2 : 1)) % locales.length]
})));

const pathFor = language => site + (language === 'zh-CN' ? '' : language + '/');
const project = 'projects/SmartShed.html';

async function journey(browser, engine, { width, height, lang, next, open, filter, reduced }) {
    const touch = width <= 800;
    const layout = open === 'cover' || open === 'keyboard' ? 'grid' : 'index';
    const context = await localContext(browser, {
        viewport: { width, height }, hasTouch: touch, isMobile: touch && engine !== 'firefox',
        reducedMotion: reduced ? 'reduce' : 'no-preference'
    });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        const errors = [];
        page.on('pageerror', error => errors.push([page.url(), error.name, error.message]));
        page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
        const menu = page.locator('#home-menu-button');
        const picker = page.locator('.project-picker select');
        const card = page.locator('[data-project-card]').filter({ has: page.locator('h4 a[href$="SmartShed.html"]') });
        const title = card.locator('h4 a');
        const top = locator => locator.evaluate(el => el.getBoundingClientRect().top);
        const rows = () => page.locator('[data-project-card]:visible h4 a').evaluateAll(
            links => links.map(link => link.pathname.split('/').pop()));

        async function activate(locator) {
            if (touch) return locator.tap();
            if (open === 'keyboard') return locator.press('Enter');
            return locator.click();
        }

        // Let fonts, pageshow and native fragment restoration finish before measuring Back.
        async function ready(url) {
            await page.waitForURL(url);
            await page.evaluate(async () => {
                await document.fonts.ready;
                for (let i = 0; i < 3; ++i) await new Promise(requestAnimationFrame);
            });
            await page.waitForFunction(() => !document.documentElement.hasAttribute('data-route'));
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), url);
        }

        async function at(id) {
            await page.waitForFunction(id => {
                const target = document.getElementById(id);
                if (!target || location.hash !== '#' + id) return false;
                const edge = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) +
                    (parseFloat(getComputedStyle(target).scrollMarginTop) || 0);
                return Math.abs(target.getBoundingClientRect().top - edge) < 2;
            }, id).catch(error => { throw new Error(`Could not reach #${id} at ${page.url()}`, { cause: error }); });
            // A wheel event on the last frame of a smooth jump can be lost.
            await page.evaluate(() => new Promise(requestAnimationFrame));
        }

        async function visitSection(language, id) {
            const link = page.locator('#home-nav-links a[href$="#' + id + '"]');
            if (touch) {
                await activate(menu);
                assert.equal(await menu.getAttribute('aria-expanded'), 'true');
                assert.ok(await link.isVisible());
            }
            await activate(link);
            await ready(pathFor(language) + 'index.html#' + id);
            await at(id);
            if (touch) assert.equal(await menu.getAttribute('aria-expanded'), 'false');
        }

        async function switchLanguage(language, destination) {
            await activate(page.locator(`.home-languages a[hreflang="${language}"]`));
            await ready(pathFor(language) + destination);
            assert.equal(await page.locator('html').getAttribute('lang'), language);
            assert.equal(await page.locator('.home-languages [aria-current=page]').getAttribute('hreflang'), language);
        }

        async function checkList(expected) {
            assert.equal(await page.locator('#projects').getAttribute('data-layout'), layout);
            assert.equal(await page.locator('[data-project-tab][aria-pressed=true]').getAttribute('data-project-tab'), filter);
            assert.equal(await picker.inputValue(), filter);
            assert.deepEqual(await rows(), expected);
            assert.equal(await page.locator('.home-archive-item:visible').count(), 0);
        }

        const home = pathFor(lang) + 'index.html';
        await page.goto(home);
        await page.waitForSelector('body.home-ready:not(.fonts-loading)');
        await visitSection(lang, 'bridge-projects');
        await activate(page.locator('#bridge-projects .home-scroll-cue'));
        await at('projects');
        await activate(page.locator(`[data-project-layout="${layout}"]`));
        if (touch) assert.ok(await picker.isVisible(), 'a compact filter is available');
        if (await picker.isVisible()) await picker.selectOption(filter);
        else await activate(page.locator(`[data-project-tab="${filter}"]`));
        const expected = await rows();
        assert.equal(expected.length, filter === 'featured' ? 6 : 8);
        if (reduced) assert.equal(await page.locator('#main-projects-list').evaluate(el => el.getAnimations().length), 0);
        await checkList(expected);
        await page.waitForFunction(() => !document.getElementById('main-projects-list').getAnimations().length);

        // Measure the actual row or cover before leaving. The sticky preview's
        // position is unrelated to the row that should return to the reader.
        if (open !== 'preview') assert.ok(await card.locator('.home-project-desc').isVisible());
        const marker = open === 'cover' ? card.locator('.home-project-media') : title;
        await marker.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        if (open === 'preview') {
            await title.hover();
            await page.locator('.has-exhibit .project-exhibit-link[href$="SmartShed.html"]').waitFor();
        }
        const before = await top(marker);
        assert.ok(before > 100 && before < height - 40, 'project is on screen before leaving');
        await activate(open === 'preview' ? page.locator('.project-exhibit-link') : marker);
        await ready(pathFor(lang) + project);
        await page.goBack();
        await ready(home + '#projects');
        await checkList(expected);
        if (open !== 'preview') assert.ok(await card.locator('.home-project-desc').isVisible());
        const after = await top(marker);
        assert.ok(Math.abs(after - before) < 3, `project moved from ${before} to ${after} on Back`);
        if (open === 'preview') {
            assert.equal(await page.getAttribute('.project-exhibit-link', 'href'), await title.getAttribute('href'));
        }

        // Forward into the article. Change languages midway through it, then
        // use the translated site's Projects link instead of retracing history.
        await page.goForward();
        await ready(pathFor(lang) + project);
        const chapters = page.locator('.chapter-picker select');
        const chapter = page.locator('.pe-toc a[href="#ch-embedded"]');
        // Tablet chapter links can all fit on one line, depending on the language.
        if (width < 480) assert.ok(await chapters.isVisible(), 'a compact chapter menu is available');
        if (await chapters.isVisible()) await chapters.selectOption('#ch-embedded');
        else await activate(chapter);
        await at('ch-embedded');
        await switchLanguage(next, project + '#ch-embedded');
        await at('ch-embedded');
        assert.equal(await chapter.getAttribute('aria-current'), 'location');
        assert.equal(await chapters.inputValue(), '#ch-embedded');
        const bar = await page.locator('.pe-toc').boundingBox();
        const gap = await top(page.locator('#ch-embedded')) - bar.y - bar.height;
        assert.ok(gap >= 0 && gap < 30, 'chapter heading clears the sticky controls');
        await visitSection(next, 'projects');
        await checkList(expected);

        await visitSection(next, 'pillars');
        await activate(page.locator('#pillars .home-pillar-link[href="#about"]'));
        await at('about');
        await activate(page.locator('.home-chapter-anchor a[href="#about-summary"]'));
        await at('about-summary');
        assert.equal(await page.locator('#about-details-full .home-ledger-row:visible').count(), 4);
        assert.equal(await page.locator('main details, main summary').count(), 0);
        await activate(page.locator('.home-chapter-anchor a[href="#aboutTextBlock"]'));
        await at('aboutTextBlock');
        assert.equal(await page.locator('#aboutTextBlock nav').count(), 0);
        // Old paragraph bookmarks and language transfers still use these IDs.
        await page.goto(pathFor(next) + 'index.html#bio-06');
        await at('bio-06');
        if (touch) {
            await switchLanguage(lang, 'index.html#bio-06');
            await at('bio-06');
            assert.ok(await page.locator('#about-details-full dl').isVisible());
            await checkList(expected);
        } else {
            const paragraph = page.locator('#bio-07');
            const line = await page.locator('#navbar').evaluate(el => el.offsetHeight + 8);
            await page.mouse.move(width / 2, height / 2);
            await page.mouse.wheel(0, Math.round(await top(paragraph)) - line);
            await page.waitForFunction(y =>
                Math.abs(document.getElementById('bio-07').getBoundingClientRect().top - y) < 3, line);
            const position = await top(paragraph);
            assert.equal(new URL(page.url()).hash, '#bio-06');
            await switchLanguage(lang, 'index.html#bio-07');
            await at('bio-07');
            await checkList(expected);
            await page.goBack();
            await ready(pathFor(next) + 'index.html#bio-06');
            assert.ok(Math.abs(await top(paragraph) - position) < 3, 'Back restores the reading position');
        }
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

runChecks(async (browser, engine) => {
    const failures = [];
    for (const test of journeys) {
        const label = `${engine} ${test.lang}→${test.next} ${test.width}×${test.height} ${test.open}`;
        try {
            await journey(browser, engine, test);
            console.log(label, 'reading passed');
        } catch (error) {
            console.error(label, error);
            failures.push(label);
        }
    }
    if (failures.length) throw new Error('Reading checks failed for ' + failures.join(', '));
}).catch(error => { console.error(error); process.exitCode = 1; });
