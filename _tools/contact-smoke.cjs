// Exercise the real submit handler with inert fixtures. Neither destination nor
// the routing value is used by the test, and all requests stay inside Playwright.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { root } = require('./metadata.cjs');
const { site, localContext, runChecks } = require('./browser-site.cjs');

const script = '**/static/js/index.js*';
const fixture = 'offline-fixture-key';
const source = fs.readFileSync(path.resolve(process.env.SITE_DIR || root, 'static/js/index.js'), 'utf8')
    .replace(/const URL_GENERAL = .*?;/, `const URL_GENERAL = "${site}inbox";`)
    .replace(/const URL_INTIMATE = .*?;/, `const URL_INTIMATE = "${site}other";`)
    .replace(/const SECRET_CODE = .*?;/, `const SECRET_CODE = "${fixture}";`);

async function check(browser, engine) {
    const context = await localContext(browser, { reducedMotion: 'reduce' });
    let release;
    try {
        const page = await context.newPage();
        page.setDefaultTimeout(12000);
        const errors = [];
        const requests = [];
        let response;
        page.on('pageerror', e => errors.push(e.message));
        page.on('dialog', dialog => {
            errors.push('Blocking dialog');
            dialog.dismiss();
        });
        await page.route(script, route => route.fulfill({contentType: 'text/javascript', body: source}));
        await page.route('**/*', async route => {
            const request = route.request();
            if (request.method() !== 'POST') return route.fallback();
            // Refuse anything except the two fixture URLs, even if the form changes.
            if (![site + 'inbox', site + 'other'].includes(request.url())) {
                errors.push('Unexpected destination');
                return route.abort();
            }
            requests.push({path: new URL(request.url()).pathname, ...request.postDataJSON()});
            const mode = response;
            if (mode === 'offline') return route.abort();
            if (mode === 'hold') await new Promise(resolve => { release = resolve; });
            return route.fulfill({status: mode === 'fail' ? 503 : 200, json: {}});
        });
        const form = page.locator('#contactForm');
        const button = form.locator('button[type=submit]');
        const status = form.locator('[role=status]');
        const message = form.locator('#message');
        const name = 'Visitor <i>demo</i>';
        const email = 'visitor@example.invalid';
        const text = 'Offline test\n→ 中文 · français';
        async function result(state) {
            await form.locator(`[role=status][data-state="${state}"]`).waitFor({timeout: state === 'error' ? 32000 : 10000});
            assert.ok((await status.innerText()).trim());
            assert.equal(await button.getAttribute('aria-disabled'), state === 'pending' ? 'true' : null);
            assert.ok(await status.evaluate(el => document.documentElement.scrollWidth <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1));
        }

        for (const [lang, width, height] of [['', 390, 844], ['en/', 1366, 768], ['fr/', 320, 568]]) {
            await page.setViewportSize({width, height});
            await page.goto(site + lang + '#contact');
            await status.waitFor({state:'attached'});
            assert.equal(await status.innerText(), '');
            await form.locator('#name').fill('  ' + name + '  ');
            await form.locator('#email').fill(email);
            await message.fill('   ');
            const start = requests.length;
            await button.click();
            assert.equal(await message.evaluate(el => el.validity.valid), false);
            assert.equal(requests.length, start);

            response = 'hold';
            await message.fill(text);
            const posted = page.waitForRequest(site + 'inbox');
            await button.click();
            await posted;
            await result('pending');
            await form.evaluate(el => el.requestSubmit());
            await message.fill('New draft');
            release();
            await result('sent');
            assert.equal(await message.inputValue(), 'New draft');
            assert.equal(requests.length, start + 1);
            assert.deepEqual(requests.at(-1), {path: '/inbox', name, email, message: text, _subject: '[rayawa.top] Message from ' + name});
            for (response of ['fail', 'offline']) {
                await message.fill(response + ' draft');
                await button.click();
                await result('error');
                assert.equal(await message.inputValue(), response + ' draft');
            }
            if (!lang) {
                response = 'hold';
                await message.fill('timeout');
                await button.click();
                await result('pending');
                await result('error');
                assert.equal(await message.inputValue(), 'timeout');
                release();
                assert.equal(requests.length, start + 4);
            }
            response = 'ok';
            await message.fill('Example ' + fixture.toUpperCase());
            await button.click();
            await result('sent');
            assert.equal(requests.at(-1).path, '/other');
            assert.ok((await status.innerText()).includes(name));
            assert.equal(await status.locator('i').count(), 0);
            assert.equal(await message.inputValue(), '');
            assert.equal(await form.locator('#email').inputValue(), '');
        }
        await page.unroute(script);
        await page.route(script, route => route.abort());
        await page.goto(site + '#contact');
        assert.equal(await button.isVisible(), false);
        assert.equal(await status.locator('a').getAttribute('href'), await page.locator('.home-contact-email').getAttribute('href'));
        assert.deepEqual(errors, []);
        console.log(engine, 'localized contact, concurrent edits, timeout and email fallback passed');
    } finally {
        release?.();
        await context.close();
    }
}

runChecks(check).catch(error => { console.error(error); process.exitCode = 1; });
