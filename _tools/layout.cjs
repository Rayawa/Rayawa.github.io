const fs = require('node:fs');
const path = require('node:path');
const { handbook } = require('./handbook.cjs');
const { quiz } = require('./quiz.cjs');
const { planner } = require('./planner.cjs');

// Render navigation at maintenance time. All languages and links are available
// in the initial response, even with scripting or storage disabled.
const strings = {
    'zh-CN': {
        skip: '跳到主要内容', navigation: '主导航', menu: '菜单', languages: '切换语言',
        about: '关于我', contact: '联系我', life: '生活', top: '返回顶部', refresh: '刷新页面',
        share: '分享本页', copy: '复制链接', copied: '链接已复制', manual: '请选择并复制下方链接',
        projects: ['华为应用市场看板', 'AstraPlus智能小车', '光杠杆微弱电信号测量', '绮秀 ElvaCos', 'QiZhi01'],
        interests: ['摄影与生活', '钢琴', '书单'], copyright: 'All Rights Reserved.'
    },
    en: {
        skip: 'Skip to content', navigation: 'Main navigation', menu: 'Menu', languages: 'Language',
        about: 'About Me', contact: 'Contact Me', life: 'Life', top: 'Back to top', refresh: 'Refresh page',
        share: 'Share this page', copy: 'Copy link', copied: 'Link copied', manual: 'Select and copy this link',
        projects: ['Dashboard · App Market', 'AstraPlus Smart Vehicle', 'Weak Signal Measurement', 'ElvaCos · Cosplay Planner', 'QiZhi01'],
        interests: ['Photography', 'Piano', 'Books'], copyright: 'All Rights Reserved.'
    },
    fr: {
        skip: 'Aller au contenu', navigation: 'Navigation principale', menu: 'Menu', languages: 'Langue',
        about: 'À propos de moi', contact: 'Me contacter', life: 'Vie', top: 'Retour en haut', refresh: 'Actualiser la page',
        share: 'Partager la page', copy: 'Copier le lien', copied: 'Lien copié', manual: 'Sélectionnez et copiez ce lien',
        projects: ['Dashboard · Marché des applications', 'AstraPlus Voiture intelligente', 'Mesure de signaux faibles', 'ElvaCos · Organisation cosplay', 'QiZhi01'],
        interests: ['Photographie', 'Piano', 'Livres'], copyright: 'Tous droits réservés.'
    }
};
const featured = ['Dashboard', 'AstraPlusCar', 'WeakSignal', 'ElvaCos', 'QiZhi01'];
const social = [
    ['GitHub', 'fab fa-github', 'https://github.com/Rayawa'],
    ['Bilibili (Rayawa)', 'fab fa-bilibili', 'https://space.bilibili.com/3546835039815692'],
    ['Bilibili (Ray汐)', 'fab fa-bilibili', 'https://space.bilibili.com/524181098'],
    ['Xiaohongshu', 'fas fa-camera', 'https://www.xiaohongshu.com/user/profile/67468e02000000001d02f990']
];
const escape = text => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');

function translations({group, lang}, languages) {
    const choices = { 'zh-CN': ['中文', '中文'], en: ['EN', 'EN · English'], fr: ['FR', 'FR · Français'] };
    return languages.map(({prefix, tag}) => {
        const [name, label] = choices[tag];
        const current = tag === lang.tag ? ' aria-current="page"' : '';
        return `<a href="/${prefix}${group}" lang="${tag}" hreflang="${tag}" aria-label="${label}"${current}>${name}</a>`;
    }).join('\n          ');
}

function readingTools(name, t) {
    if (name === 'gene') return '';
    const refresh = name === 'index' ? '' : `
              <button type="button" class="fab-btn fab-refresh"><i class="fas fa-rotate-right" aria-hidden="true"></i><span class="fab-tooltip">${t.refresh}</span></button>`;
    return `
          <li class="mobile-tools" hidden>
            <div class="fab-tools">${refresh}
              <button type="button" class="fab-btn fab-top is-hidden" id="homeBackTop" inert>
                <i class="fas fa-arrow-up" aria-hidden="true"></i><span class="fab-tooltip">${t.top}</span>
                <svg class="fab-progress" viewBox="0 0 36 36" aria-hidden="true"><circle class="fab-progress-bar" cx="18" cy="18" r="16" pathLength="100"/></svg>
              </button>
            </div>
          </li>`;
}

function navigation({group, lang, name}, main, links) {
    const t = strings[lang.tag];
    const home = name === 'index' ? '' : `/${lang.prefix}index.html`;
    // Open chapters on their photographs. Detail pages link back to the content directly.
    const items = [
        [home ? '' : '#home', lang.home],
        [home ? '#about' : '#pillars', t.about],
        [home ? '#projects' : '#bridge-projects', lang.projects],
        [home ? '#gallery' : '#bridge-gallery', lang.life],
        ['#contact', t.contact]
    ];
    const current = group.startsWith('projects/') ? '#projects' : group.startsWith('life/') ? '#gallery' : null;
    const list = items.map(([hash, title]) => {
        const active = current === hash ? ' class="is-active" aria-current="location"' : '';
        const contact = hash === '#contact' ? ' class="home-nav-contact"' : '';
        return `<li><a href="${home}${hash}"${active}${contact}>${escape(title)}</a></li>`;
    }).join('\n          ');
    return `<div id="site-navbar" tabindex="-1">
    <a class="home-skip" href="#${main}">${t.skip}</a>
    <nav class="navbar is-visible home-nav" id="navbar" aria-label="${t.navigation}">
      <div class="home-nav-inner">
        <a class="home-wordmark" href="${home || '#home'}">Ray Chen<span aria-hidden="true">.</span></a>
        <button class="home-menu-button" id="home-menu-button" type="button" aria-label="${t.menu}" aria-expanded="false" aria-controls="home-nav-links">
          <span class="home-menu-icon" aria-hidden="true"></span>
        </button>
        <ul class="home-nav-links" id="home-nav-links">
          ${list}${readingTools(name, t)}
        </ul>
        <div class="home-languages" role="group" aria-label="${t.languages}">
          ${links}
        </div>
      </div>
    </nav>
    <div class="home-menu-scrim" id="home-menu-overlay" aria-hidden="true"></div>
  </div>`;
}

function footer({name, lang}, links) {
    const t = strings[lang.tag];
    const base = '/' + lang.prefix;
    const home = name === 'index' ? '' : base + 'index.html';
    function column(title, urls, labels) {
        const list = urls.map((url, i) => `<li><a href="${url}">${escape(labels[i])}</a></li>`);
        return `<div>
          <h2 class="footer-heading">${title}</h2>
          <ul class="footer-links">
            ${list.join('\n            ')}
          </ul>
        </div>`;
    }
    const networks = social.map(([label, icon, url]) =>
        `<a href="${url}" target="_blank" rel="noopener" class="footer-social-link" aria-label="${label}" title="${label}"><i class="${icon}" aria-hidden="true"></i></a>`);
    return `<footer class="footer" id="site-footer">
    <div class="container">
      <div class="footer-content">
        <div>
          <a href="${home || '#home'}" class="footer-logo">Ray Chen</a>
          <p class="footer-description">Ray汐 · 清霁Ray · Rayawa</p>
          <div class="footer-social">
            ${networks.join('\n            ')}
          </div>
        </div>
        ${column(lang.projects, featured.map(id => base + 'projects/' + id + '.html'), t.projects)}
        ${column(t.life, [home + '#gallery', base + 'life/piano.html', base + 'life/books.html'], t.interests)}
      </div>
      <div class="footer-actions">
        <a href="${base}thanks.html">${lang.credits}</a>
        <div class="home-footer-langs" role="group" aria-label="${t.languages}">
          ${links}
        </div>
        <button class="footer-share" type="button" hidden data-share="${t.share}" data-copy="${t.copy}" data-copied="${t.copied}" data-manual="${t.manual}">
          <i class="fas fa-link" aria-hidden="true"></i> <span>${t.copy}</span>
        </button>
        <a href="#site-navbar" class="footer-top">${t.top} <span aria-hidden="true">↑</span></a>
      </div>
      <div class="share-result" role="status"></div>
      <div class="copyright">
        <p>© 2026 Ray Chen. ${t.copyright}</p>
        <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener" class="icp-link">京ICP备2025153453号</a>
      </div>
    </div>
  </footer>`;
}

function layout(html, info, languages) {
    if (info.isolated) return html;
    const links = translations(info, languages);
    function render(slot, markup) {
        const start = `<!-- ${slot} -->`;
        const end = `<!-- /${slot} -->`;
        const index = html.indexOf(start);
        const stop = html.indexOf(end, index);
        if (index < 0 || stop < 0) throw new Error(`Missing ${slot} on ${info.file}`);
        html = html.slice(0, index + start.length) + '\n  ' + markup + '\n  ' + html.slice(stop);
    }
    if (info.name === 'index') {
        const opening = fs.readFileSync(path.join(__dirname, 'opening.js'), 'utf8').trim();
        const lines = opening.split(/\r?\n/).map(line => line && '    ' + line);
        render('site-opening', `<script>\n${lines.join('\n')}\n  </script>`);
    }
    if (info.name === 'Hi3861-readme') render('site-handbook', handbook(info.lang.tag));
    if (info.name === 'xxh') render('compatibility-quiz', quiz(info.lang.tag));
    const main = html.match(/<main\b[^>]*\bid="([^"]+)"/)?.[1];
    if (!main) throw new Error(`Missing main id on ${info.file}`);
    render('site-navigation', navigation(info, main, links));
    if (info.name === 'idv') render('rank-planner', planner(info.lang.tag));
    // The full-screen interactive lesson has its own fixed action bar.
    if (info.name !== 'gene') render('site-directory', footer(info, links));
    return html;
}

module.exports = { layout };
