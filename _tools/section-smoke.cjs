// Real browser wheel input, including small trackpad-like deltas. All requests
// are served by browser-site.cjs. No external site or form endpoint is contacted.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

const order = ['home', 'overview', 'pillars', 'about', 'bridge-projects', 'projects', 'bridge-gallery', 'gallery', 'contact'];
const chapters = ['about', 'projects', 'gallery'];

async function check(browser) {
    const context = await localContext(browser, { viewport: { width: 1440, height: 900 } });
    try {
        const page = await context.newPage();
        const errors = [];
        page.setDefaultTimeout(8000);
        page.on('pageerror', err => errors.push(err.message));
        const y = () => page.evaluate(() => scrollY);
        const wheel = dy => page.mouse.wheel(0, dy);
        // Dispatch on a cadence without waiting for each renderer acknowledgement.
        // Browsers may coalesce adjacent deltas, as they do on a busy machine.
        const burst = (deltas, ms = 18) => Promise.all(deltas.map(async (dy, i) => {
            await page.waitForTimeout(ms * i);
            await wheel(dy);
        }));
        async function at(goal, message) {
            try {
                await page.waitForFunction(goal => Math.abs(scrollY - goal) <= 1, goal);
            } catch {
                assert.fail(`${message}: expected ${goal}, got ${await y()}`);
            }
        }
        async function readEdges() {
            return page.evaluate(() => Object.fromEntries([...document.querySelectorAll('main > section')].map(el => {
                const rect = el.getBoundingClientRect();
                const top = Math.round(rect.top + scrollY);
                const end = Math.max(top, Math.round(rect.bottom + scrollY - innerHeight));
                return [el.id, { top, end }];
            })));
        }
        await page.goto(site);
        await page.evaluate(() => document.fonts.ready);
        await page.waitForSelector('body.home-ready:not(.fonts-loading)');
        await page.mouse.move(120, 390);
        await page.evaluate(() => {
            window.wheels = [];
            addEventListener('wheel', e => wheels.push({ dy: e.deltaY, native: !e.defaultPrevented, trusted: e.isTrusted }),
                { passive: true });
        });
        const edges = await readEdges();
        assert.deepEqual(Object.keys(edges), order);
        for (const id of chapters) assert.ok(edges[id].end > edges[id].top + 180, id + ' has reading space');

        // Light contact, a burst, and an immediate reversal during a page turn.
        await burst([3, 5, 10, 8, 3, -4, -2]);
        await page.waitForTimeout(280);
        assert.equal(await y(), 0, 'light brush');
        await burst([120, 120, 120, 120, 120, 120]);
        await at(edges.overview.top, 'wheel burst');
        await page.waitForTimeout(240);
        assert.equal(await y(), edges.overview.top, 'burst stopped after one turn');
        await wheel(-120);
        await at(0, 'reverse');
        await wheel(120);
        await page.waitForFunction(() => scrollY > 10);
        await wheel(-120);
        await at(0, 'reverse in flight');
        await page.waitForTimeout(260);
        // A touchpad-like rise and long trailing edge must land on the same stop.
        const flick = [2, 5, 10, 18, 28, 36, 54, 70];
        for (let n = 100; n > 2; n *= .95) flick.push(Math.round(n));
        await burst(flick, 18);
        await at(edges.overview.top, 'trackpad flick');
        await page.waitForTimeout(320);
        assert.equal(await y(), edges.overview.top, 'no second turn from inertia');
        for (const [width, height] of [[1280, 600], [1366, 768], [1440, 900]]) {
            await page.setViewportSize({ width, height });
            await at((await readEdges()).overview.top, 'keep the spread aligned on resize');
        }

        // Walk the whole document in both directions without scrollTo or
        // synthetic WheelEvents. Overshoots must stop at the *current* edge.
        async function read(id, sign) {
            const { top, end } = edges[id];
            if (end <= top + 1) return;
            const start = sign > 0 ? top : end;
            const limit = sign > 0 ? end : top;
            if (chapters.includes(id)) {
                await burst([8, 19, 29, 37, 22, 8, 4].map(n => sign * n));
                await at(start + sign * 127, id + ' fine motion');
                await wheel(-sign * 60);
                await at(start + sign * 67, id + ' fine reversal');
            }
            await wheel(sign * (end - top + 1400));
            await at(limit, id + ' clamp');
            await burst([9, 6, 4, 2].map(n => sign * n));
            await page.waitForTimeout(240);
            assert.ok(Math.abs(await y() - limit) <= 1, id + ' hold the edge');
        }
        for (let i = 1; i < order.length - 1; i++) {
            await read(order[i], 1);
            await wheel(120);
            await at(edges[order[i + 1]].top, 'forward to ' + order[i + 1]);
        }
        const contact = edges.contact.top;
        const bottom = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
        await wheel(91);
        await at(contact + 91, 'native contact');
        await wheel(2200);
        await at(bottom, 'native footer');
        await wheel(-67);
        await at(bottom - 67, 'native footer reversal');
        const events = await page.evaluate(() => window.wheels);
        assert.ok(events.every(e => e.trusted), 'browser wheel channel');
        assert.ok(events.slice(-3).every(e => e.native), 'release after the last chapter');
        await wheel(-2400);
        await at(contact, 'return to contact');
        await page.waitForTimeout(240);
        for (let i = order.length - 2; i >= 0; i--) {
            const id = order[i];
            await wheel(-120);
            await at(edges[id].end, 'backward to ' + id);
            await read(id, -1);
        }
        assert.equal(await y(), 0);
        assert.equal(new URL(page.url()).hash, '', 'wheel turns leave native URL and history alone');

        // A changed project list invalidates old geometry. A keyboard page
        // also stops at the last lines before entering the next photograph.
        await page.click('.home-nav-links a[href="#projects"]');
        await at(edges.projects.top, 'anchor');
        // Click its visible coordinates. An automated scrollIntoView while
        // Firefox is finishing the fragment scroll can move the page again.
        const button = await page.locator('#project-descriptions').boundingBox();
        await page.mouse.click(button.x + button.width / 2, button.y + button.height / 2);
        const changed = await readEdges();
        assert.ok(changed.projects.end > edges.projects.end + 200, 'expanded projects');
        await page.mouse.move(110, 430);
        await wheel(changed.projects.end - await y() - 90);
        await at(changed.projects.end - 90, 'expanded list');
        await page.keyboard.press('PageDown');
        await at(changed.projects.end, 'last 90 pixels');
        await page.keyboard.press('PageDown');
        await at(changed['bridge-gallery'].top, 'page past expanded list');
        await page.keyboard.press('PageUp');
        await at(changed.projects.end, 'return to the new end');
        // The URL still says #projects after the wheel advances. The language
        // link and Back must follow the actual reading position, including
        // the expanded rows, even after a late native fragment restoration.
        await wheel(120);
        await at(changed['bridge-gallery'].top, 'poster before translation');
        await page.click('.home-languages a[hreflang="en"]');
        await page.waitForURL('**/en/index.html#bridge-gallery');
        await page.evaluate(() => document.fonts.ready);
        const translated = await readEdges();
        await at(translated['bridge-gallery'].top, 'translated poster');
        await wheel(-120);
        await at(translated.projects.end, 'translated project end');
        await page.goBack();
        await page.waitForLoadState('load');
        await page.evaluate(() => new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(resolve)))));
        await at(changed['bridge-gallery'].top, 'restore visible poster instead of stale fragment');
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

runChecks(async (browser, engine) => {
    await check(browser);
    console.log(engine, 'section round trip passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
