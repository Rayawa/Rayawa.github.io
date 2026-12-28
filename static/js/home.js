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
            const { profile, tab, layout, album, slide, automatic, open, drawers } = view;
            const state = { profile, tab, layout, album, slide, automatic, open, drawers };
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
            const top = entry.linkTop > innerHeight - 40 ? innerHeight / 3 : entry.linkTop;
            const delta = rect.top - top;
            if (Math.abs(delta) > 2) scrollBy({top: delta, behavior: 'instant'});
        }
        if (event.type === 'pagereveal') alignCard();
        else requestAnimationFrame(() => requestAnimationFrame(alignCard));
    }
    addEventListener('pagereveal', restoreCard);
    addEventListener('pageshow', restoreCard);

    // On a language change the browser may place the fragment before the
    // translated layout and local fonts are ready. Do not move the page once
    // the reader has taken control, or on history traversal.
    function alignInitialSection() {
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
            const aboutEl = !chapter && byId('about');
            const aboutPane = aboutEl?.classList.contains('home-scroll-motion') && byId('about-scroll-pane');
            const line = aboutPane
                ? aboutPane.getBoundingClientRect().top + aboutPane.clientHeight * 0.35
                : innerHeight * (chapter ? .42 : .32);
            let index = aboutPane ? 0 : -1;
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
        if (!chapter) {
            byId('about-scroll-pane')?.addEventListener('scroll', request, { passive: true });
        }
        addEventListener('scrollend', release);
        addEventListener('scroll', request, { passive: true });
        addEventListener('resize', request);
        addEventListener('pageshow', release);
        if (window.ResizeObserver) new ResizeObserver(request).observe(document.body);
        update();
    }

    // Unified block-locked choreography:
    // - Locked blocks (#home, #overview, #pillars, #about, #bridge-projects, #projects, #bridge-gallery, #gallery)
    //   are exact 100svh frames on desktop (zero outer scroll drift).
    // - #about, #projects, and #gallery scroll smoothly inside their internal scroll panes.
    // - #contact -> footer releases completely into normal browser scrolling.
    // - Keyboard Space / PageDown / PageUp / Home / End stay aligned to block and pane boundaries.
    function initBlockChoreography() {
        const desktopQuery = matchMedia('(min-width: 960px) and (min-height: 680px) and (hover: hover)');
        const lockedKinds = new Set(['hero', 'block', 'about', 'bridge', 'projects', 'gallery']);
        const stages = [...document.querySelectorAll('[data-snap-stage]')].map((el, index) => ({
            index,
            el,
            kind: el.dataset.snapStage || 'bridge',
            nextEl: el.dataset.snapNext ? document.querySelector(el.dataset.snapNext) : null,
            cueEl: el.querySelector(':scope > .home-block-stage > .home-scroll-cue, :scope > .home-bridge-stage > .home-scroll-cue, :scope > [data-home-stage] .home-scroll-cue, :scope > .home-block-cue > .home-scroll-cue')
        }));

        const aboutPane = byId('about-scroll-pane');
        const projectsPane = byId('projects-scroll-pane');
        const galleryPane = byId('gallery-scroll-pane');
        const backTopBtn = byId('homeBackTop');

        const paneFor = kind => kind === 'about' ? aboutPane : kind === 'projects' ? projectsPane : kind === 'gallery' ? galleryPane : null;

        if (window.IntersectionObserver) {
            const cueObserver = new IntersectionObserver(entries => {
                for (const { target, isIntersecting } of entries) {
                    target.classList.toggle('cue-idle', !isIntersecting);
                }
            });
            document.querySelectorAll('.home-scroll-cue').forEach(cue => cueObserver.observe(cue));
        }

        const clamp = (val, min = 0, max = 1) => Math.max(min, Math.min(max, val));
        const desktopMotion = () => !motion.matches && desktopQuery.matches;

        let currentIndex = 0;
        let activeRaf = null;
        let decayRaf = null;
        let decayTimer = null;
        let cooldownTimer = null;
        let alignTimer = null;

        let isSnapping = false;
        let lockUntil = 0;
        let lockDir = 0;

        let downChargePx = 0;
        let upChargePx = 0;

        const CHARGE_THRESHOLD = 240;
        const UP_THRESHOLD = 200;

        function getBlockTop(stage) {
            if (!stage?.el || stage.el.id === 'home') return 0;
            return Math.max(0, Math.round(scrollY + stage.el.getBoundingClientRect().top));
        }

        function setStageCharge(stage, value) {
            if (!stage) return;
            const clamped = clamp(value);
            stage.el.style.setProperty('--snap-charge', clamped.toFixed(3));
            stage.cueEl?.classList.toggle('is-charging', clamped > 0.04 && clamped < 1);
        }

        function resetAccumulators() {
            downChargePx = 0;
            upChargePx = 0;
            clearTimeout(decayTimer);
            if (decayRaf !== null) {
                cancelAnimationFrame(decayRaf);
                decayRaf = null;
            }
            for (const stage of stages) {
                setStageCharge(stage, 0);
            }
        }

        function startElasticDecay(stage) {
            clearTimeout(decayTimer);
            decayTimer = setTimeout(() => {
                if (isSnapping) return;
                const startDown = downChargePx;
                if (startDown <= 0) {
                    upChargePx = 0;
                    return;
                }
                const startTime = performance.now();
                const duration = 260;
                function tick(now) {
                    const p = clamp((now - startTime) / duration);
                    const ease = 1 - Math.pow(1 - p, 3);
                    downChargePx = startDown * (1 - ease);
                    upChargePx = 0;
                    if (stage) setStageCharge(stage, downChargePx / CHARGE_THRESHOLD);
                    if (p < 1) {
                        decayRaf = requestAnimationFrame(tick);
                    } else {
                        decayRaf = null;
                        downChargePx = 0;
                        if (stage) setStageCharge(stage, 0);
                    }
                }
                if (decayRaf !== null) cancelAnimationFrame(decayRaf);
                decayRaf = requestAnimationFrame(tick);
            }, 210);
        }

        function cancelActiveScroll() {
            if (activeRaf !== null) {
                cancelAnimationFrame(activeRaf);
                activeRaf = null;
            }
            if (cooldownTimer !== null) {
                clearTimeout(cooldownTimer);
                cooldownTimer = null;
            }
            clearTimeout(alignTimer);
            isSnapping = false;
        }

        function detectCurrentBlock() {
            const release = stages.at(-1);
            if (release && release.el.getBoundingClientRect().top <= 16) {
                return release.index;
            }
            let best = 0;
            let bestDist = Infinity;
            for (const stage of stages) {
                const dist = Math.abs(stage.el.getBoundingClientRect().top);
                if (dist < bestDist) {
                    bestDist = dist;
                    best = stage.index;
                }
            }
            return best;
        }

        function syncBackTop() {
            if (!backTopBtn) return;
            const visible = desktopMotion() ? currentIndex > 0 : scrollY > innerHeight * 0.45;
            backTopBtn.classList.toggle('is-visible', visible);
        }

        function goToBlock(targetIndex, { direction = 1, duration = 640, cooldownMs = 280, onArrive } = {}) {
            const clamped = Math.max(0, Math.min(stages.length - 1, targetIndex));
            const target = stages[clamped];
            if (!target) return;

            cancelActiveScroll();
            resetAccumulators();

            const pane = paneFor(target.kind);
            if (pane) {
                pane.scrollTop = direction < 0 ? pane.scrollHeight : 0;
                pane.dispatchEvent(new Event('scroll'));
            }

            const destY = getBlockTop(target);
            const startY = scrollY;
            const delta = destY - startY;

            currentIndex = clamped;
            syncBackTop();
            lockDir = direction;
            lockUntil = performance.now() + duration + cooldownMs;

            if (Math.abs(delta) < 2 || motion.matches) {
                scrollTo({ top: destY, behavior: 'instant' });
                if (onArrive) onArrive();
                return;
            }

            isSnapping = true;
            const startTime = performance.now();
            const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

            function step(now) {
                const progress = clamp((now - startTime) / duration);
                scrollTo({ top: Math.round(startY + delta * easeInOutCubic(progress)), behavior: 'instant' });
                if (progress < 1) {
                    activeRaf = requestAnimationFrame(step);
                } else {
                    activeRaf = null;
                    cooldownTimer = setTimeout(() => {
                        cooldownTimer = null;
                        isSnapping = false;
                        if (onArrive) onArrive();
                    }, cooldownMs);
                }
            }
            activeRaf = requestAnimationFrame(step);
        }

        function blocked() {
            return !desktopMotion() || document.hidden || window.visualViewport?.scale > 1 ||
                Boolean(document.querySelector('dialog[open], .home-nav-links.is-open'));
        }

        function syncMotionMode() {
            const active = desktopMotion();
            for (const stage of stages) {
                const isLocked = lockedKinds.has(stage.kind);
                stage.el.classList.toggle('home-scroll-motion', active && isLocked);
                if (!active) {
                    stage.el.style.removeProperty('--snap-charge');
                    stage.cueEl?.classList.remove('is-charging');
                }
            }
            if (active) {
                currentIndex = detectCurrentBlock();
            } else {
                cancelActiveScroll();
                resetAccumulators();
            }
            syncBackTop();
        }

        backTopBtn?.addEventListener('click', () => {
            if (desktopMotion()) {
                goToBlock(0, { direction: -1, duration: 680 });
            } else {
                scrollTo({ top: 0, behavior: motion.matches ? 'instant' : 'smooth' });
            }
        });

        // Clicking any in-page anchor link navigates cleanly to the exact block or internal offset
        document.addEventListener('click', event => {
            const link = event.target.closest('a[href^="#"]');
            if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            if (!desktopMotion()) return;
            const id = link.getAttribute('href').slice(1);
            const target = id && byId(id);
            if (!target) return;

            // Targets inside internal scroll panes (#about-scroll-pane / #gallery-scroll-pane)
            for (const [kind, pane] of [['about', aboutPane], ['gallery', galleryPane]]) {
                if (pane && pane.contains(target)) {
                    event.preventDefault();
                    const hostStage = stages.find(s => s.kind === kind);
                    const scrollToTarget = () => {
                        const top = id === 'about-focus'
                            ? 0
                            : Math.max(0, Math.round(pane.scrollTop + target.getBoundingClientRect().top - pane.getBoundingClientRect().top - 16));
                        pane.scrollTo({ top, behavior: 'smooth' });
                    };
                    if (currentIndex === hostStage.index) {
                        scrollToTarget();
                    } else {
                        goToBlock(hostStage.index, { direction: hostStage.index >= currentIndex ? 1 : -1, onArrive: scrollToTarget });
                    }
                    return;
                }
            }

            // Direct block jump (navbar, scroll cues, pillar links, CTA buttons)
            const stage = stages.find(s => s.el === target);
            if (stage) {
                event.preventDefault();
                const dir = stage.index >= currentIndex ? 1 : -1;
                goToBlock(stage.index, { direction: dir });
                return;
            }

            // Targets inside the released zone (#contact -> footer)
            const release = stages.at(-1);
            if (release && release.kind === 'release' && release.el.contains(target)) {
                cancelActiveScroll();
                resetAccumulators();
                currentIndex = release.index;
                syncBackTop();
            }
        });

        // Scroll an internal pane if it has room; returns true if consumed internally
        function tryInternalScroll(pane, dy) {
            if (!pane) return false;
            const maxScroll = pane.scrollHeight - pane.clientHeight;
            if (maxScroll <= 2) return false;
            if (dy > 0 && pane.scrollTop < maxScroll - 2) {
                pane.scrollTop = Math.min(maxScroll, pane.scrollTop + dy);
                return true;
            }
            if (dy < 0 && pane.scrollTop > 2) {
                pane.scrollTop = Math.max(0, pane.scrollTop + dy);
                return true;
            }
            return false;
        }

        // Keyboard pagination (Space / Shift+Space / PageDown / PageUp / Home / End) stays aligned to blocks & internal panes
        addEventListener('keydown', event => {
            if (blocked() || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
            const target = event.target;
            if (target?.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]')) return;

            const isSpace = event.key === ' ' || event.code === 'Space';
            if (isSpace && target?.closest?.('button, a, summary, [role="button"]')) return;

            if (event.key === 'Home') {
                event.preventDefault();
                goToBlock(0, { direction: -1 });
                return;
            }
            if (event.key === 'End') {
                event.preventDefault();
                cancelActiveScroll();
                resetAccumulators();
                const release = stages.at(-1);
                if (release) currentIndex = release.index;
                syncBackTop();
                scrollTo({ top: document.documentElement.scrollHeight, behavior: motion.matches ? 'instant' : 'smooth' });
                return;
            }

            const forward = (isSpace && !event.shiftKey) || event.key === 'PageDown';
            const backward = (isSpace && event.shiftKey) || event.key === 'PageUp';
            if (!forward && !backward) return;

            if (isSnapping) {
                event.preventDefault();
                return;
            }

            currentIndex = detectCurrentBlock();
            const stage = stages[currentIndex];
            if (!stage) return;

            if (stage.kind === 'release') {
                if (forward) return;
                if (scrollY > getBlockTop(stage) + 3) return;
                event.preventDefault();
                goToBlock(currentIndex - 1, { direction: -1 });
                return;
            }

            event.preventDefault();
            const expectedTop = getBlockTop(stage);
            if (Math.abs(scrollY - expectedTop) > 2) {
                scrollTo({ top: expectedTop, behavior: 'instant' });
            }

            const pane = paneFor(stage.kind);
            if (pane) {
                const maxScroll = pane.scrollHeight - pane.clientHeight;
                const stepPx = Math.max(180, Math.round(pane.clientHeight * 0.78));
                if (forward && maxScroll > 2 && pane.scrollTop < maxScroll - 2) {
                    pane.scrollTo({ top: Math.min(maxScroll, pane.scrollTop + stepPx), behavior: 'smooth' });
                    return;
                }
                if (backward && pane.scrollTop > 2) {
                    pane.scrollTo({ top: Math.max(0, pane.scrollTop - stepPx), behavior: 'smooth' });
                    return;
                }
            }

            if (forward && currentIndex < stages.length - 1) {
                goToBlock(currentIndex + 1, { direction: 1 });
            } else if (backward && currentIndex > 0) {
                goToBlock(currentIndex - 1, { direction: -1 });
            }
        });

        // Core Wheel Controller: 100% locked outer frames on Blocks 1-8, free scroll on #contact -> footer
        addEventListener('wheel', event => {
            if (blocked()) return;
            if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;

            const dy = event.deltaMode === 1 ? event.deltaY * 32 : event.deltaMode === 2 ? event.deltaY * innerHeight : event.deltaY;
            if (Math.abs(dy) < 0.5) return;
            const dir = dy > 0 ? 1 : -1;
            const now = performance.now();

            if (isSnapping) {
                event.preventDefault();
                return;
            }

            currentIndex = detectCurrentBlock();
            const stage = stages[currentIndex];
            if (!stage) return;

            // Final block (#contact -> footer): RELEASED normal scroll!
            if (stage.kind === 'release') {
                const contactTop = getBlockTop(stage);
                if (dir > 0 || scrollY > contactTop + 3) {
                    upChargePx = 0;
                    return;
                }
                event.preventDefault();
                if (now < lockUntil && dir === lockDir) return;
                upChargePx += Math.min(Math.abs(dy), 85);
                if (upChargePx >= UP_THRESHOLD) {
                    goToBlock(currentIndex - 1, { direction: -1 });
                } else {
                    startElasticDecay(stage);
                }
                return;
            }

            // Locked blocks: Lock outer window.scrollY completely — ZERO outer micro-scroll!
            event.preventDefault();

            if (dir !== lockDir) {
                lockUntil = 0;
            }
            if (now < lockUntil && dir === lockDir) {
                return;
            }

            clearTimeout(decayTimer);
            if (decayRaf !== null) {
                cancelAnimationFrame(decayRaf);
                decayRaf = null;
            }

            const expectedTop = getBlockTop(stage);
            if (Math.abs(scrollY - expectedTop) > 2) {
                scrollTo({ top: expectedTop, behavior: 'instant' });
            }

            // ── Internal-Scroll Locked Blocks (#about, #projects, #gallery) ──
            const pane = paneFor(stage.kind);
            if (pane) {
                if (tryInternalScroll(pane, dy)) {
                    downChargePx = 0;
                    upChargePx = 0;
                    setStageCharge(stage, 0);
                    return;
                }
                if (dir > 0) {
                    upChargePx = 0;
                    downChargePx = Math.min(CHARGE_THRESHOLD, downChargePx + Math.min(dy, 85));
                    setStageCharge(stage, downChargePx / CHARGE_THRESHOLD);
                    if (downChargePx >= CHARGE_THRESHOLD) {
                        goToBlock(currentIndex + 1, { direction: 1 });
                    } else {
                        startElasticDecay(stage);
                    }
                } else {
                    downChargePx = 0;
                    setStageCharge(stage, 0);
                    upChargePx += Math.min(Math.abs(dy), 85);
                    if (upChargePx >= UP_THRESHOLD) {
                        goToBlock(currentIndex - 1, { direction: -1 });
                    } else {
                        startElasticDecay(stage);
                    }
                }
                return;
            }

            // ── Single-Screen Pinned Blocks (#home, #overview, #pillars, #bridge-*) ──
            if (dir > 0) {
                upChargePx = 0;
                if (currentIndex < stages.length - 1) {
                    downChargePx = Math.min(CHARGE_THRESHOLD, downChargePx + Math.min(dy, 85));
                    setStageCharge(stage, downChargePx / CHARGE_THRESHOLD);
                    if (downChargePx >= CHARGE_THRESHOLD) {
                        goToBlock(currentIndex + 1, { direction: 1 });
                    } else {
                        startElasticDecay(stage);
                    }
                }
            } else {
                downChargePx = 0;
                setStageCharge(stage, 0);
                if (currentIndex > 0) {
                    upChargePx += Math.min(Math.abs(dy), 85);
                    if (upChargePx >= UP_THRESHOLD) {
                        goToBlock(currentIndex - 1, { direction: -1 });
                    } else {
                        startElasticDecay(stage);
                    }
                }
            }
        }, { passive: false });

        addEventListener('scroll', () => {
            if (!isSnapping && desktopMotion()) {
                currentIndex = detectCurrentBlock();
                clearTimeout(alignTimer);
                const stage = stages[currentIndex];
                const release = stages.at(-1);
                if (stage && stage.kind !== 'release' && release && scrollY < getBlockTop(release) - 16) {
                    const expectedTop = getBlockTop(stage);
                    if (Math.abs(scrollY - expectedTop) > 4) {
                        alignTimer = setTimeout(() => {
                            if (isSnapping || blocked()) return;
                            const nearest = detectCurrentBlock();
                            const nearestStage = stages[nearest];
                            if (nearestStage && nearestStage.kind !== 'release' && Math.abs(scrollY - getBlockTop(nearestStage)) > 4) {
                                goToBlock(nearest, { direction: 1, duration: 280, cooldownMs: 120 });
                            }
                        }, 180);
                    }
                }
            }
            syncBackTop();
        }, { passive: true });
        addEventListener('resize', syncMotionMode);
        addEventListener('pageshow', syncMotionMode);
        desktopQuery.addEventListener('change', syncMotionMode);
        motion.addEventListener('change', syncMotionMode);
        syncMotionMode();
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

    // The index reuses the original cover links. On touch screens, short windows
    // and in the grid, each image stays with its title and disclosure.
    function initProjectLayout(main, projects) {
        const section = byId('projects');
        const scrollPane = byId('projects-scroll-pane');
        const frames = main.querySelector('.project-frames');
        const modes = [...section.querySelectorAll('[data-project-layout]')];
        const wide = matchMedia('(min-width: 960px) and (min-height: 580px) and (hover: hover)');
        const items = projects.map(card => {
            const titleLink = card.querySelector('h4 a');
            const award = card.querySelector('.home-award-link');
            return {
                card,
                cover: card.querySelector('.home-project-media'),
                title: titleLink.firstChild.textContent.trim(),
                href: titleLink.getAttribute('href'),
                cat: card.querySelector('.home-project-cat')?.textContent.trim() || '',
                stack: card.querySelector('.home-project-stack')?.textContent.trim() || '',
                desc: card.querySelector('.project-briefing p')?.textContent.trim() || '',
                awardHref: award?.getAttribute('href') || '',
                awardText: award?.firstChild?.textContent?.trim() || ''
            };
        });
        const posEl = main.querySelector('.project-position');
        const nameEl = main.querySelector('.project-current-name');
        const catEl = main.querySelector('.project-exhibit-cat');
        const descEl = main.querySelector('.project-exhibit-desc');
        const stackEl = main.querySelector('.project-exhibit-stack');
        const linkEl = main.querySelector('.project-exhibit-link');
        const awardEl = main.querySelector('.project-exhibit-award');
        let showing = [], active, frame, observer;
        const number = n => String(n).padStart(2, '0');
        function highlight(item) {
            if (active === item) return;
            active?.card.classList.remove('is-previewed');
            active?.cover.classList.remove('is-previewed');
            active = item;
            if (!item) return;
            item.card.classList.add('is-previewed');
            item.cover.classList.add('is-previewed');
            const ordinal = showing.indexOf(item) + 1;
            if (posEl) posEl.textContent = number(ordinal);
            if (nameEl) nameEl.textContent = item.title;
            if (catEl) catEl.textContent = item.cat;
            if (descEl) descEl.textContent = item.desc;
            if (stackEl) stackEl.textContent = item.stack;
            if (linkEl && item.href) linkEl.setAttribute('href', item.href);
            if (awardEl) {
                if (item.awardHref && item.awardText) {
                    awardEl.hidden = false;
                    awardEl.setAttribute('href', item.awardHref);
                    awardEl.textContent = item.awardText + ' ';
                    const arrow = document.createElement('span');
                    arrow.setAttribute('aria-hidden', 'true');
                    arrow.textContent = '↗';
                    awardEl.append(arrow);
                } else {
                    awardEl.hidden = true;
                }
            }
            main.style.setProperty('--work-progress', ordinal / showing.length);
        }
        function track() {
            frame = 0;
            if (!showing.length) return;
            const locked = section.classList.contains('home-scroll-motion') && scrollPane;
            const focused = showing.find(({card}) => card.querySelector(':focus-visible'));
            if (locked) {
                if (scrollPane.scrollTop <= 6) {
                    highlight(focused || showing[0]);
                    return;
                }
                const paneRect = scrollPane.getBoundingClientRect();
                const line = paneRect.top + Math.min(24, paneRect.height * 0.05);
                highlight(focused || showing.find(({card}) => card.getBoundingClientRect().bottom > line) || showing.at(-1));
                return;
            }
            const rect = main.getBoundingClientRect();
            if (rect.top >= innerHeight || rect.bottom <= 0) return;
            const line = innerHeight * .4;
            highlight(focused || showing.find(({card}) => card.getBoundingClientRect().bottom > line) || showing.at(-1));
        }
        function queue() {
            if (showing.length && !frame) frame = requestAnimationFrame(track);
        }
        // Scrollama's sticky-side pattern, adapted to rows of different heights.
        function watchRows() {
            observer?.disconnect();
            if (!showing.length) return;
            if (window.IntersectionObserver && !section.classList.contains('home-scroll-motion')) {
                const top = Math.round(innerHeight * .4);
                const bottom = innerHeight - top - 2;
                observer = new IntersectionObserver(queue, {rootMargin: `-${top}px 0px -${bottom}px`});
                showing.forEach(item => observer.observe(item.card));
            }
            queue();
        }
        function refresh() {
            const paired = wide.matches && view.layout === 'index' && !main.hidden;
            const changed = main.classList.contains('has-exhibit') !== paired;
            main.classList.toggle('has-exhibit', paired);
            highlight(null);
            if (changed) {
                for (const {cover, card} of items) {
                    if (paired) frames.append(cover);
                    else card.prepend(cover);
                }
            }
            showing = paired ? items.filter(({card}) => !card.hidden) : [];
            main.querySelector('.project-total').textContent = number(showing.length);
            highlight(showing[0]);
            watchRows();
        }
        function select(layout) {
            view.layout = layout;
            section.dataset.layout = layout;
            for (const button of modes) {
                button.setAttribute('aria-pressed', String(button.dataset.projectLayout === layout));
            }
            refresh();
        }
        for (const button of modes) {
            button.addEventListener('click', () => select(button.dataset.projectLayout));
        }
        for (const item of items) {
            const preview = () => {
                if (showing.includes(item)) highlight(item);
            };
            item.card.addEventListener('pointermove', preview, {passive: true});
            item.card.addEventListener('focusin', preview);
        }
        scrollPane?.addEventListener('scroll', queue, {passive: true});
        wide.addEventListener('change', refresh);
        if (!window.IntersectionObserver) addEventListener('scroll', queue, {passive: true});
        addEventListener('resize', watchRows);
        addEventListener('pageshow', queue);
        select(saved?.layout === 'grid' ? 'grid' : 'index');
        return refresh;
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
        const refreshLayout = initProjectLayout(main, projects);
        // Measure actual translated button widths. A native selector makes even
        // the last category visible without horizontal scrolling or clipped text.
        const rail = tabs[0].parentElement;
        const picker = document.createElement('label');
        const selectedName = document.createElement('span');
        const select = document.createElement('select');
        picker.className = 'project-picker';
        selectedName.setAttribute('aria-hidden', 'true');
        select.setAttribute('aria-label', rail.getAttribute('aria-label'));
        for (const tab of tabs) select.add(new Option(tab.textContent, tab.dataset.projectTab));
        picker.append(selectedName, select);
        rail.after(picker);
        function measure() {
            const compact = rail.scrollWidth > rail.clientWidth + 1;
            rail.classList.toggle('is-compact', compact);
            picker.hidden = !compact;
        }
        if (window.ResizeObserver) new ResizeObserver(measure).observe(rail);
        else addEventListener('resize', measure);
        document.fonts.ready.then(measure);
        const labels = {
            zh: {
                featured: '当前展示 6 项代表作品，可切换全部 14 项主要项目与 11 项课程创作',
                main: n => `当前展示全部 ${n} 个主要项目`,
                filtered: n => `当前筛选显示 ${n} 个主要项目`,
                archive: `当前展示 ${archiveCount} 项课程项目与个人创作`,
                all: `当前展示全部 ${projects.length + archiveCount} 个项目（${projects.length} 主要项目 · ${archiveCount} 课程与创作）`,
                more: '查看全部 25 个项目',
                less: '收起至精选代表 (6)'
            },
            en: {
                featured: '6 featured works · 14 main projects · 11 other projects',
                main: n => `Showing all ${n} main projects`,
                filtered: n => `${n} projects in this category`,
                archive: `Showing ${archiveCount} other projects`,
                all: `Showing all ${projects.length + archiveCount} projects (${projects.length} main · ${archiveCount} other)`,
                more: 'View all 25 projects',
                less: 'Back to featured (6)'
            },
            fr: {
                featured: '6 projets sélectionnés · 14 principaux · 11 autres',
                main: n => `Les ${n} projets principaux`,
                filtered: n => `${n} projets dans cette catégorie`,
                archive: `${archiveCount} autres projets`,
                all: `Les ${projects.length + archiveCount} projets (${projects.length} principaux · ${archiveCount} autres)`,
                more: 'Voir les 25 projets',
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
                featured: labels.featured,
                archive: labels.archive,
                'all-main': labels.main(visible),
                all: labels.all
            };
            status.textContent = messages[tab] || labels.filtered(visible);
            const scrollPane = byId('projects-scroll-pane');
            if (scrollPane && byId('projects').classList.contains('home-scroll-motion')) scrollPane.scrollTop = 0;
            refreshLayout();
            select.value = tab;
            selectedName.textContent = select.selectedOptions[0]?.text || '';
            if (animate) {
                const group = main.hidden ? archive : list;
                group.getAnimations().forEach(effect => effect.cancel());
                group.animate([{opacity: .55, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}],
                    { duration: 210, easing: 'cubic-bezier(.22,1,.36,1)' });
            }
            updateDescriptions();
            more.setAttribute('aria-expanded', String(all));
            more.firstChild.textContent = (all ? labels.less : labels.more) + ' ';
            more.lastElementChild.textContent = all ? '↑' : '→';
        }

        select.addEventListener('change', () => apply(select.value));
        tabs.forEach(button => button.addEventListener('click', () => apply(button.dataset.projectTab)));
        more.addEventListener('click', () => {
            const collapse = more.getAttribute('aria-expanded') === 'true';
            apply(collapse ? 'featured' : 'all');
            (picker.hidden ? tabs.find(button => button.dataset.projectTab === lastTab) : select).focus({preventScroll: true});
            if (!byId('projects').classList.contains('home-scroll-motion')) {
                byId('projects').scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' });
            }
        });
        apply(tabs.some(button => button.dataset.projectTab === saved?.tab) ? saved.tab : 'all');
        measure();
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
        selectCollection(saved?.album === 'journeys' ? 'journeys' : 'selected', false);
        schedule();
    }

    if (saved?.open) {
        document.querySelectorAll('details').forEach((item, i) => { item.open = saved.open.includes(i); });
    }
    for (const init of [
        initBlockChoreography,
        initDisclosures,
        initProjectTabs,
        initGallery,
        () => initSectionLinks('.home-nav-links a', true),
        () => initSectionLinks('.home-subnav a'),
        alignInitialSection
    ]) {
        try { init(); } catch (err) { console.error(err); }
    }
    document.body.classList.add('home-ready');
})();
