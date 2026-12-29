// Render the portfolio's share layout with its own local photography and type.
// This optional maintenance tool is only needed when a card's title or artwork changes.
const { chromium } = require('playwright-core');
const fs = require('node:fs');
const path = require('node:path');
const { root, pages, pageInfo } = require('./metadata.cjs');

const panoramic = new Set(['index', '404', 'thanks', 'Biology', 'CarRent', 'CommChain', 'GaokaoQuery',
    'SPM', 'gene', 'idv', 'xxh']);
const inset = new Set(['WeakSignal','Hi3861','RockPaperScissors','YoloSecurityPlatform','PetSnap','room']);
const pairs = { SmartShed: 'openharmony/controller.webp', TextVideoGen: 'textvideogen/mid-scene.png' };

// Use the actual handbook outline and report counts instead of a generic cover.
function contentsFor(name, html) {
    if (name === 'Hi3861-readme') {
        const source = fs.readFileSync(path.join(root, 'static/resources/openharmony/README.md'), 'utf8');
        return [...source.matchAll(/^## [^\p{Script=Han}\n]*([^\n]+)/gmu)]
            .map(([, title], i) => [String(i + 1).padStart(2, '0'), title.trim()]);
    }
    if (name === 'SchoolPapers') {
        return [...html.matchAll(/<section\b[^>]*>[\s\S]*?<h2[^>]*>([^<]+)<\/h2>([\s\S]*?)<\/section>/g)]
            .map(([, title, section]) => [String((section.match(/<h3\b/g) || []).length).padStart(2, '0'), title.replaceAll('&amp;', '&')]);
    }
}

// Allow natural phrase breaks in long Chinese titles without altering the source text.
const breaks = {
    CarRent: ['基于链表的', '汽车租赁管理系统'],
    CommChain: ['基于C#的', '数字通信系统模拟器'],
    Hi3861: ['Hi3861', '嵌入式开发'],
    RockPaperScissors: ['石头剪刀布', '手势识别与', 'Python课程实践'],
    SchoolPapers: ['课程论文', '与实验报告'],
    TextVideoGen: ['TextVideoGen', '本地视频工作区'],
    WeakSignal: ['基于光杠杆放大的', '微弱电信号', '测量系统'],
    room: ['704SDI', '办公室三维地图']
};
const subtitleBreaks = {
    QiZhi01: ['OpenHarmony', '移植与胸片分析原型'],
    'Hi3861-readme': ['开发手册与 README']
};

const layout = `<!doctype html>
<html><head><meta charset="utf-8">
<link rel="stylesheet" href="/static/css/common.css">
<style>
body { position:relative; width:1200px; height:630px; display:flex; align-items:start; justify-content:center;
    padding:65px 72px; overflow:hidden; background:#090a0b; }
img { position:absolute; right:62px; top:95px; width:482px; height:440px; object-fit:cover; z-index:0; }
.inset img { object-fit:contain; background:#131c24; }
.inset.paper img { background:#fff; padding:20px; }
.inset.app img { background:none; padding:45px; }
.pair, .contents { position:absolute; right:62px; top:105px; width:482px; height:420px; }
.pair { display:flex; justify-content:space-around; align-items:center; }
.pair img { position:static; width:48%; height:100%; object-fit:contain; }
.SmartShed .pair { background:#f4f6f6; }
.SmartShed .pair img:first-child { width:60%; mix-blend-mode:multiply; }
.SmartShed .pair img:last-child { width:34%; }
.contents { display:grid; align-content:center; color:#e4edef; font:500 25px/1.3 var(--font-sans); }
.contents div { display:flex; align-items:baseline; gap:26px; padding:17px 0; border-bottom:1px solid #3a484c; }
.contents span { font:italic 36px/1 var(--display-serif); color:var(--home-accent); }
.Hi3861-readme .contents div { padding:12px 0; }
.Hi3861-readme .contents span { font:500 21px/1.4 var(--label-mono); }
.Hi3861-readme .contents { font-size:26px; }
.panorama img, .panorama:after { inset:0; width:100%; height:100%; }
.panorama:after { content:''; position:absolute; z-index:1;
    background:linear-gradient(90deg,rgba(3,7,9,.8),rgba(3,7,9,.06)),linear-gradient(0deg,rgba(3,7,9,.7),transparent 68%,rgba(3,7,9,.62)); }
header, main, footer { position:relative; z-index:2; }
header, footer { position:absolute; inset-inline:72px; display:flex; justify-content:space-between; align-items:center; }
header { top:50px; font-size:34px; line-height:1; font-weight:800; letter-spacing:-.055em; }
header small, p, footer { font:500 19px/1.4 var(--label-mono); letter-spacing:.08em; color:#d2e7ef; }
header span { color:#b6ddfa; }
footer { bottom:44px; color:#d9dee4; font-size:17px; letter-spacing:.04em; }
main { width:540px; }
.panorama main { width:900px; }
p { display:flex; align-items:center; gap:18px; margin-bottom:22px; text-transform:uppercase; }
p:before { content:''; height:1px; width:58px; background:currentColor; }
h1 { font-size:88px; font-weight:700; letter-spacing:-.049em; text-wrap:balance; overflow-wrap:normal; line-height:1.1; }
:lang(zh) h1 { font-family:var(--font-headline); line-height:1.24; letter-spacing:-.02em; font-weight:600; }
:lang(zh) h1 small { line-height:1.28; }
h1 span { display:block; white-space:nowrap; }
h1 small { display:block; margin-top:18px; font-size:.69em; line-height:1.15; color:#c9dfe5; letter-spacing:-.02em; }
.opening h1 { font:800 102px/.95 var(--font-sans); letter-spacing:-.055em; }
.opening em { display:block; font:italic 106px/1 var(--display-serif); color:#b6ddfa; letter-spacing:-.055em; }
</style></head>
<body><div id="art"></div><header><div>RayChen<span>.</span></div><small></small></header>
<main><p></p><h1></h1></main><footer>rayawa.top</footer></body></html>`;

async function render() {
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
    try {
        const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
        const local = 'http://portfolio.invalid/';
        await page.route('**/*', route => {
            const request = new URL(route.request().url());
            if (!request.href.startsWith(local)) return route.abort();
            if (request.pathname === '/') return route.fulfill({ contentType: 'text/html', body: layout });
            const file = path.resolve(root, '.' + decodeURIComponent(request.pathname));
            if (!file.startsWith(path.join(root, 'static') + path.sep)) return route.abort();
            return route.fulfill({ path: file });
        });
        await page.goto(local);
        const selected = process.argv.slice(2);
        const available = pages();
        for (const file of selected) if (!available.includes(file)) throw new Error(`Unknown page: ${file}`);
        const files = available.filter(file => selected.length === 0 || selected.includes(file));
        for (const file of files) {
            const html = fs.readFileSync(path.join(root, file), 'utf8');
            const info = pageInfo(file, html);
            const { name, lang, share } = info;
            let { heading, category } = info;
            // Use the short greeting and its caption from the full-screen cover.
            if (name === 'thanks') {
                const [, caption, greeting] = html.match(/<p class="thanks-kicker"[^>]*>([^]*?)<\/p>\s*<h1>([^<]+)<\/h1>/);
                category = caption.replace(/<[^>]+>/g, '').trim();
                heading = greeting;
            }
            const contents = contentsFor(name, html);
            if (contents && (!contents.length || (info.items && contents.reduce((n, [count]) => n + Number(count), 0) !== info.items.length))) {
                throw new Error(`Check the source for the chapter or paper list in ${file}`);
            }
            const phrases = lang.tag === 'zh-CN' && breaks[name];
            const sublines = lang.tag === 'zh-CN' && subtitleBreaks[name];
            if (phrases && phrases.join('') !== heading.replaceAll(' ', '')) throw new Error(`Review title breaks on ${file}`);
            if (sublines && !heading.endsWith(' · ' + sublines.join(' '))) throw new Error(`Review subtitle breaks on ${file}`);
            const classes = [
                name,
                panoramic.has(name) ? 'panorama' : '',
                inset.has(name) ? 'inset' : '',
                ['WeakSignal','Hi3861'].includes(name) ? 'paper' : '',
                name === 'PetSnap' ? 'app' : '',
                name === 'index' ? 'opening' : ''
            ];
            const size = await page.evaluate(async ({ classes, heading, phrases, sublines, tag, eyebrow, pictures, contents }) => {
                document.body.className = classes.join(' ');
                document.documentElement.lang = tag;
                document.querySelector('small').textContent = tag.toUpperCase();
                document.querySelector('p').textContent = eyebrow;
                const title = document.querySelector('h1');
                title.style.fontSize = '';
                const [name, subtitle] = heading.split(/ [·—] (.+)/);
                title.textContent = name;
                if (phrases) {
                    title.replaceChildren();
                    for (const phrase of phrases) title.appendChild(document.createElement('span')).textContent = phrase;
                } else if (sublines) {
                    const small = title.appendChild(document.createElement('small'));
                    for (const line of sublines) small.appendChild(document.createElement('span')).textContent = line;
                } else if (subtitle) {
                    title.appendChild(document.createElement('small')).textContent = subtitle;
                }
                if (classes.includes('opening')) title.innerHTML = 'Everything<br>is possible<em>by code.</em>';
                const art = document.getElementById('art');
                art.replaceChildren();
                art.className = contents ? 'contents' : pictures.length > 1 ? 'pair' : '';
                if (contents) {
                    for (const [number, text] of contents) {
                        const row = document.createElement('div');
                        row.appendChild(document.createElement('span')).textContent = number;
                        row.append(text);
                        art.append(row);
                    }
                } else {
                    for (const src of pictures) {
                        const photo = new Image();
                        photo.src = '/static/resources/' + src;
                        art.append(photo);
                    }
                    await Promise.all(Array.from(art.children, img => img.decode()));
                }
                // Force the corresponding font requests before fitting translated text.
                const main = document.querySelector('main');
                main.getBoundingClientRect();
                await document.fonts.ready;
                if (contents && (art.scrollWidth > art.clientWidth || art.scrollHeight > art.clientHeight)) return 0;
                let size = Number.parseInt(getComputedStyle(title).fontSize);
                while ((main.offsetHeight > 390 || title.scrollWidth > title.clientWidth) && size > 40) {
                    title.style.fontSize = `${--size}px`;
                }
                if (main.offsetHeight > 390 || title.scrollWidth > title.clientWidth) return 0;
                return size;
            }, { classes, heading, phrases, sublines, tag: lang.tag,
                eyebrow: category || (name === 'room' ? 'AstraPlusCar' : name === '404' ? '404' : info.title.replace(/^Ray Chen · /, '')),
                pictures: [info.cover.src, pairs[name]].filter(Boolean), contents });
            if (!size) throw new Error(`The title needs more space on ${file}`);
            const output = path.join(root, share);
            fs.mkdirSync(path.dirname(output), { recursive: true });
            await page.screenshot({ type: 'jpeg', quality: 90, path: output, animations: 'disabled' });
        }
        console.log(`Rendered ${files.length} share cards at 1200 × 630`);
    } finally {
        await browser.close();
    }
}

render().catch(error => { console.error(error); process.exitCode = 1; });
