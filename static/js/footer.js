(function() {
    var container = document.getElementById('site-footer');
    if (!container) return;

    var isHomepage = document.body.classList.contains('is-homepage');
    var path = window.location.pathname;
    var htmlLang = document.documentElement.lang || 'zh-CN';
    var langDir = htmlLang.startsWith('en') ? 'en' : htmlLang.startsWith('fr') ? 'fr' : '';
    var lang = langDir || 'zh';
    var parts = path.replace(/\/$/, '').split('/').filter(function(p) { return p.length > 0; });
    var prefix = '';
    var lastPart = parts[parts.length - 1] || '';
    var hasExtension = lastPart.indexOf('.') !== -1;
    var depth = hasExtension ? parts.length - 1 : parts.length;
    for (var i = 0; i < depth; i++) prefix += '../';

    var langPrefix = langDir ? langDir + '/' : '';

    var FOOTER_TEXT = {
        zh: {
            description: 'Ray汐 · 清霁Ray · Rayawa',
            thanksLink: '致谢',
            projects: '项目',
            life: '生活',
            copy: '&copy; 2026 Ray Chen. All Rights Reserved.',
            projectHmdb: '华为应用市场看板',
            projectAstra: 'AstraPlus智能小车',
            projectSignal: '光杠杆微弱电信号测量',
            projectElvaCos: '绮秀 ElvaCos',
            projectQiZhi: 'QiZhi01',
            lifeGallery: '摄影与生活',
            lifePiano: '钢琴',
            lifeDrawing: '绘画',
            lifeBooks: '书单'
        },
        en: {
            description: 'Ray汐 · 清霁Ray · Rayawa',
            thanksLink: 'Thanks',
            projects: 'Projects',
            life: 'Life',
            copy: '&copy; 2026 Ray Chen. All Rights Reserved.',
            projectHmdb: 'Dashboard · App Market',
            projectAstra: 'AstraPlus Smart Vehicle',
            projectSignal: 'Weak Signal Measurement',
            projectElvaCos: 'ElvaCos · Cosplay Planner',
            projectQiZhi: 'QiZhi01',
            lifeGallery: 'Photography',
            lifePiano: 'Piano',
            lifeDrawing: 'Drawing',
            lifeBooks: 'Books'
        },
        fr: {
            description: 'Ray汐 · 清霁Ray · Rayawa',
            thanksLink: 'Remerciements',
            projects: 'Projets',
            life: 'Vie',
            copy: '&copy; 2026 Ray Chen. Tous droits réservés.',
            projectHmdb: 'Dashboard · Marché des applications',
            projectAstra: 'AstraPlus Voiture intelligente',
            projectSignal: 'Mesure de signaux faibles',
            projectElvaCos: 'ElvaCos · Organisation cosplay',
            projectQiZhi: 'QiZhi01',
            lifeGallery: 'Photographie',
            lifePiano: 'Piano',
            lifeDrawing: 'Dessin',
            lifeBooks: 'Livres'
        }
    };

    var t = FOOTER_TEXT[lang] || FOOTER_TEXT.zh;

    var projectLinks = [
        { href: prefix + langPrefix + 'projects/Dashboard.html', text: t.projectHmdb },
        { href: prefix + langPrefix + 'projects/AstraPlusCar.html', text: t.projectAstra },
        { href: prefix + langPrefix + 'projects/WeakSignal.html', text: t.projectSignal },
        { href: prefix + langPrefix + 'projects/ElvaCos.html', text: t.projectElvaCos },
        { href: prefix + langPrefix + 'projects/QiZhi01.html', text: t.projectQiZhi }
    ];

    var lifeLinks = [
        { href: prefix + langPrefix + 'index.html#gallery', text: t.lifeGallery },
        { href: prefix + langPrefix + 'life/piano.html', text: t.lifePiano },
        { href: prefix + langPrefix + 'life/books.html', text: t.lifeBooks }
    ];

    function buildLinkList(links) {
        return '<ul class="footer-links">' + links.map(function(l) {
            return '<li><a href="' + l.href + '">' + l.text + '</a></li>';
        }).join('') + '</ul>';
    }

    if (isHomepage) {
        container.innerHTML = '<div class="home-shell site-directory">' +
            '<div><h3>' + t.projects + '</h3>' + buildLinkList(projectLinks) + '</div>' +
            '<div><h3>' + t.life + '</h3>' + buildLinkList(lifeLinks) + '</div>' +
        '</div>';
        return;
    }

    var footerClass = 'footer';

    var html = '<footer class="' + footerClass + '">' +
        '<div class="container">' +
            '<div class="footer-content">' +
                '<div>' +
                    '<a href="' + prefix + langPrefix + 'index.html" class="footer-logo">Ray Chen</a>' +
                    '<p class="footer-description">' + t.description + '</p>' +
                    '<div class="footer-social">' +
                        '<a href="https://github.com/Rayawa" target="_blank" rel="noopener" class="footer-social-link" aria-label="GitHub"><i class="fab fa-github"></i></a>' +
                        '<a href="https://space.bilibili.com/3546835039815692" target="_blank" rel="noopener" class="footer-social-link" title="Bilibili (Rayawa)"><i class="fab fa-bilibili"></i></a>' +
                        '<a href="https://space.bilibili.com/524181098" target="_blank" rel="noopener" class="footer-social-link" title="Bilibili (Ray汐)"><i class="fab fa-bilibili"></i></a>' +
                        '<a href="https://www.xiaohongshu.com/user/profile/67468e02000000001d02f990" target="_blank" rel="noopener" class="footer-social-link" aria-label="Xiaohongshu"><i class="fas fa-camera"></i></a>' +
                    '</div>' +
                    '<div class="footer-thanks-gap">' +
                        '<a href="' + prefix + langPrefix + 'thanks.html" class="footer-heading footer-heading-link">' + t.thanksLink + '</a>' +
                    '</div>' +
                '</div>' +
                '<div>' +
                    '<h3 class="footer-heading">' + t.projects + '</h3>' +
                    buildLinkList(projectLinks) +
                '</div>' +
                '<div>' +
                    '<h3 class="footer-heading">' + t.life + '</h3>' +
                    buildLinkList(lifeLinks) +
                '</div>' +
            '</div>' +
            '<div class="copyright">' +
                '<p>' + t.copy + '</p>' +
                '<a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener" class="icp-link">京ICP备2025153453号</a>' +
            '</div>' +
        '</div>' +
    '</footer>';

    container.innerHTML = html;
})();

