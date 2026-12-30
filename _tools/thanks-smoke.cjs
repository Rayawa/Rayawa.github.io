// Check that only the credits change on a large screen and the phone stays native.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

async function at(page, id) {
    await page.waitForSelector((id ? '#' + id : '.thanks-opening') + ':visible', {timeout: 3000});
    assert.deepEqual(await page.evaluate(() => [
        [...document.querySelectorAll('.thanks-group:not([hidden])')].map(el => el.id),
        document.querySelector('.thanks-index [aria-current="step"]')?.hash || '',
        document.querySelector('.thanks-opening').hidden,
        location.hash, scrollY, document.documentElement.scrollHeight - innerHeight
    ]), [id ? [id] : [], id ? '#' + id : '', Boolean(id), id ? '#' + id : '', 0, 0]);
}

async function specialThanks(page) {
    const names = page.locator('#special-thanks li');
    assert.deepEqual(await names.allTextContents(), ['Tracy (Serenity清霁)', '颜']);
    assert.ok(await names.evaluateAll(([first, second]) =>
        first.getBoundingClientRect().bottom <= second.getBoundingClientRect().top &&
        [first, second].every(el => getComputedStyle(el, '::before').content === 'none')
    ), 'special thanks should be on separate lines without dots');
}

async function universityTeachers(page, rows) {
    const teachers = page.locator('#teachers dd:first-of-type li');
    assert.deepEqual(await teachers.allTextContents(), [
        '数字产业学院姜老师', '英语牟老师', '高等数学张老师', '离散数学段老师', '鸿蒙开发王老师'
    ]);
    assert.deepEqual(await teachers.evaluateAll(items => {
        const tops = items.map(item => Math.round(item.getBoundingClientRect().top));
        return [...new Set(tops)].map(top => tops.filter(y => y === top).length);
    }), rows);
}

async function desktop(browser) {
    const context = await localContext(browser, {viewport: {width: 1440, height: 900}});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(site + 'thanks.html');
    await page.evaluate(() => document.fonts.ready);
    await at(page);
    assert.equal(await page.locator('.thanks-index a').count(), 7);
    assert.equal(await page.locator('.thanks-index a').first().getAttribute('href'), '#family');
    assert.deepEqual(await page.locator('.thanks-opening > p').allTextContents(), ['谨以此页，', '献给参与过我人生的人。']);
    assert.equal(await page.locator('.thanks-opening .thanks-signature').textContent(), '——Ray Chen');
    assert.equal(await page.locator('.thanks-closing .thanks-signature').count(), 0);
    assert.equal(await page.locator('.thanks-closing > p').first().textContent(), '以及，发现这个彩蛋、并读到这里的你。');
    const title = await page.locator('.thanks-intro').boundingBox();
    for (const [key, id] of [
        ['Space', 'family'], ['Space', 'special-thanks'], ['PageDown', 'teachers'], ['Shift+Space', 'special-thanks'],
        ['PageUp', 'family'], ['Shift+Space'], ['ArrowUp'], ['End', 'life'], ['Space', 'life'],
        ['ArrowUp', 'technology'], ['ArrowDown', 'life'], ['Home']
    ]) {
        await page.keyboard.press(key);
        await at(page, id);
        if (id === 'special-thanks') await specialThanks(page);
        if (id === 'teachers') await universityTeachers(page, [1, 4]);
    }
    await page.mouse.move(340, 320);
    for (const dy of [12, 9, 8, 5, 3]) await page.mouse.wheel(0, dy);
    await page.waitForTimeout(250);
    await at(page);
    for (const dy of [120, 105, 90, 65, 48, 25, 12, 5]) await page.mouse.wheel(0, dy);
    await at(page, 'family');
    await page.mouse.wheel(0, -120);
    await at(page);
    // Deterministic sub-threshold deltas, horizontal panning and browser zoom.
    await page.evaluate(() => {
        function wheel(options) {
            document.body.dispatchEvent(new WheelEvent('wheel', {bubbles: true, cancelable: true, ...options}));
        }
        wheel({deltaX: 180, deltaY: 80});
        wheel({deltaY: 80, ctrlKey: true});
        wheel({deltaY: 1, deltaMode: 1});
        wheel({deltaY: 23});
        if (document.querySelector('.thanks-opening').hidden) throw Error('premature page turn');
        wheel({deltaY: 1});
    });
    await at(page, 'family');
    // A fresh wheel gesture can start before the previous names finish fading in.
    await page.click('.thanks-index [href="#teachers"]');
    await at(page, 'teachers');
    for (const id of ['special-thanks', 'family', null]) {
        await page.mouse.wheel(0, -120);
        await at(page, id);
        await page.waitForTimeout(260);
    }
    await page.keyboard.press('Space');
    await at(page, 'family');
    await page.click('.thanks-index [href="#classmates"]');
    await at(page, 'classmates');
    await page.keyboard.press('Space');
    await at(page, 'collaborators');
    assert.deepEqual(await page.locator('.thanks-intro').boundingBox(), title);
    await page.keyboard.press('Shift+Space');
    await at(page, 'classmates');
    for (const lang of ['en', 'fr']) {
        await page.click('.home-languages [hreflang="' + lang + '"]');
        await page.waitForURL(site + lang + '/thanks.html#classmates');
        await at(page, 'classmates');
    }
    await page.setViewportSize({width: 390, height: 844});
    await page.waitForFunction(() => scrollY > 0 && !document.querySelector('.thanks-stage'));
    assert.equal(await page.locator('.thanks-group:visible').count(), 7);
    await specialThanks(page);
    await page.setViewportSize({width: 1280, height: 720});
    await page.waitForSelector('.thanks-stage');
    await at(page, 'classmates');
    assert.deepEqual(errors, []);
    await context.close();
}

async function touch(browser) {
    const context = await localContext(browser, {
        viewport: {width: 1180, height: 820}, hasTouch: true, isMobile: true, reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    const session = await context.newCDPSession(page);
    const send = (type, touchPoints) => session.send('Input.dispatchTouchEvent', {type, touchPoints});
    async function swipe(dx, dy) {
        await send('touchStart', [{x: 230, y: 460}]);
        for (let step = 1; step <= 8; step++) {
            await send('touchMove', [{x: 230 + dx * step / 8, y: 460 + dy * step / 8}]);
        }
        await send('touchEnd', []);
    }
    await page.goto(site + 'thanks.html#teachers');
    await at(page, 'teachers');
    await swipe(0, -42);
    await swipe(-160, -90);
    await at(page, 'teachers');
    await swipe(0, -280);
    await at(page, 'classmates');
    await swipe(0, 240);
    await at(page, 'teachers');
    for (const id of ['special-thanks', 'family', null]) {
        await swipe(0, 240);
        await at(page, id);
    }
    await swipe(0, -240);
    await at(page, 'family');
    await page.setViewportSize({width: 390, height: 844});
    await page.goto(site + 'thanks.html?phone');
    await swipe(0, -290);
    await page.waitForFunction(() => scrollY > 150);
    assert.equal(await page.locator('.thanks-group:visible').count(), 7);
    await universityTeachers(page, [1, 2, 2]);
    assert.equal(await page.locator('.thanks-opening:visible').count(), 0);
    assert.equal(new URL(page.url()).hash, '');
    await context.close();
}

runChecks(async (browser, engine) => {
    await desktop(browser);
    if (engine === 'chromium') await touch(browser);
    console.log(engine, 'credits input checks passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
