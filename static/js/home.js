(() => {
    'use strict';

    const language = document.documentElement.lang.split('-')[0];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const byId = id => document.getElementById(id);
    // Restore the same number of rows before the browser restores its scroll offset on Back.
    const saved = history.state?.portfolio;
    const view = { ...saved };
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || link.origin !== location.origin || link.pathname === location.pathname ||
            link.target || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        view.open = Array.from(document.querySelectorAll('details'), (item, i) => item.open ? i : -1).filter(i => i >= 0);
        view.drawers = Array.from(document.querySelectorAll('.home-drawer-toggle[aria-expanded="true"]'), el => el.id);
        view.project = link.closest('#projects article') ? link.pathname : null;
        view.cover = link.matches('.home-project-media');
        view.linkTop = link.getBoundingClientRect().top;
        try { history.replaceState({ ...history.state, portfolio: view }, ''); } catch (_) { /* Storage disabled. */ }
    });
    if (saved?.project && performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
        addEventListener('pageshow', event => {
            if (event.persisted) return;
            const link = Array.from(document.querySelectorAll('#projects article a')).find(a =>
                a.pathname === saved.project && a.matches(saved.cover ? '.home-project-media' : 'h4 a'));
            if (!link) return;
            requestAnimationFrame(() => {
                const delta = link.getBoundingClientRect().top - saved.linkTop;
                if (Math.abs(delta) > 2) scrollBy({top: delta, behavior: 'instant'});
            });
        }, { once: true });
    }

    function initSectionLinks(selector, chapter = false) {
        const links = Array.from(document.querySelectorAll(selector));
        const sections = links.map(link => byId(link.hash.slice(1)));
        // Each photograph is the opening of the chapter that follows it.
        const starts = sections.map(section => chapter
            ? byId(`bridge-${section.id}`) || byId('overview') : section);
        const group = links[0].closest('nav');
        let current, pending = -1, frame, idle;
        function select(index) {
            if (index === current) return;
            current = index;
            links.forEach((link, i) => {
                link.classList.toggle('is-active', i === index);
                if (i === index) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
            });
        }
        function update() {
            frame = 0;
            if (pending >= 0) return;
            const line = innerHeight * (chapter ? .42 : .32);
            let index = -1;
            for (const [i, start] of starts.entries()) {
                if (start.getBoundingClientRect().top <= line) index = i;
            }
            select(index);
        }
        function release() {
            clearTimeout(idle);
            pending = -1;
            request();
        }
        function request() {
            if (pending >= 0) {
                clearTimeout(idle);
                idle = setTimeout(release, 130);
            }
            if (!frame) frame = requestAnimationFrame(update);
        }
        // Keep the chosen destination highlighted while travelling past intervening sections.
        group.addEventListener('click', event => {
            const target = links.indexOf(event.target.closest('a'));
            if (target < 0 || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            pending = target;
            select(target);
            request();
        });
        addEventListener('scrollend', release);
        addEventListener('scroll', request, { passive: true });
        addEventListener('resize', request);
        addEventListener('pageshow', release);
        if (window.ResizeObserver) new ResizeObserver(request).observe(document.body);
        update();
    }

    function initProfile() {
        const list = document.querySelector('.profile-tabs');
        const tabs = [...list.querySelectorAll('button')];
        const photos = document.querySelectorAll('[data-profile]');
        function select(index) {
            view.profile = index;
            tabs.forEach((tab, i) => {
                const active = i === index;
                tab.tabIndex = active ? 0 : -1;
                tab.setAttribute('aria-selected', String(active));
                byId(tab.getAttribute('aria-controls')).hidden = !active;
                photos[i].classList.toggle('is-current', active);
            });
        }
        tabs.forEach((tab, index) => tab.addEventListener('click', () => select(index)));
        list.addEventListener('keydown', event => {
            const current = tabs.indexOf(event.target);
            const directions = {
                ArrowLeft: (current + tabs.length - 1) % tabs.length,
                ArrowRight: (current + 1) % tabs.length,
                Home: 0,
                End: tabs.length - 1
            };
            if (!Object.hasOwn(directions, event.key)) return;
            event.preventDefault();
            select(directions[event.key]);
            tabs[directions[event.key]].focus();
        });
        select(saved?.profile ?? 0);
    }

    function initDescriptions() {
        const toggle = byId('project-descriptions');
        const label = toggle.textContent;
        const descriptions = [...document.querySelectorAll('.project-briefing')];
        function updateToggle() {
            const visible = descriptions.filter(item => !item.closest('[hidden]'));
            const expanded = visible.length > 0 && visible.every(item => item.open);
            toggle.setAttribute('aria-pressed', String(expanded));
            toggle.textContent = expanded ? toggle.dataset.collapse : label;
        }
        toggle.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-pressed') !== 'true';
            descriptions.forEach(item => { item.open = expanded; });
            updateToggle();
        });
        for (const item of descriptions) item.addEventListener('toggle', updateToggle);
        return updateToggle;
    }

    function initDisclosures() {
        for (const button of document.querySelectorAll('.home-drawer-toggle')) {
            const panel = byId(button.getAttribute('aria-controls'));
            const label = button.firstElementChild;
            const openText = label.textContent;
            const setOpen = open => {
                panel.hidden = !open;
                button.setAttribute('aria-expanded', String(open));
                label.textContent = open ? button.dataset.close : openText;
                button.lastElementChild.textContent = open ? '−' : '+';
            };
            button.addEventListener('click', () => setOpen(panel.hidden));
            function revealTarget() {
                const target = byId(location.hash.slice(1));
                if (target && panel.contains(target)) {
                    setOpen(true);
                    target.scrollIntoView({ behavior: 'instant' });
                }
            }
            setOpen(saved?.drawers?.includes(button.id) || false);
            revealTarget();
            addEventListener('hashchange', revealTarget);
            panel.addEventListener('beforematch', () => setOpen(true));
        }
    }

    function initProjectTabs() {
        const main = byId('main-projects-group');
        const archive = byId('archive-projects-group');
        const list = byId('main-projects-list');
        const status = byId('home-project-count');
        const tabs = [...document.querySelectorAll('[data-project-tab]')];
        const projects = [...list.querySelectorAll('[data-project-card]')];
        const archiveCount = archive.querySelectorAll('article').length;
        const more = byId('projects-show-all');
        const updateDescriptions = initDescriptions();
        const moreText = more.firstChild.textContent.trim();
        const featuredText = status.textContent;
        const labels = {
            zh: {
                main: n => `当前展示全部 ${n} 个主要项目`,
                filtered: n => `当前筛选显示 ${n} 个主要项目`,
                archive: `当前展示 ${archiveCount} 项课程项目与个人创作`,
                all: `当前展示全部 ${projects.length + archiveCount} 个项目（${projects.length} 主要项目 · ${archiveCount} 课程与创作）`,
                less: '收起至精选代表 (6)'
            },
            en: {
                main: n => `Showing all ${n} main projects`,
                filtered: n => `${n} projects in this category`,
                archive: `Showing ${archiveCount} other projects`,
                all: `Showing all ${projects.length + archiveCount} projects`,
                less: 'Back to featured (6)'
            },
            fr: {
                main: n => `Les ${n} projets principaux`,
                filtered: n => `${n} projets dans cette catégorie`,
                archive: `${archiveCount} autres projets`,
                all: `Les ${projects.length + archiveCount} projets`,
                less: 'Retour à la sélection (6)'
            }
        }[language];

        let lastTab;
        function apply(tab) {
            if (tab === lastTab) return;
            const animate = lastTab && !motion.matches && typeof list.animate === 'function';
            lastTab = tab;
            view.tab = tab;
            const all = tab === 'all';
            main.hidden = tab === 'archive';
            archive.hidden = !all && !main.hidden;
            archive.classList.toggle('is-solo', main.hidden);
            list.classList.toggle('is-compact-grid', !['featured', 'all-main', 'all'].includes(tab));
            tabs.forEach(button => {
                const selected = button.dataset.projectTab === tab;
                button.classList.toggle('is-active', selected);
                button.setAttribute('aria-pressed', String(selected));
            });
            let visible = 0;
            for (const card of projects) {
                const matches = all || tab === 'all-main' || (tab === 'featured'
                    ? card.dataset.featured === 'true'
                    : card.dataset.categories.split(' ').includes(tab));
                card.hidden = !matches;
                if (matches) visible++;
            }
            const messages = {
                featured: featuredText,
                archive: labels.archive,
                'all-main': labels.main(visible),
                all: labels.all
            };
            status.textContent = messages[tab] || labels.filtered(visible);
            if (animate) {
                const group = main.hidden ? archive : list;
                group.getAnimations().forEach(effect => effect.cancel());
                group.animate([{opacity: .55, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}],
                    { duration: 210, easing: 'cubic-bezier(.22,1,.36,1)' });
            }
            updateDescriptions();
            more.setAttribute('aria-expanded', String(all));
            more.firstChild.textContent = (all ? labels.less : moreText) + ' ';
            more.lastElementChild.textContent = all ? '↑' : '→';
        }

        tabs.forEach(button => button.addEventListener('click', () => apply(button.dataset.projectTab)));
        more.addEventListener('click', () => {
            const collapse = more.getAttribute('aria-expanded') === 'true';
            apply(collapse ? 'featured' : 'all');
            if (collapse) tabs[0].focus({ preventScroll: true });
            byId('projects').scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' });
        });
        apply(saved?.tab || 'featured');
    }

    // Both collections and the larger viewer share one accessible stage.
    function initGallery() {
        const carousel = byId('galleryCarousel');
        const track = carousel.querySelector('.gallery-track');
        const library = [...track.querySelectorAll('.gallery-slide')];
        const collections = document.querySelectorAll('.gallery-collections button');
        let slides = [];
        let buttons = [];
        const count = byId('home-photo-count');
        const caption = byId('home-photo-caption');
        const dialog = document.querySelector('.gallery-lightbox');
        const expand = carousel.querySelector('.gallery-expand');
        const play = carousel.querySelector('.gallery-play');
        const dots = byId('galleryDots');
        const stageParent = carousel.parentNode;
        const format = value => String(value).padStart(2, '0');
        let current = 0;
        let automatic = !motion.matches;
        let visible = false;
        let timer;
        let startPoint;
        let displayed;
        let pendingPhoto = 0;

        // Hold the previous photograph until the next one is decoded, even on a slow connection.
        // Only the most recent selection may paint after rapid key presses or a collection change.
        function displayPhoto(next, image) {
            const ticket = ++pendingPhoto;
            function paint() {
                if (ticket !== pendingPhoto || next === displayed) return;
                const previous = displayed;
                displayed = next;
                next.hidden = false;
                next.inert = false;
                next.classList.add('active');
                if (!previous) return;
                previous.inert = true;
                previous.classList.remove('active');
                const finish = () => { if (displayed !== previous) previous.hidden = true; };
                if (motion.matches || !next.animate || !visible) return finish();
                next.getAnimations().forEach(effect => effect.cancel());
                const effect = next.animate([{ opacity: 0 }, { opacity: 1 }], {
                    duration: 260, easing: 'ease-out'
                });
                effect.finished.then(finish, finish);
            }
            if (!displayed || !image.decode || (!visible && image.loading === 'lazy')) paint();
            else image.decode().then(paint, paint);
        }

        function schedule() {
            clearInterval(timer);
            play.classList.toggle('is-paused', !automatic);
            const label = automatic ? play.dataset.pause : play.dataset.play;
            play.setAttribute('aria-label', label);
            play.title = label;
            if (!automatic || !visible || document.hidden) return;
            if (carousel.matches(':hover') && !play.matches(':hover')) return;
            timer = setInterval(() => show(current + 1), 5200);
        }

        function show(index, manual = false) {
            current = (index + slides.length) % slides.length;
            view.slide = current;
            const image = slides[current].querySelector('img');
            if (manual || visible) image.loading = 'eager';
            if (manual) automatic = false;
            carousel.querySelector('.home-gallery-meta').setAttribute('aria-live', manual ? 'polite' : 'off');
            displayPhoto(slides[current], image);
            buttons.forEach((button, i) => {
                button.classList.toggle('active', i === current);
                button.setAttribute('aria-pressed', String(i === current));
            });
            count.textContent = `${format(current + 1)} / ${format(slides.length)}`;
            caption.textContent = image.dataset.caption || image.alt;
            if (manual) schedule();
        }

        function thumbnail(slide, i) {
            const img = slide.querySelector('img');
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'gallery-dot';
            const label = language === 'zh' ? `第 ${i + 1} 张` : `Photo ${i + 1}`;
            button.setAttribute('aria-label', `${label} · ${img.dataset.caption || img.alt}`);
            const thumb = new Image();
            thumb.alt = '';
            thumb.loading = 'lazy';
            thumb.decoding = 'async';
            thumb.src = img.dataset.thumb;
            button.append(thumb);
            button.addEventListener('click', () => show(i, true));
            return button;
        }

        function selectCollection(collection, manual) {
            view.album = collection;
            for (const button of collections) {
                button.setAttribute('aria-pressed', String(button.dataset.collection === collection));
            }
            library.forEach(slide => {
                if (slide === displayed) return;
                slide.hidden = true;
                slide.inert = true;
                slide.classList.remove('active');
            });
            slides = library.filter(slide => (slide.dataset.collection || 'selected') === collection);
            buttons = slides.map(thumbnail);
            dots.dataset.collection = collection;
            dots.replaceChildren(...buttons);
            show(manual ? 0 : saved?.slide || 0, manual);
        }
        collections.forEach(button => button.addEventListener('click', () => {
            if (button.getAttribute('aria-pressed') !== 'true') selectCollection(button.dataset.collection, true);
        }));

        carousel.querySelector('.prev').addEventListener('click', () => show(current - 1, true));
        carousel.querySelector('.next').addEventListener('click', () => show(current + 1, true));
        carousel.addEventListener('keydown', event => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const delta = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0;
            if (!delta) return;
            event.preventDefault();
            show(current + delta, true);
            if (dots.contains(event.target)) buttons[current].focus({ preventScroll: true });
        });

        // Reparent the original carousel. Reserve its place so opening the viewer never shifts the page.
        function pictureRect(image) {
            if (motion.matches || !image.naturalWidth || !image.animate) return;
            const box = image.getBoundingClientRect();
            const fit = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
            return { x: box.left + box.width / 2, y: box.top + box.height / 2, fit };
        }
        function setViewer(open) {
            expand.setAttribute('aria-label', open ? expand.dataset.close : expand.dataset.open);
            const photo = displayed.querySelector('img');
            const before = open && pictureRect(photo);
            if (open) {
                automatic = false;
                schedule();
                dialog.before(placeholder);
                placeholder.style.height = `${carousel.offsetHeight}px`;
                dialog.append(carousel);
                dialog.showModal();
                // Use the rendered picture's centre and contain scale, including portrait photos.
                const after = before && pictureRect(photo);
                if (after?.fit && before.fit && before.y > 0 && before.y < innerHeight) {
                    photo.animate([
                        { transform: `translate(${before.x - after.x}px,${before.y - after.y}px) scale(${before.fit / after.fit})` },
                        { transform: 'none' }
                    ], { duration: 320, easing: 'cubic-bezier(.2,.75,.2,1)' });
                }
            } else {
                track.querySelectorAll('img').forEach(img => img.getAnimations?.().forEach(a => a.cancel()));
                placeholder.replaceWith(carousel);
                stageParent.insertBefore(dialog, carousel);
            }
            expand.focus({ preventScroll: true });
        }
        const placeholder = document.createElement('div');
        expand.addEventListener('click', () => dialog.open ? dialog.close() : setViewer(true));
        dialog.addEventListener('close', () => setViewer(false));
        play.addEventListener('click', () => {
            automatic = !automatic;
            schedule();
        });
        carousel.addEventListener('mouseenter', () => clearInterval(timer));
        carousel.addEventListener('mouseleave', schedule);
        carousel.addEventListener('focusin', event => {
            if (event.target !== play && event.target.matches(':focus-visible')) {
                automatic = false;
                schedule();
            }
        });
        track.addEventListener('touchstart', event => {
            startPoint = event.touches.length === 1 ? event.touches[0] : null;
            clearInterval(timer);
        }, { passive: true });
        track.addEventListener('touchend', event => {
            if (!startPoint) return;
            const dx = event.changedTouches[0].clientX - startPoint.clientX;
            const dy = event.changedTouches[0].clientY - startPoint.clientY;
            if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
                show(current + (dx > 0 ? -1 : 1), true);
            }
            startPoint = null;
            schedule();
        }, { passive: true });
        track.addEventListener('touchcancel', () => {
            startPoint = null;
            schedule();
        }, { passive: true });
        motion.addEventListener('change', () => {
            if (motion.matches) automatic = false;
            schedule();
        });
        document.addEventListener('visibilitychange', schedule);
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                schedule();
            }).observe(carousel);
        } else visible = true;
        selectCollection(saved?.album || 'selected', false);
        schedule();
    }

    if (saved?.open) {
        document.querySelectorAll('details').forEach((item, i) => { item.open = saved.open.includes(i); });
    }
    initProfile();
    initDisclosures();
    initProjectTabs();
    initGallery();
    initSectionLinks('.home-nav-links a', true);
    initSectionLinks('.home-subnav a');
    document.body.classList.add('home-ready');
})();
