// Keep the operating system share sheet and clipboard out of automated checks.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

async function check(browser) {
    const context = await localContext(browser, {
        viewport: { width: 390, height: 844 }, reducedMotion: 'reduce'
    });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(6500);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => {
            const test = new URL(location.href).searchParams.get('share');
            window.attempts = [];
            Object.defineProperties(navigator, {
                share: { value: async data => {
                    window.attempts.push(data.url);
                    if (test === 'cancel') throw new DOMException('Canceled', 'AbortError');
                } },
                canShare: { value: () => test === 'native' || test === 'cancel' },
                clipboard: { value: { writeText: async url => {
                    window.attempts.push(url);
                    if (test === 'denied') throw new DOMException('Unavailable', 'NotAllowedError');
                } } }
            });
        });
        const menu = page.locator('#home-menu-button');
        const current = () => page.evaluate(() => document.activeElement.id);
        const expanded = () => menu.getAttribute('aria-expanded');

        await page.goto(site);
        await menu.focus();
        await page.keyboard.press('Enter');
        assert.equal(await expanded(), 'true');
        // WebKit's default tab cycle can skip links. Down also reaches the first link.
        await page.keyboard.press(browser.browserType().name() === 'webkit' ? 'ArrowDown' : 'Tab');
        assert.equal(await page.evaluate(() => document.activeElement.hash), '#home');
        await page.keyboard.press('Escape');
        assert.equal(await expanded(), 'false');
        assert.equal(await current(), 'home-menu-button');
        for (const id of ['pillars', 'bridge-projects', 'home', 'bridge-gallery']) {
            await menu.click();
            await page.click(`.home-nav-links a[href="#${id}"]`);
            await page.waitForFunction(id => location.hash === '#' + id &&
                document.querySelector('.home-nav-links [aria-current]')?.hash === location.hash &&
                (id === 'home' ? scrollY === 0 : Math.abs(document.getElementById(id).getBoundingClientRect().top) < 2), id);
            assert.equal(await expanded(), 'false');
        }
        await menu.click();
        const mobileToolsLayout = await page.evaluate(() => {
            const contact = document.querySelector('.home-nav-contact').getBoundingClientRect();
            const toolsRow = document.querySelector('.mobile-tools').getBoundingClientRect();
            const tipStyle = getComputedStyle(document.querySelector('#homeBackTop .fab-tooltip'));
            return {
                gap: toolsRow.top - contact.bottom,
                borderTopWidth: tipStyle.borderTopWidth,
                borderRadius: tipStyle.borderRadius
            };
        });
        assert.ok(mobileToolsLayout.gap >= 10, 'contact pill gap before mobile-tools: ' + JSON.stringify(mobileToolsLayout));
        assert.equal(mobileToolsLayout.borderTopWidth, '0px');
        assert.equal(mobileToolsLayout.borderRadius, '0px');
        await page.click('#homeBackTop');
        await page.waitForFunction(() => scrollY === 0);
        assert.equal(await current(), 'main-content');
        // Clicking the non-button area of the navbar scrolls back to top (closed & open menu).
        await menu.click();
        await page.click('.home-nav-links a[href="#bridge-gallery"]');
        await page.waitForFunction(() => scrollY > 100);
        const navBlank = await page.evaluate(() => {
            const wordmark = document.querySelector('.home-wordmark').getBoundingClientRect();
            const langs = document.querySelector('.home-languages').getBoundingClientRect();
            return { x: (wordmark.right + langs.left) / 2, y: (wordmark.top + wordmark.bottom) / 2 };
        });
        await page.mouse.click(navBlank.x, navBlank.y);
        await page.waitForFunction(() => scrollY === 0);
        await menu.click();
        await page.click('.home-nav-links a[href="#bridge-projects"]');
        await page.waitForFunction(() => scrollY > 100);
        await menu.click();
        assert.equal(await expanded(), 'true');
        await page.mouse.click(navBlank.x, navBlank.y);
        await page.waitForFunction(() => scrollY === 0);
        assert.equal(await expanded(), 'false');
        await menu.click();
        await page.setViewportSize({ width: 844, height: 390 });
        await page.waitForSelector('body > .fab-tools', { state: 'attached' });
        assert.equal(await expanded(), 'false');
        await page.click('.home-nav-links a[href="#bridge-projects"]');
        await page.waitForFunction(() => scrollY > 100);
        const desktopBlank = await page.evaluate(() => {
            const wordmark = document.querySelector('.home-wordmark').getBoundingClientRect();
            const navLinks = document.querySelector('#home-nav-links').getBoundingClientRect();
            return { x: (wordmark.right + navLinks.left) / 2, y: (wordmark.top + wordmark.bottom) / 2 };
        });
        await page.mouse.click(desktopBlank.x, desktopBlank.y);
        await page.waitForFunction(() => scrollY === 0);
        await page.setViewportSize({ width: 568, height: 320 });
        await menu.click();
        const panel = page.locator('#home-nav-links');
        assert.ok(await panel.evaluate(el => el.getBoundingClientRect().bottom <= innerHeight + 1));
        await page.keyboard.press('Escape');
        assert.equal(await expanded(), 'false');

        for (const [kind, file] of [
            ['native', 'fr/projects/AstraPlusCar.html'], ['cancel', 'en/thanks.html'],
            ['copy', 'life/piano.html'], ['denied', 'fr/']
        ]) {
            await page.goto(`${site}${file}?share=${kind}#site-footer`);
            const url = 'https://rayawa.top/' + file;
            const button = page.locator('.footer-share');
            await button.click();
            assert.deepEqual(await page.evaluate(() => window.attempts), [url]);
            const status = page.locator('.share-result');
            if (kind === 'denied') {
                const input = status.locator('input');
                assert.equal(await input.inputValue(), url);
                assert.ok(await input.evaluate(el => document.activeElement === el && el.selectionStart === 0 && el.selectionEnd === el.value.length));
            } else if (kind === 'copy') {
                assert.equal(await status.textContent(), '链接已复制');
            } else {
                assert.equal(await status.textContent(), '');
            }
            await page.click('.footer-top');
            await page.waitForFunction(() => scrollY < 1);
        }

        await page.setViewportSize({ width: 1366, height: 768 });
        await page.goto(site + 'projects/xxh.html');
        await page.click('#xxh-start');
        await page.waitForSelector('#xxh-submit', { state: 'attached' });
        const choice = page.locator('.xxh-option input').first();
        await page.locator('label.xxh-option').first().click();
        const dialog = page.waitForEvent('dialog').then(async dialog => {
            assert.equal(dialog.type(), 'confirm');
            await dialog.dismiss();
        });
        await Promise.all([dialog, page.click('.fab-refresh')]);
        assert.ok(await choice.isChecked());
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }

    const plain = await localContext(browser, { javaScriptEnabled: false, viewport: { width: 320, height: 680 } });
    try {
        const page = await plain.newPage();
        await page.goto(site + 'fr/projects/Dashboard.html');
        assert.equal(await page.locator('.home-nav-links').isVisible(), true);
        assert.equal(await page.locator('.footer-share').isVisible(), false);
        assert.equal(await page.locator('.home-menu-button').isVisible(), false);
        assert.equal(await page.locator('main').evaluate(el => getComputedStyle(el).opacity), '1');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        for (const lang of ['', 'en/', 'fr/']) {
            await page.goto(site + lang + 'projects/Hi3861-readme.html#quick-start');
            assert.equal(await page.locator('#mdContainer h2').count(), 6);
            assert.equal(await page.locator('#mdContainer pre code').count(), 10);
            // With scripting disabled, wait in the driver instead of relying
            // on a font promise or an animation frame in the page.
            await page.waitForLoadState('networkidle');
            const bounds = await page.evaluate(() => {
                const rect = document.getElementById('quick-start').getBoundingClientRect();
                return {top: rect.top, bottom: rect.bottom, height: innerHeight,
                    bar: document.querySelector('.pe-toc').getBoundingClientRect().bottom,
                    overflow: document.documentElement.scrollWidth - innerWidth};
            });
            assert.ok(bounds.top >= bounds.bar && bounds.bottom < bounds.height && bounds.overflow <= 0,
                lang + 'handbook anchor ' + JSON.stringify(bounds));
        }
    } finally {
        await plain.close();
    }
}

// A fragment in the address bar can be many screens behind the reader.
// Return to the link that was tapped, even when it is not a project.
async function returnToSource(browser) {
    const context = await localContext(browser, {
        viewport: {width: 390, height: 844}, hasTouch: true, reducedMotion: 'reduce'
    });
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        async function ready() {
            await page.waitForSelector('body.home-ready');
            await page.evaluate(async () => {
                await document.fonts.ready;
                for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
            });
        }
        for (const locale of ['', 'en/', 'fr/']) {
            const entry = site + locale + '#overview';
            await page.goto(entry);
            await ready();
            for (const id of ['projects', 'about', 'gallery']) {
                await page.locator(`.home-metrics-strip a[href="#${id}"]`).tap();
                await page.waitForURL(site + locale + '#' + id);
                await page.waitForFunction(id => {
                    const rect = document.getElementById(id).getBoundingClientRect();
                    return rect.top >= -2 && rect.top < innerHeight / 3;
                }, id);
                await page.goBack();
                await page.waitForURL(entry);
                await ready();
            }
            const links = ['.home-star-link'];
            if (!locale) links.push('.home-life-feature[href$="piano.html"]',
                '.home-life-feature[href$="books.html"]', 'footer a[href$="thanks.html"]');
            for (const selector of links) {
                const link = page.locator(selector);
                await link.evaluate(a => a.scrollIntoView({block: 'center', behavior: 'instant'}));
                const before = await link.boundingBox();
                const url = await link.evaluate(a => a.href);
                // At 20 px from the centre, the tap is just outside the visible star.
                const dx = selector === '.home-star-link' ? 20 : 0;
                await page.touchscreen.tap(before.x + before.width / 2 + dx, before.y + before.height / 2);
                await page.waitForURL(url);
                await page.goBack();
                await page.waitForURL(entry);
                await ready();
                const after = await link.boundingBox();
                assert.ok(Math.abs(after.y - before.y) <= 3,
                    locale + selector + ' returned at ' + after.y + ' instead of ' + before.y);
            }
        }
    } finally {
        await context.close();
    }
}

runChecks(async (browser, engine) => {
    await check(browser);
    await returnToSource(browser);
    console.log(engine, 'navigation passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
