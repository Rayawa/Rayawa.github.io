// Exercise only the in-memory browser profile. Never read the user's browser data.
const assert = require('node:assert/strict');
const { site, localContext, runChecks } = require('./browser-site.cjs');

async function check(browser, timezoneId, width) {
    const context = await localContext(browser, {
        timezoneId, viewport: { width, height: 780 }, reducedMotion: 'reduce'
    });
    try {
        const page = await context.newPage();
        const errors = [];
        page.setDefaultTimeout(6000);
        page.on('pageerror', error => errors.push(error.message));
        const visit = (prefix = '') => page.goto(site + prefix + 'projects/idv.html');
        const number = async selector => Number((await page.textContent(selector)).replace(/[\s,]/g, ''));
        const settled = () => page.evaluate(() => navigator.locks?.request('idvRankHistory', () => {}));
        const submit = async delta => {
            await page.fill('#adjustInput', String(delta));
            await page.press('#adjustInput', 'Enter');
            await settled();
        };
        const score = async (points, length) => {
            assert.equal(await number('#rankPointsDisplay'), points);
            assert.equal(await number('#currentPointsDisplay'), points);
            assert.equal(await number('#historyCount'), length);
            assert.equal(await page.locator('.rank-node[aria-current]').count(), 1);
            assert.doesNotMatch(await page.textContent('main'), /NaN|Infinity/);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        };

        // Same instant, different calendar days in California and Shanghai.
        await page.clock.setFixedTime(new Date('2026-03-08T07:30:00Z'));
        await visit();
        await score(0, 0);
        assert.equal(await number('#daysRemaining'), 0);
        assert.equal(await page.textContent('#dailyPoints'), '—');
        await page.fill('#startDate', '2026-03-01');
        await page.fill('#endDate', '2026-03-10');
        await page.fill('#targetPoints', '1200');
        const days = timezoneId === 'Asia/Shanghai' ? 2 : 3;
        assert.equal(await number('#daysRemaining'), days);
        assert.equal(await number('#dailyPoints'), 1200 / days);
        await page.fill('#endDate', '2026-03-01');
        assert.equal(await page.getAttribute('#endDate', 'aria-invalid'), 'true');
        await page.fill('#targetPoints', '0');
        assert.equal(await page.getAttribute('#targetPoints', 'aria-invalid'), 'true');
        await page.reload();
        assert.equal(await page.inputValue('#endDate'), '2026-03-10');
        assert.equal(await page.inputValue('#targetPoints'), '1200');

        await submit(0);
        await submit(1.5);
        await submit(-30);
        await score(0, 0);
        await submit(20);
        assert.equal(await page.textContent('.rank-node[aria-current] .rank-stars'), '★☆☆☆☆');
        await submit(480);
        assert.equal(await page.textContent('#currentRankDisplay'), '四阶I');
        await submit(30);
        await score(530, 3);
        assert.equal(await page.textContent('#currentRankDisplay'), '五阶V');
        assert.equal(await page.textContent('.rank-node[aria-current] .rank-stars'), '★☆☆☆☆');
        await submit(770);
        assert.equal(await page.textContent('#currentRankProgress'), '100%');
        await score(1300, 4);
        await page.click('#resetManualBtn');
        await settled();
        await page.reload();
        await score(0, 5);
        await visit('fr/');
        assert.equal(await page.textContent('#results-title'), 'Résultats');
        await score(0, 5);
        const remove = page.locator('.delete-history-btn').first();
        page.once('dialog', dialog => dialog.dismiss());
        await remove.click();
        await score(0, 5);
        page.once('dialog', dialog => dialog.accept());
        await remove.click();
        await settled();
        await score(1300, 4);
        assert.equal(await page.evaluate(() => document.activeElement.classList.contains('delete-history-btn')), true);
        await page.click('#negate');
        assert.equal(await page.inputValue('#adjustInput'), '-50');
        await page.click('#applyAdjustBtn');
        await settled();
        await score(1250, 5);
        await visit('en/');
        await score(1250, 5);
        assert.equal(await page.textContent('#currentRankDisplay'), 'V-I');
        page.once('dialog', dialog => dialog.accept());
        await page.click('#resetBtn');
        await settled();
        await page.reload();
        await score(0, 0);
        assert.equal(await page.inputValue('#targetPoints'), '1250');

        // A legacy entry may contain arbitrary text. Render only its numeric balance and date.
        await page.evaluate(() => localStorage.setItem('idvRankHistory', JSON.stringify([{
            id: 1000, timestamp: '2025-12-01T09:00:00.000Z', adjustValue: 43, note: '<b>earlier entry</b>', newTotal: 43
        }])));
        await page.reload();
        await score(43, 1);
        assert.equal(await page.locator('#historyList b').count(), 0);
        await submit(-90);
        await score(0, 2);
        await page.evaluate(() => localStorage.setItem('idvRankHistory', 'unreadable'));
        await page.reload();
        await submit(25);
        await score(25, 1);
        assert.equal(await page.evaluate(() => localStorage.getItem('idvRankHistory')), 'unreadable');
        await page.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage blocked'); } });
        });
        await visit();
        await submit(60);
        await score(60, 1);
        assert.match(await page.textContent('#storage-status'), /当前页面/);
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

async function checkSharedHistory(browser) {
    const context = await localContext(browser, { reducedMotion: 'reduce' });
    context.setDefaultTimeout(6000);
    try {
        // Simulate a background tab whose storage events have not run yet.
        await context.addInitScript(() => {
            addEventListener('storage', event => {
                if (window.delaySync) event.stopImmediatePropagation();
            });
        });
        const a = await context.newPage();
        const b = await context.newPage();
        const errors = [];
        for (const page of [a, b]) page.on('pageerror', e => errors.push(e.message));
        await Promise.all([a.goto(site + 'projects/idv.html'), b.goto(site + 'en/projects/idv.html')]);
        const submit = (page, delta) => page.evaluate(value => {
            document.getElementById('adjustInput').value = value;
            document.getElementById('adjust-form').requestSubmit();
        }, delta);
        const score = (points, count, pages = [a, b]) => Promise.all(pages.map(page =>
            page.waitForFunction(([points, count]) =>
                Number(document.getElementById('currentPointsDisplay').textContent) === points &&
                document.querySelectorAll('#historyList li').length === count, [points, count])));

        await b.evaluate(() => { window.delaySync = true; });
        await submit(a, 50);
        await score(50, 1, [a]);
        await submit(b, 30);
        await score(80, 2);
        await submit(a, 10);
        await score(90, 3, [a]);
        // B still sees +30 as the first row. Deletion must keep A's newer +10.
        b.once('dialog', dialog => dialog.accept());
        await b.locator('.delete-history-btn').first().click();
        await score(60, 2);
        await b.evaluate(() => { window.delaySync = false; });
        const concurrent = await a.evaluate(() => Boolean(navigator.locks));
        if (concurrent) {
            await Promise.all([submit(a, 7), submit(b, 13)]);
            await score(80, 4);
        }
        await a.click('#resetManualBtn');
        await score(0, concurrent ? 5 : 3);
        await b.reload();
        assert.equal(await b.textContent('#currentPointsDisplay'), '0');
        await b.fill('#targetPoints', '900');
        await a.waitForFunction(() => document.getElementById('targetPoints').value === '900');
        a.once('dialog', dialog => dialog.accept());
        await a.click('#resetBtn');
        await score(0, 0);
        await b.waitForFunction(() => document.getElementById('targetPoints').value === '1250');
        await submit(b, 42);
        await score(42, 1);
        // A stale reset cannot erase an entry that wasn't shown before confirmation.
        await b.evaluate(() => { window.delaySync = true; });
        await submit(a, 5);
        await score(47, 2, [a]);
        b.once('dialog', dialog => dialog.accept());
        await b.click('#resetBtn');
        await score(47, 2);
        await a.reload();
        await score(47, 2);
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }
}

runChecks(async (browser, engine) => {
    await check(browser, 'Asia/Shanghai', 320);
    await check(browser, 'America/Los_Angeles', 1366);
    await checkSharedHistory(browser);
    console.log(engine, 'planner passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
