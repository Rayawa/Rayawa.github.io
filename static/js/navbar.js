(() => {
    'use strict';

    const container = document.getElementById('site-navbar');
    if (!container) return;

    const lang = document.documentElement.lang.split('-')[0];
    const labels = {
        zh: ['首页', '关于我', '项目', '摄影与生活', '联系我', '主导航', '菜单', '切换语言', '跳到主要内容'],
        en: ['Home', 'About Me', 'Projects', 'Gallery & Life', 'Contact Me', 'Main navigation', 'Menu', 'Language', 'Skip to content'],
        fr: ['Accueil', 'À propos de moi', 'Projets', 'Galerie et vie', 'Me contacter', 'Navigation principale', 'Menu', 'Langue', 'Aller au contenu']
    }[lang];
    const home = (lang === 'zh' ? '/' : `/${lang}/`) + 'index.html';
    const page = location.pathname.replace(/^\/(en|fr)\//, '/');
    const anchors = ['', '#about', '#projects', '#gallery', '#contact'];
    const isLife = page.startsWith('/life/');
    const isProject = page.startsWith('/projects/');

    container.innerHTML = `
        <a class="home-skip" href="#main-content">${labels[8]}</a>
        <nav class="navbar is-visible home-nav" id="navbar" aria-label="${labels[5]}">
            <div class="home-nav-inner">
                <a href="${home}" class="home-wordmark">Ray Chen<span aria-hidden="true">.</span></a>
                <button class="home-menu-button" type="button" aria-label="${labels[6]}"
                    aria-expanded="false" aria-controls="home-nav-links">
                    <span class="home-menu-icon" aria-hidden="true"></span>
                </button>
                <ul class="home-nav-links" id="home-nav-links">
                    ${anchors.map((hash, i) => {
                        const active = (isLife && i === 3) || (isProject && i === 2);
                        const className = i === 4 ? 'home-nav-contact' : active ? 'is-active' : '';
                        return `<li><a href="${home}${hash}" class="${className}"${active ? ' aria-current="location"' : ''}>${labels[i]}</a></li>`;
                    }).join('')}
                </ul>
                <div class="home-languages" role="group" aria-label="${labels[7]}">
                    <a hreflang="zh-CN" lang="zh-CN" aria-label="中文">中文</a>
                    <a hreflang="en" lang="en" aria-label="EN · English">EN</a>
                    <a hreflang="fr" lang="fr" aria-label="FR · Français">FR</a>
                </div>
            </div>
        </nav>
        <div class="home-menu-scrim" aria-hidden="true"></div>`;

    container.querySelectorAll('[hreflang]').forEach(link => {
        const locale = link.hreflang.split('-')[0];
        const alternate = document.querySelector(`link[rel="alternate"][hreflang="${link.hreflang}"]`);
        const url = new URL(location.href);
        url.pathname = alternate ? new URL(alternate.href).pathname : (locale === 'zh' ? '' : `/${locale}`) + page;
        url.search = '';
        url.hash = '';
        link.href = url.href;
        if (lang === locale) link.setAttribute('aria-current', 'page');
    });

    // Preserve pre-existing application IDs used by interactive pages.
    document.addEventListener('DOMContentLoaded', () => {
        const main = document.querySelector('main');
        if (!main) return;
        if (!main.id) main.id = 'main-content';
        if (!main.hasAttribute('tabindex')) main.tabIndex = -1;
        container.querySelector('.home-skip').hash = main.id;
    }, { once: true });
})();
