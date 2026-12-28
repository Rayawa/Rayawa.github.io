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
        // Change the OS preference live without reloading. A hidden canvas alone
        // does not establish that the drawing loop has stopped.
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const frame = () => page.evaluate(() => window.pJSDom?.[0]?.pJS.fn.drawAnimFrame);
        await page.waitForFunction(() => window.pJSDom?.length === 1);
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForTimeout(100);
        const paused = await frame();
        await page.waitForTimeout(120);
        assert.equal(await frame(), paused);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.waitForFunction(previous => window.pJSDom[0].pJS.fn.drawAnimFrame !== previous, paused);
        assert.equal(await page.locator('#particles-js canvas').count(), 1);
        if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
        assert.ok(await page.isVisible('.profile-intro'));
        await page.mouse.move(480, 450);
        await page.mouse.wheel(0, 185);
        await page.waitForFunction(() => scrollY > 140);
        // Detect a delayed snap after the wheel has stopped.
        await page.waitForTimeout(700);
        assert.ok(Math.abs(await page.evaluate(() => scrollY) - 185) < 15);

        // Approach an actual chapter from 32 px short, then reverse in a small step.
        const target = await page.locator('#projects').evaluate(section => {
            const y = section.getBoundingClientRect().top + scrollY
                - parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)
                - parseFloat(getComputedStyle(section).scrollMarginTop);
            scrollTo({ top: y - 300, behavior: 'instant' });
            return y;
        });
        await page.waitForFunction(y => Math.abs(scrollY - y + 300) < 2, target);
        await page.waitForTimeout(160);
        await page.mouse.wheel(0, 268);
        await page.waitForTimeout(900);
        const aligned = await page.evaluate(() => scrollY);
        assert.ok(Math.abs(target - aligned - (reduced ? 32 : 0)) < 3);
        await page.mouse.wheel(0, -60);
        await page.waitForTimeout(360);
        assert.ok(Math.abs(aligned - await page.evaluate(() => scrollY) - 60) < 3);
        assert.equal(await page.locator('#about-bio-full p:visible').count(), 13);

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
        await page.click('[data-project-layout=grid]');
        await page.click('[data-project-tab=all]');
        assert.equal(await page.locator('#projects article:visible').count(), 25);
        assert.equal(await page.locator('[data-project-card] .home-project-media').count(), 14);
        await page.click('[data-project-tab=archive]');
        const item = page.locator('.home-archive-item a[href$="CarRent.html"]');
        await item.scrollIntoViewIfNeeded();
        await item.click();
        await page.waitForURL('**/projects/CarRent.html');
        await page.goBack();
        await page.waitForSelector('[data-project-tab=archive][aria-pressed=true]');
        // A transient correct offset before a late fragment jump is not a successful restoration.
        await page.waitForLoadState('load');
        await page.evaluate(() => new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
        await page.waitForFunction(() => {
            const box = document.querySelector('.home-archive-item a[href$="CarRent.html"]').getBoundingClientRect();
            return box.top >= 55 && box.bottom < innerHeight && Math.abs(box.top - history.state.portfolio.linkTop) < 3;
        });
        assert.equal(await page.locator('#projects article:visible').count(), 11);
        assert.equal(await page.locator('.gallery-dot').count(), 9);
        assert.equal(await page.getAttribute('#identity-0', 'aria-selected'), 'true');

        await page.click('.home-languages [hreflang="en"]');
        await page.waitForURL('**/en/index.html#projects');
        assert.equal(await page.getAttribute('#projects', 'data-layout'), 'grid');
        assert.equal(await page.locator('#projects article:visible').count(), 11);
        assert.equal(await page.innerText('#home-photo-count'), '01 / 09');
        assert.ok(await page.locator('.gallery-play.is-paused').count());

        await page.goto(site + 'projects/AstraPlusCar.html#modes');
        await page.locator('#harmonyos').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
        await page.waitForSelector('.pe-toc-inner a[href="#harmonyos"][aria-current="location"]');
        await page.click('.home-languages [hreflang="fr"]');
        await page.waitForURL('**/fr/projects/AstraPlusCar.html#harmonyos');
        await page.waitForSelector('.pe-toc-inner a[href="#harmonyos"][aria-current="location"]');
        await page.setViewportSize({ width: 390, height: 844 });
        await page.locator('.chapter-picker select').selectOption('#hardware');
        await page.waitForURL('**/fr/projects/AstraPlusCar.html#hardware');
        await page.waitForFunction(() => {
            const nav = document.querySelector('.pe-toc').getBoundingClientRect();
            const gap = document.getElementById('hardware').getBoundingClientRect().top - nav.bottom;
            return gap >= 0 && gap < 28;
        });
        const table = page.locator('#hardware table');
        assert.equal(await table.getByRole('columnheader').count(), 4);
        assert.ok(await table.evaluate(el => {
            const headings = [...el.tHead.rows[0].cells].map(th => th.textContent.trim());
            return el.parentElement.scrollWidth <= el.parentElement.clientWidth &&
                [...el.tBodies[0].rows].every(row => [...row.cells].every(cell => {
                    const label = cell.querySelector('.table-field-label');
                    return label?.offsetHeight && label.textContent === headings[cell.cellIndex];
                }));
        }));
        await page.click('.home-menu-button');
        await page.click('.home-nav-links .is-active');
        await page.waitForURL('**/fr/index.html#projects');
        await page.waitForFunction(() => {
            const y = document.querySelector('#projects-title').getBoundingClientRect().y;
            return y >= 55 && y < innerHeight / 2;
        });
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
        await page.locator('.project-picker select').selectOption('ai-science');
        assert.equal(await page.locator('#projects article:visible').count(), 7);
        if (reduced) assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
        await page.goto(site + 'projects/SmartShed.html#ch-app');
        await page.waitForSelector('.pe-toc a[href="#ch-app"][aria-current]');
        await page.click('.home-languages [hreflang="en"]');
        await page.waitForURL('**/en/projects/SmartShed.html#ch-app');
        await page.waitForSelector('.pe-toc a[href="#ch-app"][aria-current]');
        await page.goto(site + 'fr/projects/Hi3861-readme.html#quick-start');
        await page.waitForSelector('.pe-toc a[href="#quick-start"][aria-current]');
        const code = page.locator('#mdContainer pre[tabindex="0"]').first();
        await code.focus();
        await page.keyboard.press('ArrowRight');
        assert.ok(await code.evaluate(el => el.scrollLeft > 0));
        await page.keyboard.press('ArrowLeft');
        assert.equal(await code.evaluate(el => el.scrollLeft), 0);
        await page.goto(site + 'projects/idv.html');
        assert.equal(await page.inputValue('#adjustInput'), '50');
        await page.fill('#adjustInput', '24');
        await page.click('#applyAdjustBtn');
        await page.waitForSelector('.history-item');
        assert.equal(await page.inputValue('#adjustInput'), '50');
        assert.ok(await page.getAttribute('#resetManualBtn', 'aria-label'));
        assert.ok(await page.getAttribute('.delete-history-btn', 'aria-label'));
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
