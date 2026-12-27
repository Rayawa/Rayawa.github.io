const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { root, pages, pageInfo, update, sitemap, viewer } = require('../_tools/metadata.cjs');

const files = pages();
const read = name => fs.readFileSync(path.join(root, name));
const documents = new Map(files.map(file => {
    const html = read(file).toString();
    // The 3D viewer carries an embedded binary model. Only its head is relevant here.
    return [file, file === viewer ? html.slice(0, html.indexOf('</head>') + 7) : html];
}));
const domain = 'https://rayawa.top/';
const canon = file => domain + file.replace(/(^|\/)index\.html$/, '$1');

test('every HTML document has one consistent localized head and a distinct social image', () => {
    const images = new Set();
    for (const [file, html] of documents) {
        const head = html.slice(0, html.indexOf('</head>'));
        const values = key => Array.from(head.matchAll(/<meta (?:name|property)="([^"]+)" content="([^"]+)"/g))
            .filter(([, k]) => key === k).map(([, , v]) => v);
        function one(key) {
            const entries = values(key);
            assert.equal(entries.length, 1, `${file} ${key}`);
            return entries[0];
        }
        const info = pageInfo(file, html);
        assert.equal(update(file, html), html, `${file} needs node _tools/metadata.cjs`);
        assert.ok(head.includes(`<html lang="${info.lang.tag}"`), file);
        assert.equal(head.match(/<title>/g)?.length, 1, file);
        assert.equal(head.match(/rel="canonical"/g)?.length, 1, file);
        assert.ok(head.includes(`rel="canonical" href="${canon(file)}"`), file);
        for (const key of ['keywords','author','theme-color','robots','viewport','og:site_name','og:type','og:image:alt','twitter:site','twitter:creator']) one(key);
        assert.equal(one('robots').includes('noindex'), file === '404.html');
        assert.equal(one('og:locale'), info.lang.locale);
        assert.equal(one('twitter:card'), 'summary_large_image');
        for (const prefix of ['og', 'twitter']) {
            assert.equal(one(prefix + ':url'), canon(file));
            assert.equal(one(prefix + ':description'), one('description'));
            assert.equal(one(prefix + ':title'), one('og:title'));
            assert.equal(one(prefix + ':image'), domain + info.share);
            assert.equal(one(prefix + ':image:alt'), one('og:image:alt'));
        }
        assert.equal(one('og:image:type'), 'image/jpeg');
        assert.equal(one('og:image:secure_url'), one('og:image'));
        assert.equal(one('og:image:width'), '1200');
        assert.equal(one('og:image:height'), '630');
        images.add(one('og:image'));
        const json = JSON.parse(head.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
        assert.equal(json.url, canon(file));
        assert.equal(json.inLanguage, info.lang.tag);
        assert.equal(json.primaryImageOfPage.url, one('og:image'));
        assert.equal(json.description, info.description);
        if (json.breadcrumb) assert.equal(json.breadcrumb.itemListElement.at(-1).item, canon(file));
        const alts = [...head.matchAll(/rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)];
        assert.equal(alts.length, info.isolated ? 0 : 4, file);
        assert.equal(values('og:locale:alternate').length, info.isolated ? 0 : 2);
        for (const [, code, href] of alts) {
            const target = ({'zh-CN':'', en:'en/', fr:'fr/', 'x-default':''})[code] + info.group;
            assert.equal(href, canon(target));
            assert.ok(documents.get(target).includes(`hreflang="${info.lang.tag}" href="${canon(file)}"`));
        }
    }
    assert.equal(images.size, files.length);
});

test('sitemap covers the real public pages and omits 404', () => {
    const xml = read('sitemap.xml').toString();
    assert.equal(xml, sitemap(files));
    assert.ok(!xml.includes('404.html'));
    assert.ok(read('robots.txt').toString().includes(`Sitemap: ${domain}sitemap.xml`));
    const actual = fs.readdirSync(root, { recursive: true })
        .filter(file => !file.split(path.sep).some(part => /^[._]/.test(part) || part === 'node_modules'))
        .filter(file => file.endsWith('.html'));
    assert.deepEqual(actual.sort(), [...files].sort());
});

test('all local page, font, image and resource targets exist', () => {
    for (const [file, html] of documents) {
        function check(value) {
            const link = new URL(value, canon(file));
            if (link.origin + '/' !== domain) return;
            const name = decodeURIComponent(link.pathname);
            const local = path.join(root, name, name.endsWith('/') ? 'index.html' : '');
            assert.ok(fs.existsSync(local), `${file} → ${name}`);
        }
        const markup = html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, tag => tag.split('>')[0] + '>');
        for (const [, url] of markup.matchAll(/\s(?:href|src|data-thumb|poster)="([^"]+)"/g)) check(url);
        for (const [, set] of markup.matchAll(/\ssrcset="([^"]+)"/g)) {
            for (const option of set.split(',')) check(option.trim().split(/\s+/)[0]);
        }
        if (file.endsWith('index.html')) {
            assert.equal(markup.match(/class="project-briefing"/g)?.length, 25);
            assert.equal(markup.match(/data-thumb="/g)?.length, 23);
            assert.ok(markup.includes('class="profile-intro"') && markup.includes('id="particles-js"'));
        }
    }
});

// Inspect actual JPEG marker segments. Compressed pixel bytes may contain marker-like strings.
function jpeg(file) {
    const buf = read(file);
    assert.equal(buf.readUInt16BE(0), 0xffd8, file);
    let size;
    for (let i = 2; i < buf.length;) {
        assert.equal(buf[i++], 0xff, file);
        while (buf[i] === 0xff) i++;
        const id = buf[i++];
        if (id === 0xda) break;
        assert.ok(![0xe1, 0xed, 0xfe].includes(id), `EXIF/XMP, IPTC or comment found in ${file}`);
        if ([0xc0, 0xc1, 0xc2].includes(id)) size = [buf.readUInt16BE(i + 5), buf.readUInt16BE(i + 3)];
        const length = buf.readUInt16BE(i);
        assert.ok(length >= 2);
        i += length;
    }
    assert.ok(size, file);
    return size;
}

test('social cards are really 1200 × 630 and exported photographs do not carry private metadata', () => {
    for (const [file, html] of documents) {
        const info = pageInfo(file, html);
        assert.deepEqual(jpeg(info.share), [1200, 630], file);
    }
    const gallery = 'static/resources/main_page/gallery';
    for (const file of fs.readdirSync(path.join(root, gallery))) {
        if (/\.jpe?g$/i.test(file)) jpeg(`${gallery}/${file}`);
    }
    const home = 'static/resources/home';
    for (const file of fs.readdirSync(path.join(root, home), { recursive: true })) {
        if (!file.endsWith('.webp')) continue;
        const buf = read(`${home}/${file}`);
        assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
        for (let pos = 12; pos < buf.length;) {
            const chunk = buf.toString('ascii', pos, pos + 4);
            assert.ok(!['EXIF','XMP '].includes(chunk), `${file} ${chunk}`);
            const length = buf.readUInt32LE(pos + 4);
            pos += 8 + length + (length % 2);
        }
    }
});
