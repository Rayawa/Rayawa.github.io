// Read the title, summary and keywords from each HTML file. Keep metadata in the initial response.
const fs = require('node:fs');
const path = require('node:path');
const { coverFor } = require('./artwork.cjs');

const root = path.resolve(__dirname, '..');
const origin = 'https://rayawa.top';
const languages = [
    { tag: 'zh-CN', locale: 'zh_CN', prefix: '', home: '首页', projects: '项目', life: '摄影与生活' },
    { tag: 'en', locale: 'en_US', prefix: 'en/', home: 'Home', projects: 'Projects', life: 'Gallery & Life' },
    { tag: 'fr', locale: 'fr_FR', prefix: 'fr/', home: 'Accueil', projects: 'Projets', life: 'Galerie et vie' }
];
const viewer = 'static/resources/astrapluscar/room.html';
const website = { '@type': 'WebSite', '@id': origin + '/#website', name: "Ray Chen's Website", url: origin + '/' };
const person = { '@type': 'Person', '@id': origin + '/#ray', name: 'Ray Chen', url: origin + '/' };
const collections = new Set(['books', 'piano', 'SchoolPapers', 'Biology']);
const reports = new Set(['AstraPlusCar', 'WeakSignal', 'QiZhi01', 'SmartShed', 'Hi3861-readme']);
const url = file => origin + '/' + file.replace(/(^|\/)index\.html$/, '$1');
const escape = s => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const decode = s => s.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'").replaceAll('&amp;', '&');

function pages() {
    const groups = ['index.html', 'thanks.html'];
    for (const folder of ['projects', 'life']) {
        for (const filename of fs.readdirSync(path.join(root, folder)).sort()) {
            if (filename.endsWith('.html')) groups.push(`${folder}/${filename}`);
        }
    }
    return [
        ...groups.flatMap(group => languages.map(language => language.prefix + group)),
        '404.html', viewer
    ];
}

function pageInfo(file, html) {
    const head = html.substring(0, html.indexOf('</head>'));
    const group = file.replace(/^(en|fr)\//, '');
    const name = path.basename(group, '.html');
    const lang = languages.find(l => file === l.prefix + group);
    const title = decode(head.match(/<title>([^<]+)<\/title>/)[1]);
    const description = decode(head.match(/<meta name="description" content="([^"]+)">/)[1]);
    const isolated = file === '404.html' || file === viewer;
    const share = `static/resources/social/${lang.tag.split('-')[0]}/${name}.jpg`;
    const heading = name === 'index' ? 'Ray Chen' : title.replace(' | Ray Chen', '');
    const cardTitle = name === 'index' ? 'Ray Chen | Everything is possible by code.' : title;
    const image = url(share);
    const pageURL = url(file);
    const category = group.startsWith('projects/') ? lang.projects : group.startsWith('life/') ? lang.life : '';
    const cover = coverFor(name, lang.tag);
    const label = `${name === 'index' ? cardTitle : heading} — ${cover.caption}`;
    return { file, group, lang, name, heading, title, description, pageURL, cardTitle, image, share, isolated, category, label, cover };
}

function structuredData(info) {
    const { lang, name, heading, description, pageURL, image } = info;
    const type = name === 'index' ? 'ProfilePage' : collections.has(name) ? 'CollectionPage' : 'WebPage';
    const document = {
        '@context': 'https://schema.org',
        '@type': type,
        '@id': pageURL + '#webpage',
        url: pageURL,
        name: info.title,
        description,
        inLanguage: lang.tag,
        isPartOf: website,
        author: person,
        primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630, caption: info.label }
    };
    if (type === 'ProfilePage') {
        document.mainEntity = {
            ...person, alternateName: ['Rayawa', 'Ray汐', '清霁Ray'],
            image: origin + '/ray.jpg',
            sameAs: ['https://github.com/Rayawa', 'https://space.bilibili.com/3546835039815692',
                'https://www.xiaohongshu.com/user/profile/67468e02000000001d02f990']
        };
    } else if (name !== '404') {
        const trail = [[lang.home, url(lang.prefix)]];
        if (name === 'Hi3861-readme') trail.push(['Hi3861', url(lang.prefix + 'projects/Hi3861.html')]);
        if (info.file === viewer) trail.push(['AstraPlusCar', url('projects/AstraPlusCar.html')]);
        trail.push([heading, pageURL]);
        document.breadcrumb = {
            '@type': 'BreadcrumbList',
            itemListElement: trail.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item }))
        };
        if (reports.has(name)) {
            document.mainEntity = {
                '@type': 'TechArticle', headline: heading, image, author: person, inLanguage: lang.tag,
                mainEntityOfPage: pageURL
            };
        }
    }
    return JSON.stringify(document).replaceAll('<', '\\u003c');
}

function metadata(info) {
    const { name, lang, isolated, group, pageURL, cardTitle, description, image, label } = info;
    const lines = [];
    const meta = (key, value) => lines.push(`<meta ${key.startsWith('og:') || key.startsWith('article:') ? 'property' : 'name'}="${key}" content="${escape(value)}">`);
    const link = (rel, href, extra = '') => lines.push(`<link rel="${rel}"${extra} href="${escape(href)}">`);
    const robots = name === '404' ? 'noindex, follow' : 'index, follow, max-image-preview:large';
    const icon = name === 'idv' || name === 'gene' ? name : 'ray';
    meta('author', 'Ray Chen');
    meta('robots', robots);
    meta('googlebot', robots);
    meta('application-name', website.name);
    meta('theme-color', '#090a0b');
    meta('color-scheme', 'dark');
    if (info.file !== viewer) {
        lines.push('<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>');
    }
    lines.push('');
    link('canonical', pageURL);
    if (name === 'index') link('describedby', '/llms.txt');
    if (!isolated) {
        for (const alternate of languages) {
            link('alternate', url(alternate.prefix + group), ` hreflang="${alternate.tag}"`);
        }
        link('alternate', url(group), ' hreflang="x-default"');
    }
    link('icon', `/static/resources/icons/${icon}.png`, ' type="image/png" sizes="96x96"');
    link('apple-touch-icon', '/static/resources/icons/apple-touch-icon.png', ' sizes="180x180"');
    lines.push('');
    meta('og:type', reports.has(name) ? 'article' : 'website');
    meta('og:site_name', website.name);
    meta('og:locale', lang.locale);
    if (!isolated) {
        for (const other of languages) {
            if (lang !== other) meta('og:locale:alternate', other.locale);
        }
    }
    meta('og:url', pageURL);
    meta('og:title', cardTitle);
    meta('og:description', description);
    meta('og:image', image);
    meta('og:image:secure_url', image);
    meta('og:image:type', 'image/jpeg');
    meta('og:image:width', '1200');
    meta('og:image:height', '630');
    meta('og:image:alt', label);
    if (reports.has(name)) {
        meta('article:author', person.url);
        meta('article:section', lang.projects);
    }
    lines.push('');
    meta('twitter:card', 'summary_large_image');
    meta('twitter:site', '@Rayawa');
    meta('twitter:creator', '@Rayawa');
    meta('twitter:url', pageURL);
    meta('twitter:title', cardTitle);
    meta('twitter:description', description);
    meta('twitter:image', image);
    meta('twitter:image:alt', label);
    lines.push('', '<script type="application/ld+json">', structuredData(info), '</script>');
    return lines.map(line => line && '  ' + line).join('\n');
}

function update(file, html) {
    const headEnd = html.indexOf('</head>');
    const head = html.substring(0, headEnd);
    const old = /  <!-- site-meta -->[\s\S]*?  <!-- \/site-meta -->/;
    const generated = `  <!-- site-meta -->\n${metadata(pageInfo(file, html))}\n  <!-- /site-meta -->`;
    if (!old.test(head)) throw new Error(`Missing metadata markers in ${file}`);
    return head.replace(old, () => generated) + html.slice(headEnd);
}

function sitemap(files) {
    const items = files.filter(file => file !== '404.html').map(file => `  <url><loc>${escape(url(file))}</loc></url>`);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</urlset>\n`;
}

if (require.main === module) {
    const files = pages();
    for (const file of files) {
        const target = path.join(root, file);
        const html = fs.readFileSync(target, 'utf8');
        const next = update(file, html);
        if (html !== next) fs.writeFileSync(target, next);
    }
    fs.writeFileSync(path.join(root, 'sitemap.xml'), sitemap(files));
    console.log(`Updated ${files.length} documents and sitemap.xml`);
}

module.exports = { root, pages, pageInfo, update, sitemap, viewer };
