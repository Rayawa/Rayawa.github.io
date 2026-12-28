// Serve the checkout or a Jekyll output directory to Playwright without a
// listening socket. External requests, including analytics, never leave the test.
const path = require('node:path');
const { root } = require('./metadata.cjs');
const site = 'http://localhost:8359/';
const origin = new URL(site).origin;

async function localContext(browser, options) {
    const context = await browser.newContext({ ...options, serviceWorkers: 'block' });
    const directory = path.resolve(process.env.SITE_DIR || root);
    await context.route(/^https?:/, route => {
        const request = route.request();
        const url = new URL(request.url());
        if (url.origin !== origin) return route.fulfill({ status: 204 });
        const pathname = decodeURIComponent(url.pathname);
        const file = path.resolve(directory, '.' + pathname, pathname.endsWith('/') ? 'index.html' : '');
        if (!file.startsWith(directory + path.sep)) return route.abort();
        return route.fulfill({ path: file }).catch(() => route.fulfill({ status: 404, body: '' }).catch(() => {}));
    });
    return context;
}

const supported = ['chromium', 'webkit', 'firefox'];

async function runChecks(check) {
    const playwright = require('playwright-core');
    for (const engine of (process.argv.length > 2 ? process.argv.slice(2) : supported)) {
        if (!supported.includes(engine)) throw new Error('Unknown engine ' + engine);
        const browser = await playwright[engine].launch({
            executablePath: engine === 'chromium' ? process.env.CHROME_PATH : undefined
        });
        try {
            await check(browser, engine);
        } finally {
            await browser.close();
        }
    }
}

module.exports = { site, localContext, runChecks };
