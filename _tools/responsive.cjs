// Offline viewport matrix. Use e.g. node _tools/responsive.cjs webkit index.html fr/index.html
const playwright = require('playwright-core');
const { pages, viewer } = require('./metadata.cjs');
const { site, localContext } = require('./browser-site.cjs');

const viewports = [
    [320, 568], [360, 800], [390, 844], [430, 932], [568, 320], [667, 375],
    [700, 1024], [768, 1024], [800, 1280], [801, 1080], [844, 390],
    [900, 600], [959, 720], [960, 680], [1024, 768], [1180, 820],
    [1280, 720], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080]
];

async function inspect() {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const problems = [];
    const width = document.documentElement.clientWidth;
    for (const font of document.fonts) {
        if (font.status === 'error') problems.push('font failed ' + font.family);
    }
    for (const icon of document.querySelectorAll('i:is(.fas,.fa,.far,.fab)')) {
        if (icon.offsetWidth && getComputedStyle(icon, '::before').content === 'none') {
            problems.push('missing icon ' + icon.className);
        }
    }
    const label = el => (el.id ? '#' + el.id : el.tagName + '.' + String(el.className).split(' ')[0]);
    const visible = el => el.offsetWidth && getComputedStyle(el).visibility !== 'hidden';
    if (document.documentElement.scrollWidth > width + 1) problems.push('document overflow');
    const nav = [...document.querySelectorAll('.home-nav-inner > *')].filter(visible)
        .map(el => el.getBoundingClientRect()).sort((a,b) => a.x - b.x);
    if (nav.some((rect, i) => i && rect.left < nav[i - 1].right - 1)) problems.push('overlapping navigation');
    for (const el of document.querySelectorAll('main, header, nav, footer, h1, h2, h3, h4, p, button, summary, a, input, textarea, select, .footer-content, .home-languages, .story-visual, .project-toolbar')) {
        if (!visible(el) || el.closest('pre, .home-skip, .pe-toc-inner, .signal-lightbox, .fab-tooltip, [inert]')) continue;
        const rect = el.getBoundingClientRect();
        if (rect.left >= -1 && rect.right <= width + 1) continue;
        // Local scrolling is deliberate for long code, timelines and numerical tables.
        let parent = el.parentElement;
        while (parent && parent !== document.body && !/^(auto|scroll)$/.test(getComputedStyle(parent).overflowX)) parent = parent.parentElement;
        if (parent === document.body) problems.push(`${label(el)} outside [${Math.round(rect.left)},${Math.round(rect.right)}]`);
    }
    return [...new Set(problems)].slice(0, 8);
}

async function run(engine, files) {
    const browser = await playwright[engine].launch();
    let count = 0, failed = 0;
    try {
        const context = await localContext(browser, { reducedMotion: 'reduce' });
        const page = await context.newPage();
        const errors = new Set();
        page.on('pageerror', error => errors.add(error.message));
        page.on('response', r => { if (r.status() >= 400) errors.add(r.url()); });
        for (const file of files) {
            errors.clear();
            await page.goto(site + file);
            if (file.endsWith('Hi3861-readme.html')) await page.waitForSelector('#mdContainer h2');
            const duplicates = await page.evaluate(() => {
                const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
                return ids.filter((id, i) => ids.indexOf(id) !== i);
            });
            if (duplicates.length) errors.add('duplicate id ' + duplicates.join(','));
            for (const [width, height] of viewports) {
                await page.setViewportSize({width, height});
                const problems = await page.evaluate(inspect);
                if (problems.length) {
                    console.error(file, width, height, problems.join(', '));
                    failed++;
                }
                count++;
            }
            if (errors.size) {
                console.error(file, [...errors]);
                failed++;
            }
        }
    } finally {
        await browser.close();
        console.log(`${engine} ${browser.version()} · ${count} viewports · ${failed} failures`);
    }
    if (failed) process.exitCode = 1;
}

const [engine = 'chromium', ...files] = process.argv.slice(2);
run(engine, files.length ? files : pages().filter(file => file !== viewer)).catch(error => {
    console.error(error);
    process.exitCode = 1;
});
