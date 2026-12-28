(async () => {
    const container = document.getElementById('mdContainer');
    if (!container || typeof marked === 'undefined') return;
    const lang = document.documentElement.lang.split('-')[0];
    try {
        const response = await fetch('/static/resources/openharmony/README.md', { cache: 'no-store' });
        if (!response.ok) throw new Error('README unavailable');
        container.innerHTML = marked.parse(await response.text(), { breaks: true });
        container.lang = 'zh-CN';
    } catch {
        container.textContent = {
            zh: '文档加载失败，请稍后重试。',
            en: 'README load failed. Please try again later.',
            fr: 'Impossible de charger le document. Veuillez réessayer plus tard.'
        }[lang];
        return;
    }

    // The source document is shared by all languages. Link only to headings present in this version.
    const sections = {
        '项目结构': ['structure', 'Structure', 'Structure'],
        '四大开发模块详解': ['modules', 'Modules', 'Modules'],
        '编译与使用指南': ['build', 'Build & usage', 'Compilation'],
        '技术栈': ['stack', 'Tech stack', 'Technologies'],
        '快速开始': ['quick-start', 'Quick start', 'Démarrage'],
        '开发规范': ['conventions', 'Conventions', 'Conventions']
    };
    const nav = document.createElement('nav');
    nav.className = 'pe-toc';
    nav.setAttribute('aria-label', {zh:'章节导航', en:'Chapter navigation', fr:'Navigation par chapitre'}[lang]);
    const track = document.createElement('div');
    track.className = 'pe-toc-inner';
    for (const heading of container.querySelectorAll('h2')) {
        const title = heading.textContent.replace(/^[^\p{Script=Han}]+/u, '').trim();
        const entry = sections[title];
        if (!entry) continue;
        const [id, en, fr] = entry;
        heading.id = id;
        heading.setAttribute('data-reading-anchor', '');
        const link = document.createElement('a');
        link.href = '#' + id;
        link.className = 'pe-toc-pill';
        const number = document.createElement('b');
        number.textContent = String(track.children.length + 1).padStart(2, '0');
        link.append(number, ' ' + ({ zh: title, en, fr })[lang]);
        track.append(link);
    }
    if (!track.children.length) return;
    nav.append(track);
    container.parentElement.before(nav);
    nav.dispatchEvent(new Event('handbook-ready', { bubbles: true }));

    // Markdown can arrive after the browser's initial fragment navigation.
    const target = document.getElementById(location.hash.slice(1));
    if (target && container.contains(target)) target.scrollIntoView({behavior: 'instant'});
})();
