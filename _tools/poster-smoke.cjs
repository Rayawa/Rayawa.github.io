// Measure rendered text after fonts and the viewport have settled.
const { site, localContext, runChecks } = require('./browser-site.cjs');
const assert = require('node:assert/strict');

const sizes = [
    [320, 568], [360, 800], [375, 667], [390, 844], [412, 915], [480, 320],
    [568, 320], [667, 375], [700, 900], [701, 526], [768, 1024], [800, 1280],
    [801, 600], [844, 390], [896, 414], [912, 1368], [960, 540], [1024, 600],
    [1024, 768], [1180, 820], [1280, 600], [1280, 720], [1366, 768], [1440, 900],
    [1536, 864], [1920, 1080], [2560, 1080], [2560, 1440], [3440, 1440]
];

async function inspect() {
    await document.fonts.ready;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const issues = [];
    const check = (test, message) => { if (!test) issues.push(message); };
    const box = el => el.getBoundingClientRect();
    const nav = box(document.querySelector('#navbar'));
    check(document.documentElement.scrollWidth <= innerWidth + 1, 'document overflows');
    const essay = document.querySelector('#aboutTextBlock .home-bio-block');
    const padding = parseFloat(getComputedStyle(essay).paddingLeft);
    for (const element of essay.querySelectorAll('.home-bio-prose')) {
        check(Math.abs(box(element).left - box(essay).left - padding) < 1 &&
            Math.abs(box(essay).right - box(element).right - padding) < 1, 'narrow ' + element.className);
    }
    for (const p of essay.querySelectorAll('.home-bio-prose p')) {
        const style = getComputedStyle(p);
        const indent = p.matches(':lang(zh):not(.home-bio-sign)') ? 2 * parseFloat(style.fontSize) : 0;
        check(Math.abs(parseFloat(style.textIndent) - indent) < .1, 'incorrect paragraph indent ' + p.id);
    }
    // Check the rendered colors, including inherited masthead and footer
    // rules, so one shared accent cannot silently replace the sky blue.
    if (innerWidth === 1920 && innerHeight === 1080) {
        const palette = [
            ['#home .home-motto-line, .home-overview-title span, .home-bridge-num', 'rgb(182, 221, 250)'],
            ['.home-bridge-sub', 'rgb(246, 246, 244)'],
            ['#navbar .home-languages a[aria-current], .home-metric-arrow, .footer-heading', 'rgb(181, 214, 220)'],
            ['#about .home-chapter-subtitle', 'rgb(200, 207, 212)'],
            ['.footer-description', 'rgb(160, 169, 177)']
        ];
        for (const [selectors, color] of palette) {
            for (const selector of selectors.split(', ')) {
                const elements = document.querySelectorAll(selector);
                check(elements.length && [...elements].every(el => getComputedStyle(el).color === color),
                    selector + ' expected ' + color);
            }
        }
    }
    const posters = ['home', 'pillars', 'bridge-projects', 'bridge-gallery'];
    for (const id of posters) {
        const section = document.getElementById(id);
        const frame = box(section);
        check(Math.abs(frame.height - innerHeight) <= 2, id + ' is not one viewport');
        check(Math.abs(frame.left) <= 1 && Math.abs(frame.right - innerWidth) <= 1, id + ' leaves a side gutter');
        if (id === 'home') {
            check(getComputedStyle(section.querySelector('h1')).fontFamily.includes('Inter') &&
                getComputedStyle(section.querySelector('.home-motto-line')).fontStyle === 'italic', 'opening type changed');
        } else {
            const tint = getComputedStyle(section.querySelector('.home-bridge-stage'), '::before');
            check(tint.backgroundImage.includes('linear-gradient') && tint.pointerEvents === 'none',
                id + ' needs a directional gradient');
            if (id !== 'pillars' && innerWidth > 700) {
                check(tint.backgroundImage.includes('radial-gradient'), id + ' needs edge shading');
            }
            for (const label of section.querySelectorAll('.pillar-name, .home-bridge-heading')) {
                const style = getComputedStyle(label);
                const face = label.matches(':lang(zh)') ? 'Ray Home Serif SC' : 'Archivo';
                check(style.fontWeight === '600' && style.fontFamily.includes(face), 'chapter type ' + id);
            }
            for (const number of section.querySelectorAll('.pillar-num, .home-bridge-num')) {
                const style = getComputedStyle(number);
                check(style.fontStyle === 'italic' && style.fontFamily.includes('Georgia'), 'chapter number ' + id);
            }
        }
        const text = 'h1, .pillar-name, .pillar-num, .pillar-arrow, .home-bridge-num, .home-bridge-heading, .home-bridge-sub';
        for (const element of section.querySelectorAll(text)) {
            if (!element.offsetWidth) continue;
            const rect = box(element);
            const range = document.createRange();
            range.selectNodeContents(element);
            const glyphs = range.getBoundingClientRect();
            const label = id + ' ' + (element.className || element.tagName);
            check(rect.top >= frame.top + nav.height - 1, label + ' behind masthead');
            check(rect.bottom <= frame.bottom + 1, label + ' below poster');
            check(glyphs.left >= -1 && glyphs.right <= innerWidth + 1 &&
                rect.right <= innerWidth + 1 && element.scrollWidth <= element.clientWidth + 3,
                label + ' clipped text');
        }
        if (id === 'pillars') continue;
        const title = section.querySelector('h1, .home-bridge-heading');
        const last = section.querySelector('.home-bridge-sub') || title;
        const cue = section.querySelector('.home-scroll-cue');
        const credit = section.querySelector('.home-photo-credit');
        if (cue?.offsetWidth) check(box(cue).top >= box(last).bottom - 3, id + ' cue overlaps text');
        if (credit) check(box(last).bottom < box(credit).top, id + ' credit overlaps text');
        if (innerWidth === 1920 && innerHeight === 1080) {
            check(Math.abs(box(title).left - 72) <= 1, id + ' constrained to prose column');
            const size = parseFloat(getComputedStyle(title).fontSize);
            check(Math.abs(size - (id === 'home' ? 176 : 105.6)) < 1, id + ' type scale');
            if (id !== 'home') check(parseFloat(getComputedStyle(last).fontSize) === 32, id + ' subtitle scale');
        }
    }

    const profile = box(document.getElementById('overview'));
    if (innerWidth >= 1024 && innerHeight >= 600) {
        check(Math.abs(profile.height - innerHeight) <= 2, 'profile height ' + profile.height);
    }
    const metrics = [...document.querySelectorAll('.home-metric')].map(box);
    check(metrics.every(r => Math.abs(r.top - metrics[0].top) < 1), 'metrics not in one row');
    check(metrics[0].top >= box(document.querySelector('.home-overview-lead')).bottom, 'metrics cover lead');
    check(metrics[0].bottom < box(document.querySelector('.profile-steps')).top, 'metrics below interests');
    if (innerWidth > 740) check(metrics[2].right <= box(document.querySelector('.home-portrait')).left, 'metrics outside left column');
    if (innerWidth >= 960) {
        const cards = [...document.querySelectorAll('[data-focus-item]')].map(box);
        check(cards.every(c => Math.abs(c.top - cards[0].top) < 1) &&
            cards[0].right < cards[1].left && cards[1].right < cards[2].left && cards[2].right < cards[3].left, 'focus row');
    } else if (innerWidth > 359) {
        const cards = [...document.querySelectorAll('[data-focus-item]')].map(box);
        check(Math.abs(cards[0].top - cards[1].top) < 1 && Math.abs(cards[2].top - cards[3].top) < 1 &&
            Math.abs(cards[0].left - cards[2].left) < 1 && cards[0].bottom < cards[2].top, 'focus grid');
    }
    const components = '.profile-step, .home-metric, .home-overview-lead, .home-star-link, .home-portrait';
    for (const el of document.getElementById('overview').querySelectorAll(components)) {
        check(box(el).bottom <= profile.bottom + 1 && el.scrollWidth <= el.clientWidth + 2, 'profile clipping ' + el.className);
    }
    return issues;
}

runChecks(async (browser, engine) => {
    const context = await localContext(browser, {reducedMotion: 'reduce'});
    const failures = [];
    try {
        const page = await context.newPage();
        for (const locale of ['', 'en/', 'fr/']) {
            await page.goto(site + locale);
            for (const [width, height] of sizes) {
                await page.setViewportSize({width, height});
                const issues = await page.evaluate(inspect);
                if (issues.length) failures.push([locale || 'zh/', width, height, ...issues]);
            }
        }
    } finally {
        await context.close();
    }
    assert.deepEqual(failures, [], engine + ' ' + JSON.stringify(failures));
    console.log(engine, 3 * sizes.length, 'poster and profile layouts passed');
}).catch(error => { console.error(error); process.exitCode = 1; });
