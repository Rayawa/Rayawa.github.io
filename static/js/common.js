function initParticles() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (typeof particlesJS === 'undefined') return;
    var el = document.getElementById('particles-js');
    if (!el) return;
    // Draw in the theme's final colour. Filtering a viewport-sized canvas on each frame
    // is particularly expensive while scrolling under a fixed navigation bar.
    var color = window.getComputedStyle && window.getComputedStyle(el).getPropertyValue('--particle-color').trim();
    color = color || '#6366f1';
    var isMobile = window.innerWidth <= 900;
    particlesJS('particles-js', {
        particles: {
            number: { value: isMobile ? 35 : 72, density: { enable: true, value_area: isMobile ? 600 : 950 } },
            color: { value: color },
            shape: { type: 'circle' },
            opacity: { value: 0.42, random: true },
            size: { value: 3.2, random: true },
            line_linked: {
                enable: true,
                distance: isMobile ? 110 : 140,
                color: color,
                opacity: 0.15,
                width: 1,
            },
            move: {
                enable: true,
                speed: isMobile ? 2.5 : 3.5,
                direction: 'none',
                random: true,
                straight: false,
                out_mode: 'out',
                bounce: false,
            },
        },
        interactivity: {
            detect_on: 'canvas',
            events: {
                onhover: { enable: true, mode: 'grab' },
                onclick: { enable: true, mode: 'push' },
            },
            modes: {
                grab: {
                    distance: 210,
                    line_linked: { opacity: 0.45 },
                },
            },
        },
    });
}

function initParticleMagnetEffect() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (window.__particleMagnetActive) return;
    window.__particleMagnetActive = true;
    var maxRetry = 30;
    var retry = 0;

    function boot() {
        if (!window.pJSDom || !window.pJSDom.length) return false;
        var instance = window.pJSDom[0] && window.pJSDom[0].pJS;
        if (!instance || !instance.particles || !instance.particles.array || !instance.canvas || !instance.canvas.el) {
            return false;
        }

        var particles = instance.particles.array;
        var canvasEl = instance.canvas.el;
        var pointer = { x: 0, y: 0, active: false };
        var radius = 236;
        var strength = 0.0006;
        var damping = 0.994;
        var maxSpeed = 2.0;
        var sparseRadius = 96;
        var sparseThreshold = 1;
        var minParticles = 40;
        var magneticPower = 0;
        var frame = 0;
        var lastTime = 0;
        var TARGET_FRAME_TIME = 16.67;
        var isMobile = window.innerWidth <= 900;
        var frameSkip = isMobile ? 2 : 1;
        var slowStreak = 0;
        var animationFrame;
        var running = true;

        function getOpacityValue(p) {
            if (p && p.opacity && typeof p.opacity.value === 'number') return p.opacity.value;
            if (p && typeof p.opacity === 'number') return p.opacity;
            return 0.5;
        }

        function setOpacityValue(p, value) {
            var next = Math.max(0, Math.min(1, value));
            if (p && p.opacity && typeof p.opacity.value === 'number') {
                p.opacity.value = next;
                return;
            }
            if (p) p.opacity = next;
        }

        function spawnParticleAt(x, y) {
            if (!instance.fn || !instance.fn.modes || typeof instance.fn.modes.pushParticles !== 'function') return;
            instance.fn.modes.pushParticles(1, { pos_x: x, pos_y: y });
            var p = particles[particles.length - 1];
            if (!p) return;
            p.__generated = true;
            p.__fadeIn = true;
            p.__ttl = 520 + Math.floor(Math.random() * 520);
            p.__fadeOut = false;
            p.vx = (Math.random() - 0.5) * 0.8;
            p.vy = (Math.random() - 0.5) * 0.8;
            setOpacityValue(p, 0.04);
        }

        function countParticlesNear(x, y, r) {
            var count = 0;
            var rSq = r * r;
            for (var i = 0; i < particles.length; i += 1) {
                var p = particles[i];
                var dx = p.x - x;
                var dy = p.y - y;
                if (dx * dx + dy * dy <= rSq) count += 1;
            }
            return count;
        }

        function maintainSparseRegions() {
            var width = instance.canvas.w || canvasEl.width || window.innerWidth;
            var height = instance.canvas.h || canvasEl.height || window.innerHeight;
            for (var i = 0; i < 2; i += 1) {
                var x = Math.random() * width;
                var y = Math.random() * height;
                if (countParticlesNear(x, y, sparseRadius) <= sparseThreshold) {
                    spawnParticleAt(x, y);
                }
            }
            if (particles.length > minParticles && Math.random() < 0.1) {
                var idx = Math.floor(Math.random() * particles.length);
                var p = particles[idx];
                if (p && !p.__fadeOut && !p.__fadeIn) {
                    p.__fadeOut = true;
                }
            }
        }

        function setPointer(clientX, clientY) {
            if (!running) return;
            var rect = canvasEl.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;
            if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
                pointer.active = false;
                return;
            }
            var pxWidth = instance.canvas.w || canvasEl.width || rect.width;
            var pxHeight = instance.canvas.h || canvasEl.height || rect.height;
            var scaleX = pxWidth / rect.width;
            var scaleY = pxHeight / rect.height;
            pointer.x = (clientX - rect.left) * scaleX;
            pointer.y = (clientY - rect.top) * scaleY;
            pointer.active = true;
        }

        window.addEventListener('pointermove', function(e) { setPointer(e.clientX, e.clientY); }, { passive: true });
        window.addEventListener('touchmove', function(e) { var t = e.touches && e.touches[0]; if (t) setPointer(t.clientX, t.clientY); }, { passive: true });
        window.addEventListener('pointerleave', function() { pointer.active = false; }, { passive: true });
        window.addEventListener('touchend', function() { pointer.active = false; }, { passive: true });

        function tick(timestamp) {
            if (!lastTime) lastTime = timestamp;
            var elapsed = timestamp - lastTime;
            lastTime = timestamp;

            // 自适应帧跳过：连续慢帧则加重跳过
            if (elapsed > 42) slowStreak = Math.min(slowStreak + 2, 8);
            else if (elapsed > 28) slowStreak = Math.min(slowStreak + 1, 8);
            else slowStreak = Math.max(slowStreak - 1, 0);
            frameSkip = slowStreak >= 5 ? 3 : slowStreak >= 2 ? 2 : (isMobile ? 2 : 1);

            frame += 1;
            if (frame % frameSkip !== 0) {
                animationFrame = requestAnimationFrame(tick);
                return;
            }

            var deltaTime = Math.min(Math.max(elapsed / TARGET_FRAME_TIME, 0.1), 3.0);
            magneticPower += pointer.active
                ? (1 - magneticPower) * 0.06 * deltaTime
                : (0 - magneticPower) * 0.012 * deltaTime;

            if (magneticPower > 0.001 && particles.length) {
                for (var i = 0; i < particles.length; i += 1) {
                    var p = particles[i];
                    var dx = pointer.x - p.x;
                    var dy = pointer.y - p.y;
                    var distSq = dx * dx + dy * dy;
                    if (distSq <= 1) continue;
                    var dist = Math.sqrt(distSq);
                    if (dist > radius) continue;
                    var normalized = 1 - dist / radius;
                    var pull = normalized * normalized * strength * magneticPower * deltaTime;
                    p.vx += dx * pull;
                    p.vy += dy * pull;
                    var speed = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
                    if (speed > maxSpeed) {
                        var scale = maxSpeed / speed;
                        p.vx *= scale;
                        p.vy *= scale;
                    }
                }
            }

            for (var j = particles.length - 1; j >= 0; j -= 1) {
                var pp = particles[j];
                if (typeof pp.vx !== 'number') pp.vx = 0;
                if (typeof pp.vy !== 'number') pp.vy = 0;
                var dampFactor = Math.pow(damping, deltaTime);
                pp.vx *= dampFactor;
                pp.vy *= dampFactor;

                if (pp.__generated && typeof pp.__ttl === 'number') {
                    pp.__ttl -= 1 * deltaTime;
                    if (pp.__ttl <= 0) pp.__fadeOut = true;
                }

                if (pp.__fadeIn) {
                    var next = getOpacityValue(pp) + 0.011 * deltaTime;
                    setOpacityValue(pp, next);
                    if (next >= 0.5) pp.__fadeIn = false;
                }

                if (pp.__fadeOut) {
                    var nextVal = getOpacityValue(pp) - 0.004 * deltaTime;
                    if (nextVal <= 0.008) {
                        particles.splice(j, 1);
                        continue;
                    }
                    setOpacityValue(pp, nextVal);
                }
            }

            if (frame % 12 === 0) {
                maintainSparseRegions();
            }

            animationFrame = requestAnimationFrame(tick);
        }

        tick(0);
        return function (enabled) {
            running = enabled;
            if (enabled) {
                lastTime = 0;
                animationFrame = requestAnimationFrame(tick);
            } else {
                pointer.active = false;
                cancelAnimationFrame(animationFrame);
            }
        };
    }

    var control = boot();
    if (control) return control;
    var timer = setInterval(function() {
        retry += 1;
        if (boot() || retry >= maxRetry) {
            clearInterval(timer);
        }
    }, 120);
}

// Pause all three frame loops together. Reuse the original canvas and listeners
// on resume so changing an OS preference never doubles the particle count.
function initParticleMotion(startFollow, regions) {
    if (!document.getElementById('particles-js') || typeof particlesJS === 'undefined') return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    // The homepage photographs cover the canvas completely. Only draw while
    // a translucent section is in view, including on an initial deep link.
    const visible = regions?.length && window.IntersectionObserver ? new Set() : null;
    let engine, magnet, follow;
    let running = false;
    function update() {
        const enable = !motion.matches && !document.hidden && (!visible || visible.size > 0);
        if (running === enable) return;
        running = enable;
        if (!engine) {
            initParticles();
            engine = window.pJSDom?.[0]?.pJS;
            if (!engine) return;
            magnet = initParticleMagnetEffect();
            follow = startFollow?.();
            return;
        }
        if (enable) engine.fn.vendors.draw();
        else cancelAnimationFrame(engine.fn.drawAnimFrame);
        magnet?.(enable);
        follow?.(enable);
    }
    motion.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    if (visible) {
        const observer = new IntersectionObserver(entries => {
            for (const {target, isIntersecting} of entries) {
                if (isIntersecting) visible.add(target);
                else visible.delete(target);
            }
            update();
        }, {rootMargin: '-2px 0px'}); // Adjacent sections touch at a snapped edge.
        regions.forEach(region => observer.observe(region));
    } else {
        // Let the browser lay out the page before the canvas reads its size.
        requestAnimationFrame(() => setTimeout(update, 0));
    }
}

function scrollToTop() {
    const button = document.getElementById('home-menu-button');
    const links = document.getElementById('home-nav-links');
    const overlay = document.getElementById('home-menu-overlay');
    if (links?.classList.contains('is-open')) {
        button?.setAttribute('aria-expanded', 'false');
        links.classList.remove('is-open');
        overlay?.classList.remove('is-visible');
    }
    document.querySelector('main')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
}

function initNavbarScroll() {
    const nav = document.getElementById('navbar');
    if (!nav) return;
    const line = document.createElement('span');
    line.className = 'reading-progress';
    line.setAttribute('aria-hidden', 'true');
    nav.append(line);
    const top = document.getElementById('homeBackTop');
    const ring = top?.querySelector('.fab-progress-bar');
    const home = document.body.classList.contains('is-homepage');
    const thumb = home && document.createElement('div');
    const short = matchMedia('(max-height: 520px)');
    const canHide = !document.querySelector('.pe-toc, .md-page');
    let last;
    let frame = 0;
    let end = 0;
    let thumbTravel = 0;

    // Keep mouse dragging on full-bleed pages. The document still owns scrolling.
    if (thumb) {
        thumb.className = 'home-scroll-thumb';
        thumb.setAttribute('aria-hidden', 'true');
        document.body.append(thumb);
        let offset, hide;
        thumb.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            offset = event.clientY - thumb.getBoundingClientRect().top;
            thumb.setPointerCapture(event.pointerId);
        });
        thumb.addEventListener('pointermove', event => {
            if (!thumb.hasPointerCapture(event.pointerId)) return;
            if (thumbTravel > 0) scrollTo({ top: (event.clientY - offset) * end / thumbTravel, behavior: 'instant' });
        });
        addEventListener('scroll', () => {
            thumb.classList.add('is-scrolling');
            clearTimeout(hide);
            hide = setTimeout(() => thumb.classList.remove('is-scrolling'), 700);
        }, { passive: true });
    }

    function paint() {
        frame = 0;
        const y = Math.max(0, Math.min(scrollY, end));
        last ??= y;
        const progress = end ? y / end : 0;
        nav.classList.toggle('scrolled', y > 50);
        nav.classList.toggle('can-top', y > 0);
        line.style.transform = `scaleX(${progress})`;
        if (thumb) thumb.style.transform = `translateY(${thumbTravel * progress}px)`;
        if (top) {
            const hidden = y <= (home ? innerHeight * .75 : 260);
            if (top.inert !== hidden) {
                top.inert = hidden;
                top.classList.toggle('is-hidden', hidden);
            }
            if (!hidden) ring.style.strokeDashoffset = 100 * (1 - progress);
        }
        // Free vertical space in landscape. Keep a sticky chapter index anchored.
        if (canHide && short.matches && !prefersReducedMotion() && y > 120 && y < end - 12) {
            if (y - last > 52 || last - y > 8) {
                nav.classList.toggle('is-reading', y > last);
                last = y;
            }
        } else {
            nav.classList.remove('is-reading');
            last = y;
        }
    }
    function schedule() {
        if (!frame) frame = requestAnimationFrame(paint);
    }
    function measure() {
        end = Math.max(0, document.documentElement.scrollHeight - innerHeight);
        if (thumb) {
            const height = Math.max(32, innerHeight * innerHeight / (end + innerHeight));
            thumb.style.height = height + 'px';
            thumbTravel = innerHeight - height;
        }
        schedule();
    }
    if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
    else requestAnimationFrame(measure);
    addEventListener('resize', measure);
    addEventListener('pageshow', event => {
        if (event.persisted) measure();
    });
    addEventListener('scroll', schedule, { passive: true });
    nav.addEventListener('focusin', () => nav.classList.remove('is-reading'));
    nav.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey) return;
        if (scrollY <= 0) return;
        if (event.target.closest('a, button, input, select, textarea, [role="button"], #home-nav-links.is-open, .home-languages')) return;
        scrollToTop();
    });
}

function initMobileMenu() {
    const button = document.getElementById('home-menu-button');
    const links = document.getElementById('home-nav-links');
    const overlay = document.getElementById('home-menu-overlay');
    if (!button || !links || !overlay) return;
    const compact = matchMedia('(max-width: 800px)');
    const languages = document.querySelector('.home-languages');
    const item = links.querySelector('.mobile-tools');
    const tools = item?.querySelector('.fab-tools');

    function setOpen(open) {
        button.setAttribute('aria-expanded', String(open));
        links.classList.toggle('is-open', open);
        overlay.classList.toggle('is-visible', open);
        if (open) links.scrollTop = 0;
    }

    // Keep the tab order in sync with the visible order, including after rotation.
    function arrange() {
        const active = document.activeElement;
        setOpen(false);
        if (compact.matches) button.before(languages);
        else links.after(languages);
        if (tools) {
            item.hidden = !compact.matches;
            (compact.matches ? item : document.body).append(tools);
        }
        if (compact.matches && links.contains(active)) button.focus({ preventScroll: true });
        else if (languages.contains(active) || tools?.contains(active)) active.focus({ preventScroll: true });
    }

    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    button.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown' || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        event.preventDefault();
        setOpen(true);
        links.querySelector('a').focus();
    });
    links.addEventListener('click', event => {
        if (compact.matches && event.target.closest('a, button')) setOpen(false);
    });
    overlay.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', event => {
        if (!event.defaultPrevented && event.key === 'Escape' && links.classList.contains('is-open')) {
            setOpen(false);
            button.focus({ preventScroll: true });
        }
    });
    document.addEventListener('focusin', event => {
        if (links.classList.contains('is-open') && !links.contains(event.target) && event.target !== button) setOpen(false);
    });
    compact.addEventListener('change', arrange);
    window.addEventListener('pageshow', () => setOpen(false));
    arrange();
}

function initReadingTools() {
    const top = document.getElementById('homeBackTop');
    if (!top) return;
    top.addEventListener('click', scrollToTop);
    document.querySelector('.fab-refresh')?.addEventListener('click', () => {
        // A running questionnaire may cancel the refresh to protect unsaved answers.
        const check = new Event('xxh-refresh-check', { cancelable: true });
        if (window.dispatchEvent(check)) window.location.reload();
    });
}

function initShare() {
    const button = document.querySelector('.footer-share');
    const url = document.querySelector('link[rel="canonical"]')?.href;
    if (!button || !url) return;
    const label = button.querySelector('span');
    const result = document.querySelector('.share-result');
    const t = button.dataset;
    const data = { title: document.title, url };
    let native = false;
    try {
        native = typeof navigator.share === 'function' && (!navigator.canShare || navigator.canShare(data));
    } catch { /* Some embedded browsers restrict the Web Share API. */ }
    label.textContent = native ? t.share : t.copy;
    button.hidden = false;
    let reset;

    function manual() {
        // Leave the canonical URL selectable when a browser denies clipboard access.
        const input = document.createElement('input');
        input.type = 'text';
        input.readOnly = true;
        input.value = url;
        input.setAttribute('aria-label', t.manual);
        result.replaceChildren(t.manual, input);
        input.focus();
        input.select();
    }

    button.addEventListener('click', async () => {
        clearTimeout(reset);
        result.replaceChildren();
        try {
            if (native) {
                await navigator.share(data);
            } else {
                await navigator.clipboard.writeText(url);
                result.textContent = t.copied;
                reset = setTimeout(() => result.replaceChildren(), 3000);
            }
        } catch (error) {
            if (!native || error.name !== 'AbortError') manual();
        }
    });
}

function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Keep all content readable if animations, JavaScript or IntersectionObserver are unavailable.
function revealSections() {
    if (prefersReducedMotion() || !window.IntersectionObserver || !Element.prototype.animate) return;
    const targets = document.querySelectorAll(
        '[data-reveal], .home-projects-header, .home-gallery-header, ' +
        '.page > .pe-section, .page > .ps-section, .page > .astra-section, ' +
        '.piano-section, .books-column, .thanks-group'
    );
    const observer = new IntersectionObserver(entries => {
        for (const {target, isIntersecting, boundingClientRect: rect} of entries) {
            if (!isIntersecting) continue;
            observer.unobserve(target);
            // Don't replay the first screen, a restored scroll position or a deep link.
            if (rect.top < innerHeight * .55 || target.matches(':target, :focus-within') || prefersReducedMotion()) continue;
            const part = target.querySelector(':scope > h2, :scope > .pe-section-head, :scope > .ps-section-head') || target;
            if (part === target && rect.height > innerHeight) continue;
            part.animate([
                { opacity: .52, transform: 'translateY(12px)' },
                { opacity: 1, transform: 'none' }
            ], { duration: 410, easing: 'cubic-bezier(.22, 1, .36, 1)' });
        }
    }, { rootMargin: '0px 0px -5% 0px' });
    targets.forEach(target => observer.observe(target));
}

function initAnchorMotion() {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const reset = () => root.classList.remove('smooth-links');
    // Let the native link action handle focus, URL and history. Scope smoothing
    // to this activation so later keyboard or history navigation stays instant.
    window.addEventListener('pagehide', reset);
    document.addEventListener('click', event => {
        if (motion.matches || event.defaultPrevented || event.button || event.metaKey ||
            event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link?.hash || link.target || link.hasAttribute('download') || link.origin !== location.origin ||
            link.pathname !== location.pathname || link.search !== location.search) return;
        root.classList.add('smooth-links');
        requestAnimationFrame(reset);
    });
    motion.addEventListener('change', () => {
        if (!motion.matches) return;
        reset();
        for (const animation of document.getAnimations()) {
            if (animation.effect?.target?.closest('main, .home-nav, .gallery-lightbox')) animation.cancel();
        }
    });
}

// Only use landmarks shared by the translations. The URL fragment can be several
// chapters behind after a reader has scrolled past a link destination.
function initLanguageSwitchPosition() {
    const home = document.body.classList.contains('is-homepage');
    const board = document.getElementById('books-board');
    const collection = document.querySelector('.life-heading');
    const targets = home
        ? 'main > section[id], .home-about-focus[id], main [data-reading-anchor][id], #galleryCarousel, #life'
        : 'main [data-reading-anchor][id]';

    function update(event) {
        const link = event.target.closest?.('.home-languages a[hreflang], .home-footer-langs a[hreflang]');
        if (!link || event.defaultPrevented) return;
        if (collection && !scrollY && !board?.scrollLeft && !location.hash) {
            link.hash = '';
            return;
        }
        const landmarks = document.querySelectorAll(targets);
        if (!landmarks.length) {
            link.hash = document.getElementById(location.hash.slice(1)) ? location.hash : '';
            return;
        }
        // All book categories share a top edge. Keep the linked category if
        // it is still visible, otherwise follow the first column in view.
        if (board) {
            const { left, right } = board.getBoundingClientRect();
            const visible = [...landmarks].filter(column => {
                const rect = column.getBoundingClientRect();
                return rect.left >= left - 1 && rect.right <= right + 1;
            });
            const target = visible.find(column => column.matches(':target'));
            link.hash = (target || visible[0])?.id || '';
            return;
        }
        const header = document.getElementById('navbar')?.offsetHeight || 0;
        const chapters = document.querySelector('.pe-toc')?.offsetHeight || 0;
        const line = Math.max(header + chapters + 22, innerHeight * (home ? .4 : .28));
        let current = '';
        let closest = -Infinity;
        for (const element of landmarks) {
            const rect = element.getBoundingClientRect();
            if (!rect.height || rect.top <= closest) continue;
            // A short profile paragraph can fit several times in a desktop
            // viewport. Use the same top edge as its anchor, so toggling
            // languages repeatedly never advances through the article.
            const limit = home && element.hasAttribute('data-reading-anchor')
                ? header + (parseFloat(getComputedStyle(element).scrollMarginTop) || 0) + 4
                : line;
            if (rect.top > limit) continue;
            current = element.id;
            closest = rect.top;
        }
        link.hash = current === 'home' ? '' : current;
    }
    // Pointer down also covers opening the link in a new tab, and click covers keyboard use.
    document.addEventListener('pointerdown', update, true);
    document.addEventListener('click', update, true);
}

// Filament Group's Tablesaw stack example, adapted to our project specifications.
// Keep one table, with the original column headings available to assistive technology.
function initProjectTables() {
    for (const table of document.querySelectorAll('table[data-stack]')) {
        const headings = table.tHead?.rows[0]?.cells;
        const rows = Array.from(table.tBodies).flatMap(group => Array.from(group.rows));
        if (!headings || rows.some(row => row.cells.length !== headings.length)) continue;
        table.setAttribute('role', 'table');
        for (const part of [table.tHead, ...table.tBodies]) part.setAttribute('role', 'rowgroup');
        for (const row of table.rows) row.setAttribute('role', 'row');
        for (const heading of headings) {
            heading.scope = 'col';
            heading.setAttribute('role', 'columnheader');
        }
        for (const row of rows) {
            for (const cell of row.cells) {
                const label = document.createElement('span');
                label.className = 'table-field-label';
                label.setAttribute('aria-hidden', 'true');
                label.textContent = headings[cell.cellIndex].textContent.trim();
                cell.setAttribute('role', 'cell');
                cell.prepend(label);
            }
        }
        table.classList.add('has-field-labels');
    }
}

// Only add a tab stop when a reader needs to pan. Leave interactive tab panels
// and their existing focus handling alone.
function initArticleScrolling() {
    const page = document.querySelector('main.page');
    if (!page) return;
    const selector = 'pre:not([data-pane]), .pe-formula, .signal-formula-block, .pe-table-wrap, .astra-table-wrap, .markdown-body table';
    const names = {
        zh: ['可横向滚动的代码块', '可横向滚动的公式', '可横向滚动的表格'],
        en: ['Scrollable code block', 'Scrollable formula', 'Scrollable table'],
        fr: ['Bloc de code à défilement horizontal', 'Formule à défilement horizontal', 'Tableau à défilement horizontal']
    }[document.documentElement.lang.split('-')[0]];

    const blocks = Array.from(page.querySelectorAll(selector))
        .filter(block => !block.matches('[tabindex], [role], [aria-label], [aria-labelledby]'));
    if (!blocks.length) return;
    // WebKit does not consistently pan a focused overflow region with the arrow keys.
    function pan(event) {
        if (event.target !== event.currentTarget || event.defaultPrevented ||
            event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
        const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
        if (!direction) return;
        const block = event.currentTarget;
        event.preventDefault();
        block.scrollLeft += direction * Math.max(40, Math.round(block.clientWidth / 6));
    }
    function sync(block) {
        const wide = block.clientWidth > 0 && block.scrollWidth > block.clientWidth + 1;
        if (wide === block.hasAttribute('tabindex')) return;
        if (wide) {
            const kind = block.matches('pre') ? 0 : block.matches('.pe-formula, .signal-formula-block') ? 1 : 2;
            block.tabIndex = 0;
            if (!block.matches('table')) block.setAttribute('role', 'group');
            block.setAttribute('aria-label', names[kind]);
            block.addEventListener('keydown', pan);
        } else {
            block.removeEventListener('keydown', pan);
            block.removeAttribute('tabindex');
            block.removeAttribute('role');
            block.removeAttribute('aria-label');
        }
    }
    if (window.ResizeObserver) {
        const observer = new ResizeObserver(entries => entries.forEach(entry => sync(entry.target)));
        blocks.forEach(block => observer.observe(block));
    } else {
        window.addEventListener('resize', () => blocks.forEach(sync));
    }
    document.fonts.ready.then(() => blocks.forEach(sync));
}

function initBooksBoard() {
    const board = document.getElementById('books-board');
    if (!board) return;
    const controls = document.querySelector('.books-controls');
    const [previous, next] = controls.children;
    function sync() {
        const end = board.scrollWidth - board.clientWidth;
        controls.hidden = end <= 1;
        previous.disabled = board.scrollLeft <= 1;
        next.disabled = board.scrollLeft >= end - 1;
    }
    function move(direction) {
        const [first, second] = board.children;
        const step = second.offsetLeft - first.offsetLeft;
        board.scrollBy({ left: direction * step, behavior: prefersReducedMotion() ? 'instant' : 'smooth' });
    }
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    board.addEventListener('scroll', sync, { passive: true });
    // Showing the controls can change the header's height in the same frame.
    if (window.ResizeObserver) new ResizeObserver(() => requestAnimationFrame(sync)).observe(board);
    else window.addEventListener('resize', sync);
    sync();
}

function initSite() {
    initLanguageSwitchPosition();
    initNavbarScroll();
    initMobileMenu();
    initReadingTools();
    initAnchorMotion();
    initShare();
    revealSections();
    const lang = document.documentElement.lang.split('-')[0];
    try { localStorage.setItem('rayawa_locale', lang); } catch (_) { /* Optional preference. */ }
    if (document.body.classList.contains('is-homepage')) return;
    initBooksBoard();
    initProjectTables();
    initArticleScrolling();
    initParticleMotion();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSite);
} else {
    initSite();
}
