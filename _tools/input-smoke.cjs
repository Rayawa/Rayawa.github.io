// Check the inputs that previously competed with the full-screen controller.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

async function keyboard(browser) {
    const context = await localContext(browser, { viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(site);
    await page.waitForSelector('html:not(.is-opening)');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), 'none');
    const y = () => page.evaluate(() => scrollY);
    async function press(key, direction) {
        const before = await y();
        // WebKit can receive down and up in the same frame and never start a native scroll.
        await page.keyboard.press(key, {delay: key.startsWith('Arrow') ? 50 : 0});
        // Observe actual motion before testing its distance. A fixed delay on
        // a busy renderer can expire before the first scrolling frame.
        await page.waitForFunction(({before, direction}) => (scrollY - before) * direction > 0,
            {before, direction}, {timeout: 5000});
        const after = await page.evaluate(() => new Promise(resolve => {
            let last = scrollY, stable = 0;
            const start = performance.now();
            function check() {
                const current = scrollY;
                stable = current === last ? stable + 1 : 0;
                if (stable >= 4 || performance.now() - start > 3000) return resolve(current);
                last = current;
                requestAnimationFrame(check);
            }
            requestAnimationFrame(check);
        }));
        const movement = (after - before) * direction;
        assert.ok(movement > 0, `${key} should move the document (${movement})`);
        return movement;
    }
    assert.ok(await press('ArrowDown', 1) < 200);
    await press('ArrowUp', -1);
    await press('Space', 1);
    await press('PageDown', 1);
    await press('Shift+Space', -1);
    await press('PageUp', -1);
    await press('End', 1);
    assert.ok(await page.evaluate(() => Math.abs(document.documentElement.scrollHeight - innerHeight - scrollY) < 3));
    await press('Home', -1);
    await page.waitForFunction(() => scrollY === 0, null, {timeout: 3000});

    // A light brush at a full-screen stop doesn't turn a page. The same
    // fine, reversible motion in the middle of the essay moves pixel for pixel.
    await page.mouse.move(400, 315);
    async function brush() {
        for (const dy of [12, 9, 8, 5, 3, -6, -4]) await page.mouse.wheel(0, dy);
        await page.waitForTimeout(600);
    }
    await brush();
    assert.equal(await y(), 0, 'light contact should not move a poster');

    await page.goto(site + '#aboutTextBlock');
    await page.waitForSelector('#aboutTextBlock');
    await page.waitForTimeout(400);
    const essay = await y();
    await brush();
    assert.ok(Math.abs(await y() - essay - 27) <= 6, 'fine wheel deltas in the essay');
    const travel = await press('Space', 1);
    assert.ok(travel < 780 && travel > 200, 'one page through the essay');
    await page.goto(site + '#projects');
    await page.waitForSelector('.project-toolbar');
    await page.waitForTimeout(400);
    const projectPage = await press('PageDown', 1);
    const controls = await page.locator('.home-projects-header').evaluate(el => el.getBoundingClientRect().bottom);
    assert.ok(projectPage <= 720 - controls + 1, 'no rows skipped under the sticky project title');
    await press('PageUp', -1);
    assert.equal(await page.locator('#projects details, #projects summary').count(), 0);
    if (await page.locator('.has-exhibit').count()) {
        // Page down to the bottom of the right column, then use keys to
        // visit the rest without hiding the left column under the header.
        const row = page.locator('[data-project-card]').last();
        const edge = await page.evaluate(() => {
            const bottom = document.getElementById('main-projects-list').getBoundingClientRect().bottom;
            const edge = innerHeight - parseFloat(getComputedStyle(document.getElementById('projects-scroll-pane')).paddingTop);
            scrollBy({top: bottom - edge - 90, behavior: 'instant'});
            return edge;
        });
        await press('PageDown', 1);
        const pinned = await y();
        const current = () => page.locator('.has-exhibit .is-previewed .home-work-num').evaluate(el => Number(el.textContent));
        const start = await current();
        const box = await row.boundingBox();
        assert.ok(start < 14 && Math.abs(box.y + box.height - edge) < 2);
        for (let i = start + 1; i <= 14; i++) {
            await page.keyboard.press(i % 2 ? 'PageDown' : 'ArrowDown');
            assert.equal(await current(), i);
            assert.equal(await y(), pinned);
        }
        await page.keyboard.press('PageUp');
        assert.equal(await current(), 13);
        await page.keyboard.press('Space');
        assert.equal(await current(), 14);
        await press('PageDown', 1);
    }
    await page.locator('[data-project-layout=grid]').click();
    assert.equal(await page.locator('[data-project-card] .home-project-media').count(), 14);
    assert.equal(await page.locator('[data-project-card] .home-project-desc:visible').count(), 14);
    await page.locator('[data-project-layout=index]').click();
    await page.locator('[data-project-card] h4 a').nth(1).focus();
    await page.waitForTimeout(250);
    if (await page.locator('.has-exhibit').count()) {
        assert.ok((await page.getAttribute('.project-exhibit-link', 'href')).endsWith('AstraPlusCar.html'));
    }
    await page.locator('#message').focus();
    await page.keyboard.type('one two');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('Space');
    assert.equal(await page.inputValue('#message'), 'one tw o');
    assert.deepEqual(errors, []);
    await context.close();
}

async function touch(browser) {
    const context = await localContext(browser, {
        viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    function send(type, x, y) {
        const touchPoints = type === 'touchEnd' ? [] : [{x, y, id: 0}];
        return session.send('Input.dispatchTouchEvent', {type, touchPoints});
    }
    async function drag(x, y, dx, dy) {
        await send('touchStart', x, y);
        for (let step = 1; step <= 10; step++) {
            await send('touchMove', x + dx * step / 10, y + dy * step / 10);
            await page.waitForTimeout(23);
        }
        await page.waitForTimeout(240);
        await send('touchEnd');
        await page.waitForTimeout(450);
    }
    await page.goto(site);
    await page.waitForSelector('html:not(.is-opening)');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollSnapType), 'none');
    // Small nudge on a full-screen poster settles back; a deliberate swipe completes the turn.
    await drag(160, 600, 0, -80);
    await page.waitForFunction(() => scrollY < 2);
    await drag(160, 650, 0, -260);
    await page.waitForFunction(() => Math.abs(document.getElementById('overview').getBoundingClientRect().top) < 2);
    await drag(160, 260, 0, 260);
    await page.waitForFunction(() => scrollY < 2);
    // Slight overshoot past #pillars settles back to #pillars rather than skipping it.
    await page.evaluate(() => {
        document.getElementById('pillars').scrollIntoView({behavior: 'instant'});
        scrollBy({top: -180, behavior: 'instant'});
    });
    await drag(160, 600, 0, -260);
    await page.waitForFunction(() => Math.abs(document.getElementById('pillars').getBoundingClientRect().top) < 2);
    // Long chapters stay proportional and free-scrolling in both directions.
    await page.evaluate(() => document.getElementById('bio-06').scrollIntoView({behavior: 'instant'}));
    const bioBefore = await page.evaluate(() => scrollY);
    await drag(160, 620, 0, -280);
    const bioAfter = await page.evaluate(() => scrollY);
    assert.ok(bioAfter - bioBefore > 200 && bioAfter - bioBefore < 320, 'touch scroll is proportional in long chapters');
    await drag(160, 300, 0, 150);
    assert.ok(await page.evaluate(() => scrollY) < bioAfter - 75);
    await page.tap('.home-menu-button');
    await page.tap('.home-nav-links [href="#bridge-gallery"]');
    await page.waitForFunction(() => Math.abs(document.querySelector('#bridge-gallery').getBoundingClientRect().top) < 2);
    await page.tap('#bridge-gallery .home-scroll-cue');
    await page.waitForFunction(() => Math.abs(document.querySelector('#gallery').getBoundingClientRect().top) < 2);
    assert.equal(await page.locator('.gallery-dot').count(), 12);
    const track = await page.locator('.gallery-track').boundingBox();
    await drag(315, track.y + 85, -230, 3);
    assert.equal(await page.innerText('#home-photo-count'), '02 / 12');
    await page.tap('.gallery-expand');
    await page.waitForSelector('dialog[open]');
    await page.tap('.gallery-expand');
    await page.waitForSelector('#gallery .home-shell > #galleryCarousel');
    assert.equal(await page.evaluate(() => document.activeElement.className), 'gallery-expand');
    await context.close();
}

runChecks(async (browser, engine) => {
    await keyboard(browser);
    if (engine === 'chromium') await touch(browser);
    console.log(engine, 'input checks passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
