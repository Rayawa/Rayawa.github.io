// Exercise both rounds locally. No answers may leave the document or outlive retry.
const assert = require('node:assert/strict');
const {site, localContext, runChecks} = require('./browser-site.cjs');

const examples = {
    '': {
        order: '家庭>事业>自我成长', same: '家庭 ＞ 事业 ＞ 自我成长', reversed: '自我成长>事业>家庭',
        yes: '支持', no: '不支持', against: '反对'
    },
    'fr/': {
        order: 'famille>carrière>développement', same: 'Famille > carrière > développement personnel',
        reversed: 'développement>carrière>famille', yes: 'accord', no: 'désaccord', against: 'contre'
    },
    'en/': {
        order: 'family>career>self-growth', same: 'Family > job > self-growth',
        reversed: 'self-growth>career>family', yes: 'agree', no: 'disagree', against: 'oppose'
    }
};

async function check(browser, engine) {
    const context = await localContext(browser, {reducedMotion: 'reduce'});
    try {
        const page = await context.newPage();
        const errors = [];
        page.setDefaultTimeout(9000);
        page.on('pageerror', error => errors.push(error.message));
        page.on('request', request => {
            if (request.method() !== 'GET' || request.url().includes('sample-answer')) errors.push('Unexpected request');
        });
        const guarded = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', {cancelable: true})));
        const state = () => page.evaluate(() => {
            const app = document.getElementById('xxh-app');
            return {
                wide: document.documentElement.scrollWidth > innerWidth + 1,
                focus: document.activeElement.tagName,
                count: app.querySelector('progress')?.value,
                errors: app.querySelectorAll('.xxh-invalid').length,
                active: [...app.querySelectorAll('input')].some(el => el.type === 'radio' ? el.checked : el.value),
                questions: [...app.querySelectorAll('.xxh-q-text')].map(el => el.textContent)
            };
        });
        const fill = (ratio, different, answers) => page.evaluate(({ratio, different, answers}) => {
            for (const group of document.querySelectorAll('.xxh-question')) {
                const input = group.querySelector('input');
                if (input.type === 'radio') {
                    group.querySelectorAll('input')[different ? 1 : 0].click();
                    continue;
                }
                if (answers && input.id === 'xxh-baseValue-0') input.value = answers[0];
                else if (answers && input.id === 'xxh-social-0') input.value = answers[1];
                else input.value = input.type === 'text' ? (different ? 'xyz' : 'sample-answer')
                    : group.dataset.type === 'num100' ? ratio : different ? 2 : 1;
                input.dispatchEvent(new Event('input', {bubbles: true}));
            }
        }, {ratio, different, answers});

        for (const [locale, width, height] of [['', 390, 844], ['fr/', 320, 568], ['en/', 1366, 800]]) {
            await page.setViewportSize({width, height});
            await page.goto(site + locale + 'projects/xxh.html');
            const seen = new Set();
            const {order, same, reversed, yes, no, against} = examples[locale];
            for (const [random, ratio, different, score, firstAnswers, secondAnswers] of [
                [.37, 0, false, 100], [.37, 10, false, 100], [.37, 11, false, 99.45],
                [.37, 100, true, 0], [.99, 0, false, 100], [.01, 0, false, 100],
                // The ranking is worth 5 points. Each social question is worth 10/3.
                [.99, 0, false, 95, [order, yes], [reversed, yes]],
                [.99, 0, false, 96.67, [order, yes], [same, no]],
                [.99, 0, false, 100, [order, no], [same, against]]
            ]) {
                // Fix the draw, including runs with and without the optional split question.
                await page.evaluate(value => { Math.random = () => value; }, random);
                await page.click('#xxh-start');
                const start = await state();
                assert.equal(start.questions.length, 19);
                start.questions.forEach(text => seen.add(text));
                assert.equal(start.count, 0);
                assert.equal(start.active, false);
                assert.equal(start.wide, false);
                assert.equal(start.focus, 'H1');
                assert.equal(await guarded(), false);
                if (seen.size === 19 && ratio === 0 && random === .37) {
                    await page.click('#xxh-submit');
                    const invalid = await state();
                    assert.equal(invalid.focus, 'INPUT');
                    assert.equal(invalid.errors, 19);
                    assert.equal(invalid.wide, false);
                    assert.ok(await page.evaluate(() => {
                        const input = document.activeElement;
                        const box = input.getBoundingClientRect();
                        return input.getAttribute('aria-invalid') === 'true' && input.labels.length &&
                            document.getElementById(input.getAttribute('aria-describedby')).textContent &&
                            box.top >= document.querySelector('.xxh-quiz-header').getBoundingClientRect().bottom &&
                            box.bottom < innerHeight;
                    }));
                    await page.locator('.xxh-option').first().click();
                    await page.keyboard.press('ArrowRight');
                    assert.equal((await state()).count, 1);
                    const amount = page.locator('.xxh-input-num').first();
                    for (const value of ['-9', '2.5']) {
                        await amount.fill(value);
                        assert.equal(await amount.inputValue(), value);
                        assert.equal(await amount.getAttribute('aria-invalid'), 'true');
                    }
                    await amount.fill('0');
                    assert.equal(await amount.getAttribute('aria-invalid'), null);
                    const a = page.locator('.xxh-num100-a');
                    const b = page.locator('.xxh-num100-b');
                    await a.fill('57');
                    assert.equal(await b.inputValue(), '43');
                    await b.fill('75');
                    assert.equal(await a.inputValue(), '25');
                    assert.equal((await state()).count, 3);
                    await a.fill('');
                    assert.equal(await b.inputValue(), '');
                    await b.fill('101');
                    assert.equal(await b.getAttribute('aria-invalid'), 'true');
                    assert.equal((await state()).count, 2);
                    await page.click('#xxh-jump');
                    assert.equal((await state()).focus, 'INPUT');
                    assert.equal(await guarded(), true);
                }
                await fill(0, false, firstAnswers);
                assert.equal((await state()).count, 19);
                await page.click('#xxh-jump');
                assert.equal(await page.evaluate(() => document.activeElement.id), 'xxh-submit');
                await page.keyboard.press('Enter');
                const handoff = await state();
                assert.equal(handoff.focus, 'H1');
                assert.equal(handoff.wide, false);
                assert.equal(await page.locator('input').count(), 0);
                assert.equal(await guarded(), true);
                await page.click('#xxh-ready');
                const second = await state();
                assert.equal(second.active, false);
                assert.equal(second.count, 0);
                assert.deepEqual(second.questions, start.questions);
                await fill(ratio, different, secondAnswers);
                await page.click('#xxh-submit');
                const result = await state();
                assert.equal(result.focus, 'H1');
                assert.equal(result.wide, false);
                assert.equal(await page.locator('.xxh-detail-grid dd').count(), 9);
                assert.equal(await page.locator('.xxh-dim-scores dd').count(), 3);
                const actual = Number((await page.textContent('.xxh-score-num')).replace(',', '.'));
                assert.equal(actual, score, (locale || 'zh') + ' draw ' + random + ' gap ' + ratio + ' expected ' + score);
                assert.equal(await guarded(), false);
                assert.ok(await page.evaluate(() => ![document.body.innerHTML, JSON.stringify(localStorage),
                    JSON.stringify(sessionStorage), location.href].some(s => s.includes('sample-answer'))));
                await page.click('#xxh-retry');
                assert.equal((await state()).focus, 'H1');
            }
            assert.equal(seen.size, 23, 'exercise the whole pool');
        }
        assert.deepEqual(errors, []);
    } finally {
        await context.close();
    }

    const plain = await localContext(browser, {javaScriptEnabled: false, viewport: {width: 320, height: 568}});
    try {
        const page = await plain.newPage();
        await page.goto(site + 'fr/projects/xxh.html');
        assert.equal(await page.locator('main h1').isVisible(), true);
        assert.equal(await page.locator('#xxh-fallback').isVisible(), true);
        assert.equal(await page.locator('#xxh-start').isVisible(), false);
        assert.ok((await page.locator('main a').getAttribute('href')).endsWith('#projects'));
    } finally {
        await plain.close();
    }
    console.log(engine, '27 two-person runs across three languages, privacy, scoring, keyboard and script fallback passed');
}

runChecks(check).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
