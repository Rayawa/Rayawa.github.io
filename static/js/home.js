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
    let projectBrowser;
    document.addEventListener('click', event => {
        const link = event.target.closest('a[href]');
        if (!link || link.origin !== location.origin || link.pathname === location.pathname ||
            link.target || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        if (link.hreflang) {
            const { tab, layout, album, slide, automatic } = view;
            const state = { tab, layout, album, slide, automatic };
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
        // WebKit can reapply a stale fragment on Back. Local pages such as
        // Credits, Piano and Books need the source position just as translations do.
        const landmark = link.hreflang
            ? byId(link.hash.slice(1) || 'home')
            : !view.project && link.closest('main [id], footer[id]');
        view.landmark = landmark?.id;
        view.cover = !row && link.matches('.home-project-media');
        view.linkTop = (row || landmark || link).getBoundingClientRect().top;
        try { history.replaceState({ ...history.state, portfolio: view }, ''); } catch (_) { /* Storage disabled. */ }
    });
    function untilInput() {
        const input = new AbortController();
        for (const type of ['wheel', 'pointerdown', 'touchstart', 'keydown', 'hashchange', 'pagehide']) {
            addEventListener(type, () => input.abort(), {passive: true, signal: input.signal});
        }
        return input;
    }
    // Align before the incoming snapshot. Also check after native fragment
    // restoration, which can run one frame later in WebKit.
    function restorePosition(event) {
        const entry = history.state?.portfolio;
        if ((!entry?.project && !entry?.landmark) || !Number.isFinite(entry.linkTop)) return;
        if (!event.persisted && window.navigation?.activation?.navigationType !== 'traverse' &&
            performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') return;
        let target = entry.landmark && byId(entry.landmark);
        if (entry.project) {
            const links = Array.from(document.querySelectorAll('#projects article a')).filter(a => a.pathname === entry.project);
            target = (entry.cover && links.find(a => a.matches('.home-project-media'))) || links.find(a => a.matches('h4 a'));
        }
        if (!target) return;
        function align() {
            const current = history.state?.portfolio;
            if (current?.project !== entry.project || current?.landmark !== entry.landmark) return;
            const rect = target.getBoundingClientRect();
            if (!rect.height) return;
            // A one-line link can fit in the last 30 pixels. Recenter only
            // if a resized viewport no longer has room for the saved link.
            const fits = entry.linkTop + Math.min(rect.height, 40) <= innerHeight + 1 && entry.linkTop + rect.height > 0;
            const top = fits || entry.landmark ? entry.linkTop : innerHeight / 3;
            const delta = rect.top - top;
            if (Math.abs(delta) > 2) scrollBy({top: delta, behavior: 'instant'});
            if (entry.project) projectBrowser?.restore(target);
        }
        if (event.type === 'pagereveal') return align();
        const input = untilInput();
        requestAnimationFrame(() => requestAnimationFrame(() => {
            if (input.signal.aborted) return;
            input.abort();
            align();
        }));
    }
    addEventListener('pagereveal', restorePosition);
    addEventListener('pageshow', restorePosition);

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
        const input = untilInput();
        addEventListener('pageshow', () => {
            document.fonts.ready.then(() => requestAnimationFrame(() => {
                if (input.signal.aborted) return;
                input.abort();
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
            // Both indexes start after the cover. Reading offscreen
            // headings here would lay out the archive in the fallback font.
            if (scrollY <= 0) return select(-1);
            const line = Math.max(byId('navbar').offsetHeight + 18, innerHeight * (chapter ? .42 : .32));
            let index = -1;
            for (const [i, start] of starts.entries()) {
                if (!start) continue;
                if (start.getBoundingClientRect().top > line) break;
                index = i;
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

    // A chapter occupies [top, bottom - viewport] in the document. Only the
    // one-screen gap between that interval and the next chapter is a page turn.
    // Read the actual edges after filters, layout changes, resize and history jumps.
    function initSectionScroll() {
        const sections = [...document.querySelectorAll('main > section')];
        const stops = sections.slice(1, sections.indexOf(byId('contact')) + 1);
        if (!stops.length) return;
        const menu = byId('home-nav-links');
        const viewer = document.querySelector('.gallery-lightbox');
        const threshold = 48;
        let ranges, turn, gesture, touch, timer;

        function nativeInput(e) {
            return document.hidden || window.visualViewport?.scale > 1 ||
                viewer?.open || menu?.classList.contains('is-open') || e.defaultPrevented ||
                e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select, [contenteditable], dialog');
        }
        function measure() {
            const y = scrollY;
            const max = document.documentElement.scrollHeight - innerHeight;
            let start = 0;
            ranges = stops.map(section => {
                const bottom = Math.round(y + section.getBoundingClientRect().top);
                // On very tall displays contact and footer can share less than
                // one screen. Clamp the landing, not the gallery's reading space.
                const range = { start, end: Math.max(start, bottom - innerHeight), next: Math.min(max, bottom) };
                start = range.next;
                return range;
            });
        }
        const observer = window.ResizeObserver && new ResizeObserver(measure);
        for (const section of sections) observer?.observe(section);
        observer?.observe(document.body);
        function route(y, sign) {
            if (!ranges || !observer) measure();
            // Count a shared edge on the side toward which we are travelling.
            const before = edge => sign > 0 ? y < edge - 1 : y <= edge + 1;
            for (const { start, end, next } of ranges) {
                if (before(end)) return { limit: sign > 0 ? end : start };
                if (before(next)) return sign > 0 ? { from: end, to: next } : { from: next, to: end };
            }
            return { free: true, limit: ranges.at(-1).next };
        }
        function cancel() {
            if (turn) cancelAnimationFrame(turn.frame);
            turn = gesture = touch = null;
            clearTimeout(timer);
        }
        function move(from, to) {
            if (turn) cancelAnimationFrame(turn.frame);
            const start = scrollY;
            const distance = to - start;
            if (Math.abs(distance) < 1) {
                turn = null;
                return;
            }
            const duration = Math.min(460, 170 + 300 * Math.abs(distance) / innerHeight);
            const time = performance.now();
            let last = start;
            turn = { from, to };
            function step(now) {
                // The scrollbar, a focus change or a browser jump takes priority.
                if (Math.abs(scrollY - last) > 2) return cancel();
                const t = Math.max(0, Math.min(1, (now - time) / duration));
                last = Math.round(start + distance * t * t * (3 - 2 * t));
                // Release the key as soon as the target pixel is displayed.
                if (Math.abs(to - last) <= 1) {
                    last = to;
                    turn = null;
                    if (gesture?.continued && gesture.sign === Math.sign(distance)) gesture.restUntil = now + 140;
                } else turn.frame = requestAnimationFrame(step);
                scrollTo({ top: last, behavior: 'instant' });
            }
            turn.frame = requestAnimationFrame(step);
        }

        // Keep fractional trackpad travel inside the chapter. Never carry an
        // overshoot into the next one, even if the browser coalesces wheel events.
        addEventListener('wheel', e => {
            touch = null;
            if (!e.cancelable || nativeInput(e) || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
            let dy = e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? innerHeight : 1);
            const sign = Math.sign(dy);
            const y = scrollY;
            let project = !turn && projectBrowser?.route(y, sign, dy);
            if (project?.remaining !== undefined) {
                dy = project.remaining;
                if (!dy || motion.matches) {
                    e.preventDefault();
                    if (dy) scrollBy({top: dy, behavior: 'instant'});
                    return;
                }
                project = null;
            }
            const settling = gesture?.sign === sign && gesture.restUntil > performance.now();
            if (motion.matches && !project && !settling) return;
            const path = turn ? { from: turn.to, to: turn.from } : project || route(y, sign);
            // Contact and footer are native. Only catch a return across their top.
            if (path.free && (sign > 0 || y + dy >= path.limit)) return;
            e.preventDefault();
            const amount = Math.abs(dy);
            const advancing = turn && sign === Math.sign(turn.to - turn.from);
            // A busy renderer can batch trailing samples for a whole transition.
            // Keep the direction and decay history while that turn is in flight.
            const tail = gesture?.spent && gesture.decaying && (amount < gesture.last || amount < threshold);
            const expired = e.timeStamp - gesture?.time > (tail ? 600 : 200);
            if (gesture?.sign !== sign || (expired && !advancing && !settling)) {
                gesture = { sign, charge: 0, remainder: 0 };
            }
            const fading = amount < gesture.last;
            if (fading) gesture.decaying = true;
            gesture.last = amount;
            gesture.time = e.timeStamp;
            if (advancing || settling) {
                gesture.continued = true;
                gesture.spent = true;
                gesture.charge = 0;
                return;
            }
            // A light brush or the decaying tail of a flick must not turn a
            // second page. Continuing deliberately or reversing can turn again.
            if (path.to !== undefined || gesture.spent) {
                // A merged pair of decreasing samples can look like a new
                // acceleration. Require sustained input once the tail begins.
                const damped = gesture.spent && gesture.decaying;
                const step = damped ? Math.min(amount, threshold / 4) : amount;
                gesture.charge = damped && fading ? 0 : gesture.charge + step;
                if (gesture.charge < threshold) return;
                gesture.charge = 0;
                gesture.spent = path.to !== undefined;
                if (gesture.spent) return move(path.from, path.to);
            }
            // At the last project rows the same gesture keeps moving the
            // selection. Only chapter boundaries consume the rest of a flick.
            const travel = dy + gesture.remainder;
            if (path.step) {
                const carry = gesture.previewCarry;
                gesture.remainder = gesture.previewCarry = 0;
                return path.step(travel, carry);
            }
            const proposed = y + travel;
            const clamped = sign > 0 ? Math.min(path.limit, proposed) : Math.max(path.limit, proposed);
            const target = Math.round(clamped);
            gesture.remainder = clamped - target;
            gesture.previewCarry = project ? proposed - clamped : 0;
            gesture.spent = !project && target === path.limit;
            scrollTo({ top: target, behavior: 'instant' });
        }, { passive: false });

        addEventListener('keydown', e => {
            gesture = touch = null;
            const space = e.key === ' ';
            if (nativeInput(e) || (e.shiftKey && !space)) return cancel();
            if (space && e.target.closest?.('button, a, [role="button"]')) return cancel();
            const arrow = e.key === 'ArrowDown' || e.key === 'ArrowUp';
            if (!space && !arrow && e.key !== 'PageDown' && e.key !== 'PageUp') return cancel();
            const sign = e.shiftKey || e.key === 'PageUp' || e.key === 'ArrowUp' ? -1 : 1;
            const project = !turn && projectBrowser?.route(scrollY, sign);
            if (project?.step) {
                e.preventDefault();
                return project.step();
            }
            if (arrow || motion.matches) {
                if (project) {
                    e.preventDefault();
                    const distance = Math.min(arrow ? 40 : innerHeight * .78, Math.abs(project.limit - scrollY));
                    scrollBy({top: sign * distance, behavior: 'instant'});
                }
                return cancel();
            }
            if (turn) {
                e.preventDefault();
                if (sign !== Math.sign(turn.to - turn.from)) move(turn.to, turn.from);
                return;
            }
            const path = project || route(scrollY, sign);
            if (path.free) return;
            e.preventDefault();
            if (path.to !== undefined) return move(path.from, path.to);
            let step = innerHeight * .78;
            // A keyboard page must leave the next row below the pinned controls.
            const projects = byId('projects');
            const bounds = projects.getBoundingClientRect();
            if (bounds.top <= 1 && bounds.bottom >= innerHeight - 1) {
                const inset = byId('navbar').offsetHeight + parseFloat(getComputedStyle(byId('projects-scroll-pane')).scrollMarginTop);
                step = Math.min(step, Math.max(1, innerHeight - inset));
            }
            move(scrollY, scrollY + sign * Math.min(step, Math.abs(path.limit - scrollY)));
        });

        // Touch keeps native panning and momentum. After the finger lifts,
        // close only a short remaining gap in the direction of the last drag.
        const passive = { passive: true };
        addEventListener('touchstart', e => {
            cancel();
            if (motion.matches || nativeInput(e) || e.touches.length !== 1 || e.target.closest?.('.gallery-track')) return;
            touch = { y: e.touches[0].clientY, start: scrollY };
        }, passive);
        addEventListener('touchmove', e => {
            if (!touch || e.touches.length !== 1) return;
            const y = e.touches[0].clientY;
            if (Math.abs(touch.y - y) < 2) return;
            const sign = Math.sign(touch.y - y);
            if (touch.sign && sign !== touch.sign) touch.start = scrollY;
            touch.sign = sign;
            touch.y = y;
        }, passive);
        function settle() {
            if (!touch?.ended) return;
            clearTimeout(timer);
            timer = setTimeout(() => {
                if (!touch) return;
                const { start, sign } = touch;
                touch = null;
                const distance = (scrollY - start) * sign;
                if (distance < 72 || window.visualViewport?.scale > 1) return;
                const path = route(scrollY, sign);
                const gap = (path.to ?? path.limit) - scrollY;
                if (!path.free && gap * sign > 1 && gap * sign <= Math.min(48, innerHeight * .06, distance / 3)) {
                    scrollBy({ top: gap, behavior: 'smooth' });
                }
            }, 180);
        }
        addEventListener('touchend', () => {
            if (touch?.sign) touch.ended = true;
            settle();
        }, passive);
        // WebKit can adjust scrollY for the new viewport before firing resize.
        // Compare the previous chapter boundaries with the last scroll event.
        let lastScrollY = scrollY;
        addEventListener('scroll', () => {
            lastScrollY = scrollY;
            settle();
        }, passive);
        // A resized full-height photograph changes every subsequent offset.
        // Preserve an aligned edge only, never pull a reader out of mid-page.
        addEventListener('resize', () => {
            if (!ranges) return; // No previous edge to preserve on the initial resize.
            const old = ranges;
            const y = lastScrollY;
            const busy = turn || touch?.sign || viewer?.open || menu?.classList.contains('is-open') ||
                window.visualViewport?.scale > 1 || document.activeElement?.matches('input, select, textarea, [contenteditable]');
            cancel();
            measure();
            if (busy) return;
            const index = old.findIndex(({ start, end }) => Math.abs(y - start) <= 1 || Math.abs(y - end) <= 1);
            if (index < 0) return;
            const edge = Math.abs(y - old[index].start) <= 1 ? 'start' : 'end';
            scrollTo({ top: ranges[index][edge], behavior: 'instant' });
        });
        for (const type of ['pointerdown', 'touchcancel', 'hashchange', 'popstate', 'pagehide']) {
            addEventListener(type, cancel, passive);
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
                const moveFocus = previous?.contains(document.activeElement);
                displayed = next;
                next.hidden = false;
                next.inert = false;
                next.classList.add('active');
                if (!previous) return;
                if (moveFocus) next.querySelector('a')?.focus({ preventScroll: true });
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
        // The first thumbnail spans two cells. Use the rendered rows so the
        // same controls work across the contact sheet and the mobile strip.
        function adjacentRow(index, direction) {
            const {left, width, top} = buttons[index].getBoundingClientRect();
            const x = left + width / 2;
            let best = index, gap = Infinity;
            for (let i = index + direction; buttons[i]; i += direction) {
                const box = buttons[i].getBoundingClientRect();
                if (box.top === top) continue;
                const distance = Math.abs(box.left + box.width / 2 - x);
                if (distance >= gap) break;
                best = i;
                gap = distance;
            }
            return best;
        }
        carousel.addEventListener('keydown', event => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const onThumbnail = dots.contains(event.target);
            let next;
            if (event.key === 'ArrowLeft') next = current - 1;
            else if (event.key === 'ArrowRight') next = current + 1;
            else if (onThumbnail && event.key === 'ArrowUp') next = adjacentRow(current, -1);
            else if (onThumbnail && event.key === 'ArrowDown') next = adjacentRow(current, 1);
            else if (onThumbnail && event.key === 'Home') next = 0;
            else if (onThumbnail && event.key === 'End') next = slides.length - 1;
            else return;
            event.preventDefault();
            show(next, true);
            if (onThumbnail) {
                buttons[current].focus({ preventScroll: true });
                buttons[current].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            }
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

    for (const init of [
        prepareFirstView,
        initSectionScroll,
        initScrollCues,
        () => { projectBrowser = initProjectBrowser({ byId, language, motion, view }); },
        initGallery,
        () => initSectionLinks('.home-nav-links a', true),
        () => initSectionLinks('.home-chapter-anchor .home-subnav a'),
        alignInitialSection
    ]) {
        try { init(); } catch (err) { console.error(err); }
    }
    document.body.classList.add('home-ready');
})();
