const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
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
        assert.equal(one('thumbnail'), one('og:image'));
        assert.ok(head.includes('<link rel="image_src" href="' + one('og:image') + '">'));
        assert.ok(info.title.length <= 70 && info.description.length <= 200, file);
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

test('page summaries, image descriptions and rendered artwork are distinct for every URL', () => {
    const all = [...documents].map(([file, html]) => pageInfo(file, html));
    for (const key of ['title', 'description', 'label']) {
        assert.equal(new Set(all.map(info => info[key])).size, all.length, key);
    }
    const digests = all.map(info => createHash('sha256').update(read(info.share)).digest('hex'));
    assert.equal(new Set(digests).size, all.length);
});

test('localized collections and the handbook describe the content that readers receive', () => {
    for (const prefix of ['', 'en/', 'fr/']) {
        for (const [name, pattern] of [
            ['life/books', /class="book-item"/g],
            ['life/piano', /class="piano-card /g],
            ['projects/SchoolPapers', /<article class="(?:thesis-card|pe-pub-card)\b/g]
        ]) {
            const html = documents.get(prefix + name + '.html');
            const { mainEntity } = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
            const count = (html.match(pattern) || []).length;
            assert.ok(count > 0);
            assert.equal(mainEntity.numberOfItems, count, name);
            assert.equal(mainEntity.itemListElement.length, count, name);
            assert.ok(mainEntity.itemListElement.every((item, i) => item.name && item.position === i + 1));
        }
        const manual = documents.get(prefix + 'projects/Hi3861-readme.html');
        const schema = JSON.parse(manual.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
        assert.equal(schema.mainEntity.inLanguage, 'zh-CN');
        assert.ok(manual.includes('<article id="mdContainer" class="markdown-body" lang="zh-CN">'));
        assert.equal(manual.match(/<h1\b/g)?.length, 1);
        assert.equal(manual.match(/<pre><code\b/g)?.length, 10);
        for (const id of ['structure', 'modules', 'build', 'stack', 'quick-start', 'conventions']) {
            assert.ok(manual.includes('href="#' + id + '"'));
            assert.ok(manual.includes('<h2 id="' + id + '" data-reading-anchor'));
        }
        assert.doesNotMatch(manual, /marked\.min\.js|hi3861-readme\.js/);
    }
});

test('the destination opts into motion before any external stylesheet can delay it', () => {
    for (const [name, html] of documents) {
        if (name === viewer) continue;
        const optIn = html.indexOf('@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }');
        const listener = html.indexOf('src="/static/js/route.js" async blocking="render"');
        assert.ok(optIn !== -1 && optIn < listener && listener < html.indexOf('</head>'), name);
    }
});

test('the complete profile and project controls are present in each language', () => {
    for (const file of ['index.html', 'en/index.html', 'fr/index.html']) {
        const html = documents.get(file);
        const overview = html.split('id="overview"')[1].split('</section>')[0];
        assert.doesNotMatch(overview, /profile-intro|home-overview-tagline|home-overview-actions/);
        assert.match(overview, /class="home-overview-lead"/);
        const metrics = overview.split('class="home-metrics-strip"')[1].split('</nav>')[0];
        assert.deepEqual([...metrics.matchAll(/href="([^"]+)"/g)].map(m => m[1]), ['#projects', '#about', '#gallery']);
        assert.equal(overview.match(/data-profile-step=/g)?.length, 4);
        assert.equal(overview.match(/class="home-metric"/g)?.length, 3);
        const portrait = overview.split('<figure class="home-portrait"')[1].split('</figure>')[0];
        assert.match(portrait, /<a href="thanks\.html" class="home-star-link"[^>]*aria-label="[^"]+"[^>]*>\s*<svg[^]*?<\/svg>\s*<\/a>/);
        assert.match(portrait, /<span class="home-star-tooltip">[^<]+<\/span>/);
        assert.equal(html.match(/\sdata-focus-item>/g)?.length, 4);
        assert.match(html, /class="home-about-top"[^]*<div class="home-experience" id="about-details-full">[^]*id="about-focus"/);
        assert.match(html, /<section class="home-page home-chapter home-chapter-bio" id="aboutTextBlock"/);
        assert.equal(html.match(/class="home-project-summary"/g)?.length, 14);
        assert.doesNotMatch(html, /class="gallery-play"/);
        assert.match(html, /class="home-gallery-actions"[^]*?<button type="button" class="gallery-expand"/);
        assert.doesNotMatch(html, /<details|<summary[ >]|project-descriptions|projects-show-all|briefing-mark/);
        assert.match(overview, /home-overview-lead[^]*home-metrics-strip[^]*<figure[^]*profile-steps/);
        assert.deepEqual([...overview.matchAll(/class="home-metric-num">(\d+)</g)].map(m => m[1]), ['25', '4', '12']);
        const archive = html.split('class="home-archive-grid"')[1].split('</div>')[0];
        assert.equal(archive.match(/<h4><a href=/g)?.length, 8);
        assert.equal(archive.match(/class="home-project-stack"><span>/g)?.length, 11);
        assert.doesNotMatch(html, /home-bio-index|href="#bio-\d+"/);
        assert.ok(!html.includes('aria-controls="about-bio-full"'));
        const data = JSON.parse(html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
        assert.equal(data.mentions.numberOfItems, 25);
        const entries = data.mentions.itemListElement;
        assert.equal(entries.length, 25);
        assert.ok(entries.every((entry, i) => entry.position === i + 1 && entry.name));
        assert.equal(entries.filter(entry => entry.url).length, 22);
        assert.equal(entries[0].url, canon(file).replace(/\/$/, '/projects/Dashboard.html'));
        assert.equal(entries[10].url, 'https://dr.shenjack.top/');
        const profile = html.split('<div id="about-bio-full">')[1].split('id="bio-closing"')[0];
        assert.doesNotMatch(profile, /<details|\shidden[ >]/);
        assert.equal(profile.match(/<p id="bio-\d+" data-reading-anchor>/g)?.length, 13);
        assert.equal(html.match(/\sdata-project-card\s/g)?.length, 14);
        assert.equal(html.match(/<article class="home-archive-item\b/g)?.length, 11);
        assert.equal(html.match(/\sdata-featured="true"/g)?.length, 6);
        assert.equal(html.match(/\sdata-project-tab="/g)?.length, 6);
        assert.deepEqual([...html.matchAll(/data-project-layout="(\w+)"/g)].map(m => m[1]), ['index', 'grid']);
    }
});

test('the three home pages share one gallery of twelve photos reserved for this section', () => {
    const strip = /<div class="gallery-track">[^]*?(?=<div class="home-gallery-bar">)/;
    const outside = [...documents].flatMap(([file, html]) => [
        html.replace(strip, ''), pageInfo(file, html).cover.src
    ]);
    for (const dir of ['static/css', 'static/js']) {
        for (const file of fs.readdirSync(path.join(root, dir))) outside.push(read(dir + '/' + file).toString());
    }
    const used = outside.join('\n').replace(/-880\.webp/g, '.webp');
    let original;
    for (const file of ['index.html', 'en/index.html', 'fr/index.html']) {
        const html = documents.get(file);
        assert.doesNotMatch(html, /data-collection=|gallery-collections/);
        assert.match(html, /id="home-photo-count">01 \/ 12</);
        const track = html.match(strip)[0];
        const photos = [...track.matchAll(/<img src="(?:\.\.\/)?([^"]+)"[^>]*data-thumb="(?:\.\.\/)?([^"]+)"/g)];
        const images = photos.map(([, source, thumb]) => [source, thumb]);
        assert.equal(images.length, 12);
        assert.equal(new Set(images.flat()).size, 24);
        for (const [source] of images) assert.ok(!used.includes(source.split('resources/')[1]), source);
        if (original) assert.deepEqual(images, original);
        else original = images;
    }
});

test('navigation, page landmarks and the directory are usable in static HTML', () => {
    for (const [file, html] of documents) {
        const { name, isolated } = pageInfo(file, html);
        if (isolated) continue;
        assert.equal(html.match(/id="navbar"/g)?.length, 1, file);
        assert.equal(html.match(/id="home-nav-links"/g)?.length, 1, file);
        assert.equal(html.match(/id="site-footer"/g)?.length || 0, name === 'gene' ? 0 : 1, file);
        assert.equal(html.match(/class="fab-tools"/g)?.length || 0, name === 'gene' ? 0 : 1, file);
        const hasFooter = name !== 'gene';
        assert.equal(html.includes('class="footer-share" type="button" hidden'), hasFooter, file);
        assert.equal(html.includes('id="homeBackTop" inert'), hasFooter, file);
        assert.equal(html.includes('class="fab-btn fab-refresh"'), hasFooter && name !== 'index', file);
        const target = html.match(/class="home-skip" href="#([^"]+)"/)?.[1];
        assert.ok(target && html.includes('id="' + target + '" tabindex="-1"'), file);
        assert.doesNotMatch(html, /(?:navbar|footer)\.js|id="loadingScreen"/);
        const languages = html.split('class="home-languages"')[1].split('</div>')[0];
        assert.equal(languages.match(/hreflang=/g)?.length, 3, file);
        assert.equal(languages.match(/aria-current="page"/g)?.length, 1, file);
    }
});

test('site scripts parse before a browser runs any of them', () => {
    const { Script } = require('node:vm');
    for (const file of fs.readdirSync(path.join(root, 'static/js'))) {
        if (file.endsWith('.js')) new Script(read('static/js/' + file).toString(), { filename: file });
    }
});

test('every static and scripted icon is in the local subset', () => {
    const sheet = read('static/css/icons.css').toString();
    const check = (file, source) => {
        for (const icon of new Set(source.match(/\bfa-[a-z0-9-]+\b/g))) {
            assert.ok(sheet.includes('.' + icon + '::before'), file + ' → ' + icon);
        }
    };
    for (const [file, html] of documents) {
        if (file === viewer) continue;
        assert.ok(html.includes('static/css/icons.css'), file);
        check(file, html);
    }
    for (const name of fs.readdirSync(path.join(root, 'static/js')).filter(file => file.endsWith('.js'))) {
        check(name, read('static/js/' + name).toString());
    }
    for (const [, url] of sheet.matchAll(/url\("([^"]+)"\)/g)) {
        assert.ok(read('static/css/' + url).subarray(0, 4).equals(Buffer.from('wOF2')), url);
    }
});

test('sitemap covers the real public pages and omits 404', () => {
    const xml = read('sitemap.xml').toString();
    assert.equal(xml, sitemap(files));
    assert.ok(!xml.includes('404.html'));
    assert.ok(read('robots.txt').toString().includes(`Sitemap: ${domain}sitemap.xml`));
    const actual = fs.readdirSync(root, { recursive: true })
        .filter(file => !file.split(path.sep).some(part => /^[._]/.test(part) || part === 'node_modules'))
        .filter(file => file.endsWith('.html'))
        .map(file => file.split(path.sep).join('/'));
    assert.deepEqual(actual.sort(), [...files].sort());
});

test('language switching uses shared landmarks and chapter links in reading order', () => {
    const landmarks = html => Array.from(html.matchAll(/<[^>]*\sdata-reading-anchor(?:\s[^>]*)?>/g),
        ([tag]) => tag.match(/\sid="([^"]+)"/)?.[1]);
    for (const [file, html] of documents) {
        if (file === viewer || file === '404.html') continue;
        const ids = landmarks(html);
        const original = file.replace(/^(en|fr)\//, '');
        assert.ok(!ids.includes(undefined), file);
        assert.equal(new Set(ids).size, ids.length, file);
        assert.deepEqual(ids, landmarks(documents.get(original)), file);
        const navigation = html.match(/<nav class="[^"]*\bpe-toc\b[^"]*"[^>]*>[\s\S]*?<\/nav>/)?.[0];
        if (!navigation) continue;
        const chapters = Array.from(navigation.matchAll(/href="#([^"]+)"/g), match => match[1]);
        assert.ok(chapters.length && html.includes('src="/static/js/chapters.js"'), file);
        assert.deepEqual(chapters, ids, file);
        assert.ok(html.lastIndexOf('class="bottombar') > html.lastIndexOf('data-reading-anchor'), file);
    }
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
            assert.equal(markup.match(/class="project-briefing"/g)?.length, 14);
            assert.equal(markup.match(/data-thumb="/g)?.length, 12);
            assert.ok(markup.includes('id="particles-js"'));
        }
    }
});

test('images reserve space and responsive candidates match their width descriptors', () => {
    const used = new Set();
    for (const [file, html] of documents) {
        for (const [image] of html.matchAll(/<img\b[^>]*>/g)) {
            assert.match(image, / width="[1-9]\d*"/, file);
            assert.match(image, / height="[1-9]\d*"/, file);
            if (image.includes('sizes="auto,')) assert.match(image, /loading="lazy"/, file);
            for (const [, name, width] of image.matchAll(/\/static\/resources\/responsive\/([\w-]+\.webp) (\d+)w/g)) {
                if (used.has(name)) continue;
                used.add(name);
                const data = read('static/resources/responsive/' + name);
                const type = data.toString('ascii', 12, 16);
                assert.ok(['VP8X', 'VP8L', 'VP8 '].includes(type), name);
                const actual = type === 'VP8X' ? 1 + data.readUIntLE(24, 3)
                    : type === 'VP8L' ? 1 + (data.readUInt16LE(21) & 0x3fff) : data.readUInt16LE(26) & 0x3fff;
                assert.equal(actual, Number(width), name);
            }
        }
    }
    const css = read('static/css/portfolio.css').toString();
    for (const [, name] of css.matchAll(/resources\/responsive\/([\w-]+\.webp)/g)) used.add(name);
    const files = fs.readdirSync(path.join(root, 'static/resources/responsive')).filter(name => name.endsWith('.webp'));
    assert.deepEqual([...used].sort(), files.sort());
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
    const media = 'static/resources';
    const imageFiles = ['home', 'main_page', 'openharmony', 'responsive'].flatMap(folder =>
        fs.readdirSync(path.join(root, media, folder), { recursive: true }).map(file => folder + '/' + file));
    for (const file of imageFiles) {
        if (!file.endsWith('.webp')) continue;
        const buf = read(`${media}/${file}`);
        assert.equal(buf.toString('ascii', 8, 12), 'WEBP');
        for (let pos = 12; pos < buf.length;) {
            const chunk = buf.toString('ascii', pos, pos + 4);
            assert.ok(!['EXIF','XMP '].includes(chunk), `${file} ${chunk}`);
            const length = buf.readUInt32LE(pos + 4);
            pos += 8 + length + (length % 2);
        }
    }
});
