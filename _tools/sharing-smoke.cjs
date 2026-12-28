// Inspect the static files a crawler can read without running site scripts.
// SITE_DIR may point to a Jekyll build. Never request a public or preview URL.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const source = path.resolve(__dirname, '..');
const site = path.resolve(process.env.SITE_DIR || source);
const origin = 'https://rayawa.top/';
const canonical = file => origin + file.replace(/(^|\/)index\.html$/, '$1');
const locales = { 'zh-CN': 'zh_CN', en: 'en_US', fr: 'fr_FR' };
const isolated = new Set(['404.html', 'static/resources/astrapluscar/room.html']);
const decode = s => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'").replaceAll('&amp;', '&');

// Compare directory entries, including case, even on a case-insensitive disk.
function inventory(directory, prefix = '') {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
        if (/^[._]/.test(entry.name) || entry.name === 'node_modules') return [];
        const file = prefix + entry.name;
        return entry.isDirectory() ? inventory(path.join(directory, entry.name), file + '/') : [file];
    });
}

// Use the byte range from Meta's crawler example, including for the large 3D viewer.
const sample = Buffer.alloc(524289);
function readHead(directory, file) {
    const fd = fs.openSync(path.join(directory, file), 'r');
    try {
        const bytes = fs.readSync(fd, sample, 0, sample.length, 0);
        const end = sample.subarray(0, bytes).indexOf('</head>');
        assert.ok(end > 0, file + ' has no complete head in the initial byte range');
        return sample.toString('utf8', 0, end);
    } finally {
        fs.closeSync(fd);
    }
}

// Only the site's generated markup is in scope. Ignore comments and script bodies.
function metadata(head) {
    const clean = head.replace(/<!--[^]*?-->|<(style|template)\b[^>]*>[^]*?<\/\1>/gi, '');
    const markup = clean.replace(/<script\b[^>]*>[^]*?<\/script>/gi, '');
    const tags = markup.match(/<title>[^<]+<\/title>|<html\b[^>]*>|<meta\b[^>]*>|<link rel="(?:canonical|alternate|image_src)"[^>]*>/g);
    const schema = clean.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)?.[1];
    return { tags, schema };
}

const files = new Set(inventory(site));
const pages = paths => [...paths].filter(file => file.endsWith('.html')).sort();
const html = pages(files);
if (site !== source) assert.deepEqual(html, pages(inventory(source)), 'HTML inventory differs from source');
const read = file => fs.readFileSync(path.join(site, file));
const robots = read('robots.txt').toString().replace(/#.*/g, '').split(/\r?\n/).map(line => line.trim()).filter(Boolean);
assert.deepEqual(robots, ['User-agent: *', 'Allow: /', 'Sitemap: ' + origin + 'sitemap.xml']);
const xml = read('sitemap.xml').toString().replace(/<!--[^]*?-->/g, '');
const sitemap = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), m => m[1]);
assert.deepEqual(sitemap.sort(), html.filter(file => file !== '404.html').map(canonical).sort());

const images = new Set();
let largest = 0;
let lastOgByte = 0;
for (const file of html) {
    const head = readHead(site, file);
    const { tags, schema } = metadata(head);
    assert.ok(schema && tags, file);
    if (site !== source) {
        const original = metadata(readHead(source, file));
        assert.deepEqual(tags, original.tags, file + ' has stale or modified metadata');
        assert.equal(schema, original.schema, file + ' has stale or modified JSON-LD');
    }
    const fields = new Map();
    for (const tag of tags) {
        const attrs = Object.fromEntries(Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g), m => [m[1], m[2]]));
        const key = attrs.property || attrs.name || attrs.rel;
        if (!key) continue;
        if (key.startsWith('og:')) {
            assert.equal(attrs.property, key, file);
            const end = head.lastIndexOf(tag) + tag.length;
            lastOgByte = Math.max(lastOgByte, Buffer.byteLength(head.slice(0, end)));
        }
        if (key.startsWith('twitter:')) assert.equal(attrs.name, key, file);
        const name = attrs.hreflang || key;
        if (!fields.has(name)) fields.set(name, []);
        fields.get(name).push(decode(attrs.content ?? attrs.href ?? ''));
    }
    const expect = (name, value) => assert.deepEqual(fields.get(name), [value], file + ' ' + name);
    const lang = file.match(/^(en|fr)\//)?.[1] || 'zh-CN';
    const group = file.replace(/^(en|fr)\//, '');
    const url = canonical(file);
    const info = JSON.parse(schema);
    const image = 'static/resources/social/' + lang.split('-')[0] + '/' + path.basename(file, '.html') + '.jpg';
    assert.ok(tags.includes('<html lang="' + lang + '">'), file);
    assert.equal(info.url, url, file);
    assert.equal(info.inLanguage, lang, file);
    assert.equal(info.primaryImageOfPage.url, origin + image, file);
    assert.ok(info.name.trim() && info.description.trim() && info.primaryImageOfPage.caption.trim(), file);
    const titles = tags.filter(tag => tag.startsWith('<title>')).map(tag => decode(tag.slice(7, -8)));
    assert.deepEqual(titles, [info.name], file);
    expect('description', info.description);
    for (const key of ['og', 'twitter']) {
        expect(key + ':title', info.name);
        expect(key + ':description', info.description);
        expect(key + ':image:alt', info.primaryImageOfPage.caption);
    }
    for (const key of ['robots', 'googlebot']) {
        expect(key, file === '404.html' ? 'noindex, follow' : 'index, follow, max-image-preview:large');
    }
    for (const name of ['canonical', 'og:url', 'twitter:url']) expect(name, url);
    for (const name of ['og:image', 'og:image:secure_url', 'twitter:image', 'image_src', 'thumbnail']) {
        expect(name, origin + image);
    }
    expect('twitter:card', 'summary_large_image');
    expect('twitter:site', '@Rayawa');
    expect('twitter:creator', '@Rayawa');
    const article = info.mainEntity?.['@type'] === 'TechArticle';
    expect('og:type', article ? 'article' : 'website');
    if (article) {
        expect('article:author', lang === 'zh-CN' ? origin : origin + lang + '/');
        assert.ok(fields.get('article:section')?.[0]?.trim(), file);
    }
    assert.ok(fields.get('application-name')?.[0]?.trim(), file);
    expect('og:site_name', fields.get('application-name')?.[0]);
    expect('og:image:width', '1200');
    expect('og:image:height', '630');
    expect('og:image:type', 'image/jpeg');
    expect('og:locale', locales[lang]);
    const alternates = tags.filter(tag => tag.includes('rel="alternate"'));
    if (isolated.has(file)) {
        assert.equal(alternates.length, 0, file);
        assert.ok(!fields.has('og:locale:alternate'), file);
    } else {
        assert.equal(alternates.length, 4, file);
        for (const code of ['zh-CN', 'en', 'fr', 'x-default']) {
            const target = (code === 'en' || code === 'fr' ? code + '/' : '') + group;
            assert.ok(files.has(target), file + ' → ' + target);
            expect(code, canonical(target));
        }
        const others = Object.values(locales).filter(locale => locale !== locales[lang]);
        assert.deepEqual(fields.get('og:locale:alternate')?.sort(), others.sort(), file);
    }

    assert.ok(files.has(image), file + ' → ' + image);
    const jpeg = read(image);
    assert.equal(jpeg.readUInt16BE(0), 0xffd8, image);
    assert.equal(jpeg.readUInt16BE(jpeg.length - 2), 0xffd9, image);
    assert.ok(jpeg.length < 5_000_000, image + ' must stay below 5 MB');
    if (site !== source) assert.ok(jpeg.equals(fs.readFileSync(path.join(source, image))), image + ' differs from source');
    largest = Math.max(largest, jpeg.length);
    images.add(image);
}
assert.equal(images.size, html.length);
console.log('Checked %d local HTML pages, %d sitemap URLs and %d images (largest %d bytes).',
    html.length, sitemap.length, images.size, largest);
console.log('All Open Graph tags fit in the first %d bytes.', lastOgByte);
