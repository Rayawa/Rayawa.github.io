(() => {
    'use strict';

    const language = document.documentElement.lang.split('-')[0];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const byId = id => document.getElementById(id);
    // Restore the same number of rows before the browser restores its scroll offset on Back.
    // A language switch is a normal page navigation. Carry only public interface
    // choices to the exact destination in this tab, never the contents of the form.
    const languageKey = 'rayawa_language_view';
    const workKey = 'rayawa_work_view';
    function transferredView() {
        try {
            const json = sessionStorage.getItem(languageKey);
            if (!json) return;
            sessionStorage.removeItem(languageKey);
            const { url, time, state } = JSON.parse(json);
            if (url !== location.href || Date.now() - time > 30000) return;
            history.replaceState({ ...history.state, portfolio: state }, '');
            return state;
        } catch (_) { /* Native section links work without storage. */ }
    }
    // The detail page's explicit "Projects" link creates a new history entry.
    // Keep its filter and layout only when returning from the project just opened.
    function returningView() {
        if (location.hash !== '#projects') return;
        try {
            const json = sessionStorage.getItem(workKey);
            if (!json) return;
            sessionStorage.removeItem(workKey);
            const { project, time, tab, layout } = JSON.parse(json);
            const from = new URL(window.navigation?.activation?.from?.url || document.referrer);
            const path = value => value.replace(/^\/(en|fr)\//, '/');
            if (from.origin !== location.origin || path(from.pathname) !== path(project) || Date.now() - time > 1800000) return;
            const state = { tab, layout };
            history.replaceState({ ...history.state, portfolio: state }, '');
            return state;
        } catch (_) { /* A direct visit always has a usable default. */ }
    }
    const saved = history.state?.portfolio || transferredView() || returningView();
    const view = { ...saved };
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || link.origin !== location.origin || link.pathname === location.pathname ||
            link.target || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        view.open = Array.from(document.querySelectorAll('details'), (item, i) => item.open ? i : -1).filter(i => i >= 0);
        view.drawers = Array.from(document.querySelectorAll('.home-drawer-toggle[aria-expanded="true"]'), el => el.id);
        if (link.hreflang) {
            const { tab, layout, album, slide, automatic, open, drawers } = view;
            const state = { tab, layout, album, slide, automatic, open, drawers };
            try {
                sessionStorage.setItem(languageKey, JSON.stringify({ url: link.href, time: Date.now(), state }));
            } catch (_) { /* Optional. */ }
        }
        // The wide preview is sticky. Restore the corresponding row, not the pinned image.
        const row = link.closest('.project-exhibit') && byId('main-projects-list').querySelector('.is-previewed h4 a');
        view.project = row || link.closest('#projects article') ? link.pathname : null;
        if (view.project) {
            const { project, tab, layout } = view;
            try {
                sessionStorage.setItem(workKey, JSON.stringify({ project, tab, layout, time: Date.now() }));
            } catch (_) { /* History traversal still works without session storage. */ }
        }
        view.cover = !row && link.matches('.home-project-media');
        view.linkTop = (row || link).getBoundingClientRect().top;
        try { history.replaceState({ ...history.state, portfolio: view }, ''); } catch (_) { /* Storage disabled. */ }
    });
    // Align before the incoming snapshot. Also check after native fragment
    // restoration, which can run one frame later in WebKit.
    function restoreCard(event) {
        const entry = history.state?.portfolio;
        if (!entry?.project || !Number.isFinite(entry.linkTop)) return;
        if (!event.persisted && window.navigation?.activation?.navigationType !== 'traverse' &&
            performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
        const links = Array.from(document.querySelectorAll('#projects article a')).filter(a => a.pathname === entry.project);
        const link = (entry.cover && links.find(a => a.matches('.home-project-media'))) || links.find(a => a.matches('h4 a'));
        if (!link) return;
        function alignCard() {
            if (history.state?.portfolio?.project !== entry.project) return;
            const rect = link.getBoundingClientRect();
            if (!rect.height) return;
            // A one-line link can fit in the last 30 pixels. Recenter only
            // if a resized viewport no longer has room for the saved link.
            const fits = entry.linkTop + Math.min(rect.height, 40) <= innerHeight + 1 && entry.linkTop + rect.height > 0;
            const top = fits ? entry.linkTop : innerHeight / 3;
            const delta = rect.top - top;
            if (Math.abs(delta) > 2) scrollBy({top: delta, behavior: 'instant'});
        }
        if (event.type === 'pagereveal') alignCard();
        else requestAnimationFrame(() => requestAnimationFrame(alignCard));
    }
    addEventListener('pagereveal', restoreCard);
    addEventListener('pageshow', restoreCard);

    // Avoid laying out the entire archive in a temporary typeface. A direct
    // fragment, history navigation or an input always gets real section heights.
    function prepareFirstView() {
        if (location.hash || saved || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
        if (!CSS.supports('content-visibility', 'auto')) return;
        const input = new AbortController();
        function finish() {
            input.abort();
            document.body.classList.remove('fonts-loading');
        }
        document.body.classList.add('fonts-loading');
        for (const type of ['scroll', 'pointerdown', 'keydown', 'focusin', 'hashchange', 'pagehide']) {
            addEventListener(type, finish, {passive: true, signal: input.signal});
        }
        requestAnimationFrame(() => document.fonts.ready.then(finish));
    }

    // On a language change the browser may place the fragment before the
    // translated layout and local fonts are ready. Do not move the page once
    // the reader has taken control, or on history traversal.
    function alignInitialSection() {
        if (!location.hash) return;
        const target = byId(location.hash.slice(1));
        if (!target || performance.getEntriesByType('navigation')[0]?.type !== 'navigate') return;
        const input = new AbortController();
        const cancel = () => input.abort();
        for (const type of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'hashchange', 'pagehide']) {
            addEventListener(type, cancel, {passive: true, signal: input.signal});
        }
        addEventListener('pageshow', () => {
            document.fonts.ready.then(() => requestAnimationFrame(() => {
                if (input.signal.aborted) return;
                cancel();
                if (target.getClientRects().length) target.scrollIntoView({behavior: 'instant', block: 'start'});
            }));
        }, {once: true, signal: input.signal});
    }

    function initSectionLinks(selector, chapter = false) {
        const links = Array.from(document.querySelectorAll(selector));
        const sections = links.map(link => byId(link.hash.slice(1)));
        // Each photograph is the opening of the chapter that follows it.
        const starts = sections.map(section => chapter
            ? byId(`bridge-${section.id}`) || (section.id === 'about' ? byId('pillars') : section) : section);
        if (!links.length) return;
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
            const line = Math.max(byId('navbar').offsetHeight + 18, innerHeight * (chapter ? .42 : .32));
            let index = -1;
            for (const [i, start] of starts.entries()) {
                if (start && start.getBoundingClientRect().top <= line) index = i;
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
        else request();
    }

    // Keep the document as the only vertical scroller. This enhancement never
    // handles a key or consumes an input event. It only closes a small remaining
    // gap in the direction of travel after a wheel or touch gesture has finished.
    function initSectionSettling() {
        const stops = [...document.querySelectorAll('main > section')];
        const root = document.documentElement;
        const nav = byId('navbar');
        let lastScroll, start, direction, timer, touching = false;
        function cancel() {
            clearTimeout(timer);
            direction = 0;
        }
        function begin(sign) {
            if (!sign || motion.matches || document.querySelector('dialog[open], .home-nav-links.is-open')) {
                cancel();
                return;
            }
            // Passive wheel events may arrive after the compositor has already scrolled.
            if (sign !== direction) start = lastScroll ?? scrollY;
            direction = sign;
            schedule();
        }
        function schedule() {
            if (!direction || touching) return;
            clearTimeout(timer);
            timer = setTimeout(settle, 180);
        }
        function settle() {
            const sign = direction;
            if (!sign || touching) return;
            cancel();
            const distance = (scrollY - start) * sign;
            if (motion.matches || distance < 72 || (window.visualViewport && visualViewport.scale !== 1)) return;
            const limit = Math.min(48, innerHeight * .06, distance / 3);
            const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || nav.offsetHeight;
            for (const stop of stops) {
                const margin = parseFloat(getComputedStyle(stop).scrollMarginTop) || 0;
                const delta = stop.getBoundingClientRect().top - padding - margin;
                if (delta * sign > 1 && delta * sign <= limit) {
                    scrollBy({top: delta, behavior: 'smooth'});
                    break;
                }
            }
        }
        const passive = {passive: true};
        addEventListener('wheel', e => {
            if (e.ctrlKey || e.metaKey || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY) ||
                e.target.closest?.('input, textarea, select, [contenteditable], dialog, .home-nav-links')) return cancel();
            begin(Math.sign(e.deltaY));
        }, passive);
        let lastY;
        addEventListener('touchstart', e => {
            cancel();
            touching = e.touches.length === 1 && !e.target.closest?.('input, textarea, select, [contenteditable], dialog, .gallery-track, .home-nav-links');
            lastY = e.touches[0]?.clientY;
        }, passive);
        addEventListener('touchmove', e => {
            if (!touching || e.touches.length !== 1) return cancel();
            const y = e.touches[0].clientY;
            if (Math.abs(lastY - y) >= 2) {
                begin(Math.sign(lastY - y));
                lastY = y;
            }
        }, passive);
        addEventListener('touchend', () => { touching = false; schedule(); }, passive);
        addEventListener('scroll', () => {
            lastScroll = scrollY;
            schedule();
        }, passive);
        for (const event of ['keydown', 'pointerdown', 'touchcancel', 'hashchange', 'pagehide', 'resize']) {
            addEventListener(event, cancel, passive);
        }
        motion.addEventListener('change', cancel);
    }

    function initScrollCues() {
        if (!window.IntersectionObserver) return;
        const observer = new IntersectionObserver(entries => {
            for (const {target, isIntersecting} of entries) target.classList.toggle('cue-idle', !isIntersecting);
        });
        document.querySelectorAll('.home-scroll-cue').forEach(cue => observer.observe(cue));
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
        let automatic = !motion.matches && saved?.automatic !== false;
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
            view.automatic = automatic;
            play.classList.toggle('is-paused', !automatic);
            const label = automatic ? play.dataset.pause : play.dataset.play;
            play.setAttribute('aria-label', label);
            play.title = label;
            if (!automatic || !visible || document.hidden) return;
            if (carousel.matches(':hover') && !play.matches(':hover')) return;
            timer = setInterval(() => show(current + 1), 5200);
        }

        function show(index, manual = false) {
            if (!slides.length) return;
            current = (((Number(index) || 0) % slides.length) + slides.length) % slides.length;
            view.slide = current;
            const image = slides[current].querySelector('img');
            if (manual || visible) image.loading = 'eager';
            if (manual) automatic = false;
            carousel.querySelector('.home-gallery-meta').setAttribute('aria-live', manual ? 'polite' : 'off');
            displayPhoto(slides[current], image);
            buttons.forEach((button, i) => {
                button.tabIndex = i === current ? 0 : -1;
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
            const onThumbnail = dots.contains(event.target);
            let next;
            if (event.key === 'ArrowLeft') next = current - 1;
            else if (event.key === 'ArrowRight') next = current + 1;
            else if (onThumbnail && event.key === 'Home') next = 0;
            else if (onThumbnail && event.key === 'End') next = slides.length - 1;
            else return;
            event.preventDefault();
            show(next, true);
            if (onThumbnail) buttons[current].focus({ preventScroll: true });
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
        selectCollection(saved?.album === 'journeys' ? 'journeys' : 'selected', false);
        schedule();
    }

    if (saved?.open) {
        document.querySelectorAll('details').forEach((item, i) => { item.open = saved.open.includes(i); });
    }
    for (const init of [
        prepareFirstView,
        initSectionSettling,
        initScrollCues,
        initDisclosures,
        () => initProjectBrowser({ byId, language, motion, view }),
        initGallery,
        () => initSectionLinks('.home-nav-links a', true),
        () => initSectionLinks('.home-chapter-anchor .home-subnav a'),
        () => initSectionLinks('.home-bio-index a'),
        alignInitialSection
    ]) {
        try { init(); } catch (err) { console.error(err); }
    }
    document.body.classList.add('home-ready');
})();
