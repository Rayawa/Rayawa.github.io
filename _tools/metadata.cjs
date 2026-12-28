// Read the title, summary and keywords from each HTML file. Keep metadata in the initial response.
const fs = require('node:fs');
const path = require('node:path');
const { layout } = require('./layout.cjs');
const { coverFor } = require('./artwork.cjs');

const root = path.resolve(__dirname, '..');
const origin = 'https://rayawa.top';
const languages = [
    { tag: 'zh-CN', locale: 'zh_CN', prefix: '', home: '首页', projects: '项目', life: '摄影与生活', site: 'Ray Chen 的个人网站', credits: '致谢', tools: '互动工具', reports: '项目记录' },
    { tag: 'en', locale: 'en_US', prefix: 'en/', home: 'Home', projects: 'Projects', life: 'Gallery & Life', site: 'Ray Chen’s Portfolio', credits: 'Credits', tools: 'Interactive', reports: 'Project notes' },
    { tag: 'fr', locale: 'fr_FR', prefix: 'fr/', home: 'Accueil', projects: 'Projets', life: 'Galerie et vie', site: 'Portfolio de Ray Chen', credits: 'Crédits', tools: 'Outils interactifs', reports: 'Études de cas' }
];
const viewer = 'static/resources/astrapluscar/room.html';
const website = { '@type': 'WebSite', '@id': origin + '/#website', name: "Ray Chen's Website", url: origin + '/' };
const person = { '@type': 'Person', '@id': origin + '/#ray', name: 'Ray Chen', url: origin + '/' };
const collections = new Set(['books', 'piano', 'SchoolPapers', 'Biology']);
const reports = new Set(['AstraPlusCar', 'WeakSignal', 'QiZhi01', 'SmartShed', 'Hi3861-readme', 'Hi3861', 'RockPaperScissors']);
const tools = new Set(['gene', 'idv', 'xxh']);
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

// Collection names come directly from each translated page, in visible order.
// Keep the parser deliberately scoped to the three simple, static lists.
function collectionItems(name, html) {
    const pattern = {
        books: /<div class="book-item">([^]*?)<\/div>/g,
        piano: /<div class="piano-title">([^]*?)<\/div>/g,
        SchoolPapers: /<h3(?: class="project-title")?>([^]*?)<\/h3>/g
    }[name];
    if (!pattern) return;
    const items = Array.from(html.matchAll(pattern), ([, text]) =>
        decode(text.replace(/<br\s*\/?>/gi, ' / ').replace(/<[^>]+>/g, '').trim()));
    if (!items.length || items.includes('')) throw new Error(`Check collection markup for ${name}`);
    return items;
}

// Read authored cards only. The live preview repeats the selected project.
// Static coursework has a name without a detail URL and stays that way here.
function projectList(html, pageURL, lang) {
    const cards = html.matchAll(/<article class="home-(?:project-card|archive-item)\b[^"]*"[^>]*>([^]*?)<\/article>/g);
    const entries = Array.from(cards, ([, body], index) => {
        const title = body.match(/<h4>([^]*?)<\/h4>/)?.[1];
        if (!title) throw new Error('Missing project title on ' + pageURL);
        const href = title.match(/<a href="([^"]+)"/)?.[1];
        const name = decode(title.replace(/<span aria-hidden="true">[^]*?<\/span>/g, '').replace(/<[^>]+>/g, '').trim().replace(/\s+/g, ' '));
        const entry = { '@type': 'ListItem', position: index + 1, name };
        if (href) entry.url = new URL(decode(href), pageURL).href;
        return entry;
    });
    if (!entries.length) throw new Error('Missing projects on ' + pageURL);
    return { '@type': 'ItemList', name: lang.projects, numberOfItems: entries.length, itemListElement: entries };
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
    const cardTitle = title;
    const image = url(share);
    const pageURL = url(file);
    let category = group.startsWith('projects/') ? lang.projects : group.startsWith('life/') ? lang.life : '';
    if (reports.has(name)) category = lang.reports;
    if (tools.has(name)) category = lang.tools;
    if (name === 'thanks') category = lang.credits;
    const cover = coverFor(name, lang.tag);
    const label = `${name === 'index' ? 'Ray Chen · Everything is possible by code.' : heading} — ${cover.caption}`;
    const projects = name === 'index' ? projectList(html, pageURL, lang) : undefined;
    return { projects, file, group, lang, name, heading, title, description, pageURL, cardTitle, image, share, isolated, category, label, cover, items: collectionItems(name, html) };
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
        primaryImageOfPage: { '@type': 'ImageObject', url: image, width: 1200, height: 630, encodingFormat: 'image/jpeg', caption: info.label }
    };
    if (type === 'ProfilePage') {
        document.mentions = info.projects;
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
        if (info.items) {
            document.mainEntity = {
                '@type': 'ItemList', name: heading, numberOfItems: info.items.length,
                itemListElement: info.items.map((name, i) => ({ '@type': 'ListItem', position: i + 1, name }))
            };
        } else if (reports.has(name)) {
            document.mainEntity = {
                '@type': 'TechArticle', headline: heading, image, description, author: person,
                inLanguage: name === 'Hi3861-readme' ? 'zh-CN' : lang.tag,
                mainEntityOfPage: pageURL
            };
        } else if (info.file === viewer) {
            document.about = { '@type': 'CreativeWork', name: 'AstraPlusCar', url: url('projects/AstraPlusCar.html') };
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
    meta('application-name', lang.site);
    meta('theme-color', '#090a0b');
    meta('color-scheme', 'dark');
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
    meta('og:site_name', lang.site);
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
        meta('article:author', url(lang.prefix));
        meta('article:section', lang.reports);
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
    link('image_src', image);
    meta('thumbnail', image);
    if (info.file !== viewer) {
        // A cold external stylesheet can arrive after the destination's first
        // reveal. Declare the opt-in before the route listener and the body.
        lines.push('<style>@media (prefers-reduced-motion: no-preference) { @view-transition { navigation: auto; } }</style>');
        lines.push('<script src="/static/js/route.js" async blocking="render"></script>');
    }
    lines.push('', '<script type="application/ld+json">', structuredData(info), '</script>');
    return lines.map(line => line && '  ' + line).join('\n');
}

function update(file, html) {
    const headEnd = html.indexOf('</head>');
    const head = html.substring(0, headEnd);
    const old = /  <!-- site-meta -->[\s\S]*?  <!-- \/site-meta -->/;
    const info = pageInfo(file, html);
    const generated = `  <!-- site-meta -->\n${metadata(info)}\n  <!-- /site-meta -->`;
    if (!old.test(head)) throw new Error(`Missing metadata markers in ${file}`);
    return layout(head.replace(old, () => generated) + html.slice(headEnd), info, languages);
}

function sitemap(files) {
    const items = files.filter(file => file !== '404.html').map(file => `  <url><loc>${escape(url(file))}</loc></url>`);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join('\n')}\n</urlset>\n`;
}

if (require.main === module) {
    const files = pages();
    const check = process.argv.includes('--check');
    const changes = [];
    function sync(file, render) {
        const target = path.join(root, file);
        const source = fs.readFileSync(target, 'utf8');
        const next = render(source);
        if (source === next) return;
        changes.push(file);
        if (!check) fs.writeFileSync(target, next);
    }
    for (const file of files) sync(file, html => update(file, html));
    sync('sitemap.xml', () => sitemap(files));
    if (check && changes.length) {
        console.error('Run node _tools/metadata.cjs to update:', changes.join(', '));
        process.exitCode = 1;
    } else {
        console.log('Checked', files.length, 'documents and sitemap.xml, updated', changes.length, 'files.');
    }
}

module.exports = { root, pages, pageInfo, update, sitemap, viewer };
