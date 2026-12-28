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
function initParticleMotion(startFollow) {
    if (!document.getElementById('particles-js') || typeof particlesJS === 'undefined') return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let engine, magnet, follow;
    let running = false;
    function update() {
        const enable = !motion.matches && !document.hidden;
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
    update();
}

function initNavbarScroll() {
    const nav = document.getElementById('navbar');
    if (!nav) return;
    const line = document.createElement('span');
    line.className = 'reading-progress';
    line.setAttribute('aria-hidden', 'true');
    nav.append(line);
    const short = matchMedia('(max-height: 520px)');
    const canHide = !document.querySelector('.pe-toc, .md-page');
    let last = scrollY;
    let frame = 0;
    let end = 0;

    function paint() {
        frame = 0;
        const y = Math.max(0, Math.min(scrollY, end));
        nav.classList.toggle('scrolled', y > 50);
        line.style.transform = `scaleX(${end ? y / end : 0})`;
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
        schedule();
    }
    if (window.ResizeObserver) new ResizeObserver(measure).observe(document.body);
    addEventListener('resize', measure);
    addEventListener('pageshow', measure);
    addEventListener('scroll', schedule, { passive: true });
    nav.addEventListener('focusin', () => nav.classList.remove('is-reading'));
    measure();
}

function initMobileMenu() {
    const button = document.querySelector('.home-menu-button');
    const links = document.querySelector('.home-nav-links');
    const overlay = document.querySelector('.home-menu-scrim');
    if (!button || !links || !overlay) return;

    function setOpen(open) {
        button.setAttribute('aria-expanded', String(open));
        links.classList.toggle('is-open', open);
        overlay.classList.toggle('is-visible', open);
    }
    button.addEventListener('click', () => setOpen(button.getAttribute('aria-expanded') !== 'true'));
    links.addEventListener('click', event => {
        if (event.target.closest('a, .fab-btn')) setOpen(false);
    });
    overlay.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && links.classList.contains('is-open')) {
            setOpen(false);
            button.focus();
        }
    });
    document.addEventListener('focusin', event => {
        if (!event.target.closest('.home-nav')) setOpen(false);
    });
    window.matchMedia('(max-width: 800px)').addEventListener('change', () => setOpen(false));
    window.addEventListener('pageshow', () => setOpen(false));
}

function initFloatingTools() {
    var existing = document.querySelector('.fab-tools');
    if (existing) existing.remove();

    var wrapper = document.createElement('div');
    wrapper.className = 'fab-tools';

    var refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'fab-btn fab-refresh';
    refreshBtn.innerHTML = '<i class="fas fa-rotate-right"></i><span class="fab-tooltip"></span>';

    var topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'fab-btn fab-top is-hidden';
    topBtn.innerHTML = '<i class="fas fa-arrow-up"></i><span class="fab-tooltip"></span><svg class="fab-progress" viewBox="0 0 36 36"><circle class="fab-progress-bg" cx="18" cy="18" r="16"/><circle class="fab-progress-bar" cx="18" cy="18" r="16"/></svg>';

    wrapper.appendChild(refreshBtn);
    wrapper.appendChild(topBtn);
    const menu = document.querySelector('.home-nav-links');
    const small = window.matchMedia('(max-width: 800px)');
    const item = document.createElement('li');
    item.className = 'mobile-tools';
    function placeTools() {
        if (small.matches && menu) {
            item.append(wrapper);
            menu.append(item);
        } else {
            document.body.append(wrapper);
            item.remove();
        }
    }
    small.addEventListener('change', placeTools);
    placeTools();

    function updateLabels() {
        var htmlLang = document.documentElement.lang || 'zh-CN';
        var refreshText, topText;
        if (htmlLang.startsWith('en')) {
            refreshText = 'Refresh page';
            topText = 'Back to top';
        } else if (htmlLang.startsWith('fr')) {
            refreshText = 'Rafraîchir la page';
            topText = 'Retour en haut';
        } else {
            refreshText = '刷新页面';
            topText = '回到顶部';
        }
        refreshBtn.setAttribute('aria-label', refreshText);
        refreshBtn.setAttribute('title', refreshText);
        refreshBtn.querySelector('.fab-tooltip').textContent = refreshText;
        topBtn.setAttribute('aria-label', topText);
        topBtn.setAttribute('title', topText);
        topBtn.querySelector('.fab-tooltip').textContent = topText;
    }

    updateLabels();

    window.addEventListener('localechange', function() {
        updateLabels();
    });

    refreshBtn.addEventListener('click', function() {
        var cancelled = false;
        var checkEvent = new CustomEvent('xxh-refresh-check', {
            detail: { cancel: function() { cancelled = true; } }
        });
        window.dispatchEvent(checkEvent);
        if (cancelled) return;

        if (prefersReducedMotion()) return window.location.reload();
        refreshBtn.classList.add('is-spinning');
        var fadeTargets = getLanguageFadeTargets();
        fadeTargets.forEach(function(el) { el.classList.add('lang-fade-target', 'is-leaving'); });
        window.setTimeout(function() {
            window.location.reload();
        }, 460);
    });

    topBtn.addEventListener('click', function() {
        topBtn.classList.add('is-hidden');
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
        setTimeout(function() {
            topBtn.blur();
        }, 100);
        var checkScroll = function() {
            if (window.scrollY <= 10) {
                topBtn.classList.add('is-hidden');
                window.removeEventListener('scroll', checkScroll);
            }
        };
        window.addEventListener('scroll', checkScroll, { passive: true });
        setTimeout(function() {
            window.removeEventListener('scroll', checkScroll);
            if (window.scrollY > 260) {
                topBtn.classList.remove('is-hidden');
            }
        }, 1500);
    });

    var scrollHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight;

    function onScroll() {
        var show = window.scrollY > 260;
        topBtn.classList.toggle('is-hidden', !show);

        scrollHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight;
        if (scrollHeight > 0) {
            var progress = Math.min(window.scrollY / scrollHeight, 1);
            var bar = topBtn.querySelector('.fab-progress-bar');
            if (bar) bar.style.strokeDashoffset = 100.53 - progress * 100.53;
        }
    }

    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
}

function prefersReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

// Keep all content readable if animations, JavaScript or IntersectionObserver are unavailable.
function revealSections() {
    if (prefersReducedMotion() || !window.IntersectionObserver || !Element.prototype.animate) return;
    const targets = document.querySelectorAll(
        '[data-reveal], .home-projects-header, .home-gallery-header, .home-about-block > .home-subblock-head, ' +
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

function getLanguageFadeTargets() {
    return Array.from(document.querySelectorAll([
        '.navbar',
        '.page',
        '.wrap',
        '.footer',
        '.fab-tools',
    ].join(',')));
}

function initPageLeaveTransitions() {
    // Keep ordinary links native, including history, downloads, modified clicks and failed loads.
    // The browser takes care of the old/new page snapshots when both documents opt in.
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    // Let initial fragments and history traversal settle instantly. WebKit can
    // otherwise start scrolling to the old hash *after* restoring a project row.
    window.addEventListener('pagehide', () => document.documentElement.classList.remove('smooth-links'));
    document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const link = event.target.closest('a[href]');
        if (!link || link.target || link.hasAttribute('download') || link.origin !== location.origin) return;
        if (link.pathname === location.pathname && link.search === location.search) {
            if (link.hash) document.documentElement.classList.add('smooth-links');
            return;
        }
        if (!/(?:\.html|\/)$/.test(link.pathname)) return;
        try {
            sessionStorage.setItem('rayawa_navigating', '1');
        } catch (_) { /* Optional hint to skip the intro. */ }
    });
    window.addEventListener('pageshow', event => {
        if (!event.persisted) return;
        try { sessionStorage.removeItem('rayawa_navigating'); } catch (_) { /* Storage disabled. */ }
    });
    motion.addEventListener('change', () => {
        if (motion.matches) {
            document.getAnimations().forEach(animation => {
                if (animation.effect?.target?.closest('main, .home-nav, .gallery-lightbox')) animation.cancel();
            });
        }
    });
}

// Only use landmarks shared by the translations. The URL fragment can be several
// chapters behind after a reader has scrolled past a link destination.
function initLanguageSwitchPosition() {
    const home = document.body.classList.contains('is-homepage');
    const targets = home
        ? 'main > section[id], .home-about-block[id], main [data-reading-anchor][id], #galleryCarousel, #life'
        : 'main [data-reading-anchor][id]';

    function update(event) {
        const link = event.target.closest?.('.home-languages a[hreflang], .home-footer-langs a[hreflang]');
        if (!link || event.defaultPrevented) return;
        const landmarks = document.querySelectorAll(targets);
        if (!landmarks.length) {
            link.hash = document.getElementById(location.hash.slice(1)) ? location.hash : '';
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

    function observeBlocks() {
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
    observeBlocks();
    document.addEventListener('handbook-ready', observeBlocks, { once: true });
}

function initSite() {
    initLanguageSwitchPosition();
    initNavbarScroll();
    initMobileMenu();
    revealSections();
    const lang = document.documentElement.lang.split('-')[0];
    try { localStorage.setItem('rayawa_locale', lang); } catch (_) { /* Optional preference. */ }
    if (document.body.classList.contains('is-homepage')) return;
    initProjectTables();
    initArticleScrolling();
    const page = document.querySelector('.page');
    if (page) page.classList.add('content-ready');
    initParticleMotion();
    initFloatingTools();
    initPageLeaveTransitions();
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSite);
} else {
    initSite();
}
