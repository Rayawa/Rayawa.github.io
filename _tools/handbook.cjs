const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('../static/vendor/marked/marked.min.js');

// The repository owns one Chinese handbook. Translate its navigation, keeping
// the original document, code samples and deep links identical in each locale.
const chapters = {
    '项目结构': ['structure', 'Structure', 'Structure'],
    '四大开发模块详解': ['modules', 'Modules', 'Modules'],
    '编译与使用指南': ['build', 'Build &amp; usage', 'Compilation'],
    '技术栈': ['stack', 'Tech stack', 'Technologies'],
    '快速开始': ['quick-start', 'Quick start', 'Démarrage'],
    '开发规范': ['conventions', 'Conventions', 'Conventions']
};
const labels = {'zh-CN': '章节导航', en: 'Chapter navigation', fr: 'Navigation par chapitre'};

function handbook(tag) {
    const source = fs.readFileSync(path.join(__dirname, '../static/resources/openharmony/README.md'), 'utf8');
    const links = [];
    const body = parse(source, {breaks: true})
        .replace(/^<h1>(.+?)<\/h1>/, '<p class="md-title">$1</p>')
        .replace(/<h2>(.+?)<\/h2>/g, (_, heading) => {
            const title = heading.replace(/^[^\p{Script=Han}]+/u, '').trim();
            if (!chapters[title]) throw new Error(`Missing handbook chapter labels for ${title}`);
            const [id, en, fr] = chapters[title];
            const num = String(links.length + 1).padStart(2, '0');
            const label = {'zh-CN': title, en, fr}[tag];
            links.push(`<a class="pe-toc-pill" href="#${id}"><b>${num}</b> ${label}</a>`);
            return `<h2 id="${id}" data-reading-anchor tabindex="-1">${heading}</h2>`;
        });
    return `<nav class="pe-toc" aria-label="${labels[tag]}">
      <div class="pe-toc-inner">
        ${links.join('\n        ')}
      </div>
    </nav>
    <section class="pe-md-shell">
      <article id="mdContainer" class="markdown-body" lang="zh-CN">
${body.trim()}
      </article>
    </section>`;
}

module.exports = { handbook };
