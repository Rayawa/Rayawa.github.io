// Optional offline browser regression. No server, third-party requests or form submissions.
const assert = require('node:assert/strict');
const path = require('node:path');
const { root } = require('./metadata.cjs');
const playwright = require('playwright-core');
const site = 'http://localhost:8359/';

async function check(browser, reduced) {
    const context = await browser.newContext({
        viewport: { width: 1340, height: 820 },
        reducedMotion: reduced ? 'reduce' : 'no-preference',
        serviceWorkers: 'block'
    });
    const errors = [];
    await context.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.origin !== new URL(site).origin) return route.fulfill({ status: 204 });
        const file = path.resolve(root, '.' + decodeURIComponent(url.pathname), url.pathname.endsWith('/') ? 'index.html' : '');
        if (!file.startsWith(root + path.sep)) return route.abort();
        return route.fulfill({ path: file }).catch(() => route.abort());
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', err => errors.push(err.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });

    async function jump(id) {
        await page.click(`.home-nav-links a[href="#${id}"]`);
        await page.waitForFunction(id => {
            const y = document.getElementById(id).getBoundingClientRect().top;
            return y >= 0 && y < 90 && document.querySelector('.home-nav-links [aria-current]')?.hash === '#' + id;
        }, id);
    }

    try {
        await page.goto(site);
        await page.waitForSelector('#home.is-stage-entered');
        await page.waitForFunction(() => !document.querySelector('#loadingScreen') ||
            getComputedStyle(document.querySelector('#loadingScreen')).visibility === 'hidden');
        assert.equal(await page.locator('#particles-js canvas').count(), reduced ? 0 : 1);
        assert.ok(await page.isVisible('.profile-intro'));
        await page.mouse.move(480, 450);
        await page.mouse.wheel(0, 185);
        await page.waitForFunction(() => scrollY > 140);
        // Detect a delayed snap after the wheel has stopped.
        await page.waitForTimeout(700);
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - 185) < 15);

        await jump('gallery');
        await page.click('[data-collection="journeys"][type=button]');
        await page.click('.gallery-nav.prev');
        await page.waitForSelector('.gallery-slide.active img[data-thumb$="23.webp"]');
        await page.click('.gallery-expand');
        await page.waitForSelector('dialog[open] .gallery-track');
        await page.keyboard.press('ArrowRight');
        await page.waitForSelector('.gallery-slide.active img[data-thumb$="15.webp"]');
        await page.keyboard.press('Escape');
        await page.waitForSelector('#gallery > .home-shell > #galleryCarousel');
        assert.equal(await page.innerText('#home-photo-count'), '01 / 09');

        await jump('projects');
        await page.click('[data-project-tab=archive]');
        const item = page.locator('.home-archive-item a[href$="CarRent.html"]');
        await item.scrollIntoViewIfNeeded();
        await item.click();
        await page.waitForURL('**/projects/CarRent.html');
        await page.goBack();
        await page.waitForSelector('[data-project-tab=archive][aria-pressed=true]');
        await page.waitForFunction(() => {
            const box = document.querySelector('.home-archive-item a[href$="CarRent.html"]').getBoundingClientRect();
            return box.top >= 55 && box.bottom < innerHeight;
        });
        assert.equal(await page.locator('#projects article:visible').count(), 11);
        assert.equal(await page.locator('.gallery-dot').count(), 9);
        assert.equal(await page.getAttribute('#identity-0', 'aria-selected'), 'true');

        await page.goto(site + 'projects/AstraPlusCar.html');
        await page.click('.home-languages [hreflang="fr"]');
        await page.waitForURL('**/fr/projects/AstraPlusCar.html');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.click('.home-menu-button');
        await page.click('.home-nav-links .is-active');
        await page.waitForURL('**/fr/index.html#projects');
        await page.waitForFunction(() => {
            const y = document.querySelector('#projects-title').getBoundingClientRect().y;
            return y >= 55 && y < innerHeight / 2;
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
        if (reduced) assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

async function run() {
    for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : ['chromium','webkit','firefox'])) {
        assert.ok(['chromium','webkit','firefox'].includes(engine));
        const browser = await playwright[engine].launch({
            executablePath: engine === 'chromium' ? process.env.CHROME_PATH : undefined
        });
        try {
            for (const reduced of [false, true]) {
                await check(browser, reduced);
                console.log(engine, browser.version(), reduced ? 'reduced' : 'normal', 'passed');
            }
        } finally {
            await browser.close();
        }
    }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
