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
            const match = response.url().match(/\/chinese-fonts\/([\w-]+)\.woff2/);
            if (match) fonts.add(match[1]);
        });
        for (const [file, expected] of [
            ['', ['home-display-sc', 'home-text-sc']],
            ['en/', ['labels-sc']], ['fr/', ['labels-sc']],
            ['life/books.html', ['display-sc', 'text-sc']],
            ['fr/projects/Hi3861-readme.html', ['text-sc']]
        ]) {
            fonts.clear();
            await page.goto(site + file);
            if (file.endsWith('Hi3861-readme.html')) await page.waitForSelector('.pe-toc a[href="#quick-start"]');
            await loaded(page);
            assert.deepEqual([...fonts].sort(), expected, file || '/');
        }

        // Hold the body font in flight. A reader can open the project index
        // before it arrives. Check both success and failure.
        for (const fails of [false, true]) {
            const gate = new Promise(resolve => { release = resolve; });
            const font = '**/chinese-fonts/home-text-sc.woff2*';
            await page.route(font, async route => {
                await gate;
                if (fails) await route.abort('failed');
                else await route.fallback();
            });
            const pending = page.waitForRequest(font);
            await page.goto(site + '?test=' + fails, {waitUntil: 'domcontentloaded'});
            await pending;
            await page.click('.home-nav-links a[href="#projects"]');
            await page.waitForFunction(() => !document.body.classList.contains('fonts-loading'));
            release();
            await loaded(page);
            await page.unroute(font);
            await page.waitForFunction(() => Math.abs(document.querySelector('#projects').getBoundingClientRect().top) <= 2);
            assert.equal(await page.locator('.home-nav-links [aria-current]').getAttribute('href'), '#projects');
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
