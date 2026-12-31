// Optional offline browser regression. No server, third-party requests or form submissions.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

// Hold the form/particle script until the entire opening has played. Click the
// coordinates directly, since locator.click() waits for the cover to disappear.
async function checkOpeningInput(browser, touch) {
    const context = await localContext(browser, {
        viewport: touch ? { width: 390, height: 844 } : { width: 1340, height: 820 },
        hasTouch: touch, reducedMotion: 'no-preference'
    });
    let release;
    const gate = new Promise(resolve => { release = resolve; });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(6000);
        await page.route('**/static/js/index.js*', async route => {
            await gate;
            await route.fallback();
        });
        await page.addInitScript(() => {
            window.played = [];
            document.addEventListener('animationend', event => window.played.push(event.animationName));
        });
        await page.goto(site, { waitUntil: 'domcontentloaded' });
        await page.waitForSelector('.is-opening .home-opening');
        const language = page.locator('.home-languages [hreflang="en"]');
        const box = await language.boundingBox();
        const x = box.x + box.width / 2, y = box.y + box.height / 2;
        if (touch) await page.touchscreen.tap(x, y);
        else {
            await page.mouse.click(x, y);
            await page.keyboard.press('Escape');
            await page.keyboard.press('PageDown');
            await page.mouse.wheel(0, 140);
        }
        await page.waitForSelector('html:not(.is-opening) #home.is-stage-entered');
        assert.equal(page.url(), site);
        assert.equal(await page.evaluate(() => scrollY), 0);
        assert.ok(await page.evaluate(() => window.played.includes('opening-line') && window.played.includes('opening-exit')));
        release();
        await page.waitForLoadState('load');
        await language.click();
        await page.waitForURL('**/en/index.html');
    } finally {
        release();
        await context.close();
    }
}

async function check(browser, reduced) {
    const context = await localContext(browser, {
        viewport: { width: 1340, height: 820 },
        reducedMotion: reduced ? 'reduce' : 'no-preference'
    });
    const errors = [];
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    page.on('pageerror', err => errors.push(err.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.location().url + ' ' + message.text()); });
    page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });

    await page.addInitScript(() => {
        window.openingCount = 0;
        addEventListener('pagehide', () => { window.openingCount = 0; });
        document.addEventListener('animationend', event => {
            if (event.animationName === 'opening-line') window.openingCount++;
        });
    });

    async function checkOpeningCount(count) {
        await page.waitForSelector('body.home-ready');
        await page.waitForSelector('.home-opening', { state: 'hidden' });
        assert.equal(await page.evaluate(() => window.openingCount), reduced ? 0 : count, page.url());
    }

    async function jump(id) {
        const cover = 'bridge-' + id;
        await page.click(`.home-nav-links a[href="#${cover}"]`);
        await page.waitForFunction(cover => {
            const y = document.getElementById(cover).getBoundingClientRect().top;
            return Math.abs(y) <= 1 && location.hash === '#' + cover &&
                document.querySelector('.home-nav-links [aria-current]')?.hash === location.hash;
        }, cover);
        await page.click(`#${cover} .home-scroll-cue[href="#${id}"]`);
        await page.waitForFunction(id => {
            const y = document.getElementById(id).getBoundingClientRect().top;
            return Math.abs(y) <= 1 && location.hash === '#' + id;
        }, id);
        assert.equal(await page.locator('.home-nav-links [aria-current]').getAttribute('href'), '#' + cover);
    }

    try {
        await page.goto(site);
        await checkOpeningCount(1);
        await page.waitForSelector('#home.is-stage-entered');
        assert.equal(await page.locator('#loadingScreen').count(), 0);
        await page.waitForSelector('body.home-ready:not(.fonts-loading)');
        // The first poster is opaque. A chapter starts the canvas only when
        // a reader reaches it and has not requested reduced motion.
        const canvas = page.locator('#particles-js canvas');
        assert.equal(await canvas.count(), 0);
        await page.evaluate(() => document.getElementById('overview').scrollIntoView({behavior: 'instant'}));
        if (!reduced) await canvas.waitFor();
        assert.equal(await canvas.count(), reduced ? 0 : 1);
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
        for (const id of ['pillars', 'bridge-projects', 'bridge-gallery', 'home']) {
            await page.evaluate(id => document.getElementById(id).scrollIntoView({behavior: 'instant'}), id);
            await page.waitForFunction(id => Math.abs(document.getElementById(id).getBoundingClientRect().top) <= 1, id);
            await page.waitForTimeout(180);
            const stopped = await frame();
            await page.waitForTimeout(170);
            assert.equal(await frame(), stopped, id + ' should pause the obscured canvas');
            if (id !== 'home') {
                await page.evaluate(() => document.getElementById('projects').scrollIntoView({behavior: 'instant'}));
                await page.waitForFunction(previous => window.pJSDom[0].pJS.fn.drawAnimFrame !== previous, stopped);
            }
        }
        assert.equal(await canvas.count(), 1);
        if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
        assert.equal(await page.locator('.home-overview-lead:visible').count(), 1);
        assert.equal(await page.locator('.home-metrics-strip a.home-metric:visible').count(), 3);
        await page.mouse.move(480, 450);
        await page.mouse.wheel(0, 140);
        if (reduced) {
            // Reduced motion retains native scrolling, including near a boundary.
            await page.waitForFunction(() => Math.abs(scrollY - 140) < 15);
            await page.mouse.wheel(0, 360);
            await page.waitForFunction(() => Math.abs(scrollY - 500) < 20);
            const gap = await page.locator('#overview').evaluate(el => Math.round(el.getBoundingClientRect().top));
            await page.mouse.wheel(0, gap - 26);
            await page.waitForTimeout(850);
            const rest = await page.locator('#overview').evaluate(el => el.getBoundingClientRect().top);
            assert.ok(Math.abs(rest - 26) < 5, 'reduced motion has no auto-alignment');
            await page.mouse.wheel(0, -48);
            await page.waitForFunction(y => Math.abs(scrollY - y) < 6, 820 - rest - 48);
        } else {
            // A regular wheel notch turns exactly one full opening screen.
            await page.waitForFunction(() => Math.abs(document.getElementById('overview').getBoundingClientRect().top) < 2);
            await page.mouse.wheel(0, -140);
            await page.waitForFunction(() => scrollY === 0);
        }
        assert.equal(await page.locator('#about-bio-full p:visible').count(), 13);

        await jump('gallery');
        assert.equal(await page.locator('.gallery-dot').count(), 12);
        assert.equal(await page.locator('.gallery-dot[tabindex="0"]').count(), 1);
        await page.focus('.gallery-dot[tabindex="0"]');
        await page.keyboard.press('ArrowDown');
        assert.equal(await page.innerText('#home-photo-count'), '04 / 12');
        assert.equal(await page.locator('.gallery-dot[aria-pressed="true"][tabindex="0"]:focus').count(), 1);
        await page.keyboard.press('ArrowUp');
        assert.equal(await page.innerText('#home-photo-count'), '01 / 12');
        await page.keyboard.press('End');
        assert.equal(await page.innerText('#home-photo-count'), '12 / 12');
        await page.keyboard.press('Home');
        assert.equal(await page.innerText('#home-photo-count'), '01 / 12');
        await page.click('.gallery-nav.prev');
        await page.waitForSelector('.gallery-slide:last-child.active img');
        await page.click('.gallery-expand');
        await page.waitForSelector('dialog[open] .gallery-track');
        await page.keyboard.press('ArrowRight');
        await page.waitForSelector('.gallery-slide:first-child.active img');
        await page.keyboard.press('Escape');
        await page.waitForSelector('#gallery .home-shell > #galleryCarousel');
        assert.equal(await page.innerText('#home-photo-count'), '01 / 12');
        await page.click('.gallery-dot:nth-child(8)');
        await page.waitForSelector('.gallery-slide:nth-child(8).active');

        await jump('projects');
        assert.equal(await page.locator('#projects article:visible').count(), 25);
        await page.click('[data-project-layout=grid]');
        await page.click('[data-project-tab=all]');
        assert.equal(await page.locator('#projects article:visible').count(), 25);
        assert.equal(await page.locator('[data-project-card] .home-project-media').count(), 14);
        await page.click('[data-project-tab=archive]');
        // A cold stylesheet used to cancel the inbound transition before
        // pagereveal, so even the destination's ready handler could not run.
        let cold = !reduced;
        await page.route('**/common.css*', async route => {
            if (cold) {
                cold = false;
                await new Promise(resolve => setTimeout(resolve, 150));
            }
            await route.fallback();
        });
        const item = page.locator('.home-archive-item a[href$="CarRent.html"]');
        await item.scrollIntoViewIfNeeded();
        await item.click();
        await page.waitForURL('**/projects/CarRent.html');
        await page.goBack();
        await checkOpeningCount(1);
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
        assert.equal(await page.locator('.gallery-dot').count(), 12);
        assert.equal(await page.innerText('#home-photo-count'), '08 / 12');
        assert.equal(await page.locator('.profile-step[data-profile-step]:visible').count(), 4);

        await page.click('.home-languages [hreflang="en"]');
        await page.waitForURL('**/en/index.html#projects');
        await checkOpeningCount(1);
        assert.equal(await page.getAttribute('#projects', 'data-layout'), 'grid');
        assert.equal(await page.locator('#projects article:visible').count(), 11);
        assert.equal(await page.innerText('#home-photo-count'), '08 / 12');
        assert.equal(await page.locator('.home-gallery-actions .gallery-expand').count(), 1);

        await page.click('.home-wordmark');
        await page.waitForFunction(() => location.hash === '#home' && scrollY === 0);
        await checkOpeningCount(1); // Returning to the top stays in the same document.
        await page.reload();
        await checkOpeningCount(0);

        if (await page.evaluate(() => matchMedia('(any-pointer: fine) and (forced-colors: none)').matches)) {
            const thumb = await page.locator('.home-scroll-thumb').boundingBox();
            const { width, height } = page.viewportSize();
            assert.equal(thumb.x + thumb.width, width);
            await page.mouse.move(thumb.x + thumb.width / 2, thumb.y + thumb.height / 2);
            await page.mouse.down();
            await page.mouse.move(width - 40, height / 2, { steps: 6 });
            await page.mouse.up();
            await page.waitForFunction(() => Math.abs(scrollY / (document.documentElement.scrollHeight - innerHeight) - .5) < .01);
            await page.click('#homeBackTop');
            await page.waitForFunction(() => scrollY === 0);
            await checkOpeningCount(0);
        }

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
        await checkOpeningCount(1);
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
        assert.equal(await page.inputValue('#startDate'), '2025-11-27');
        assert.equal(await page.inputValue('#endDate'), '2026-02-05');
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

runChecks(async (browser, engine) => {
    await checkOpeningInput(browser, false);
    await checkOpeningInput(browser, true);
    for (const reduced of [false, true]) {
        await check(browser, reduced);
        console.log(engine, browser.version(), reduced ? 'reduced' : 'normal', 'passed');
    }
}).catch(error => { console.error(error); process.exitCode = 1; });
