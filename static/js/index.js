// A browser may block storage while still allowing the public site to load.
function seenOpening() {
    try {
        const seen = sessionStorage.getItem('rayawa_loaded') || sessionStorage.getItem('rayawa_navigating');
        sessionStorage.removeItem('rayawa_navigating');
        return seen || location.hash;
    } catch (_) {
        return location.hash;
    }
}

function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const URL_INTIMATE = "https://formspree.io/f/mnjorrro";
    const URL_GENERAL = "https://formspree.io/f/mqegjjgr";

    const SECRET_CODE = "#sweet";

    const CONTACT_I18N = {
        zh: { sending: '发送中...', sent: '发送成功！感谢您的留言。', sendFailed: '发送失败,请稍后再试。' },
        en: { sending: 'Sending...', sent: 'Message sent! Thank you for your message.', sendFailed: 'Failed to send. Please try again later.' },
        fr: { sending: 'Envoi en cours...', sent: 'Message envoyé ! Merci pour votre message.', sendFailed: "Échec de l'envoi. Veuillez réessayer plus tard." },
    };

    function getContactLocale() {
        var htmlLang = document.documentElement.lang || 'zh-CN';
        return htmlLang.startsWith('en') ? 'en' : htmlLang.startsWith('fr') ? 'fr' : 'zh';
    }

    function getI18nText(key) {
        return CONTACT_I18N[getContactLocale()][key];
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.innerHTML : getI18nText('sending');

        const nameValue = document.getElementById('name')?.value || '';
        const emailValue = document.getElementById('email')?.value || '';
        const messageValue = document.getElementById('message')?.value || '';

        const isIntimate = messageValue.toLowerCase().includes(SECRET_CODE.toLowerCase());
        const locale = getContactLocale();
        const anonymousName = locale === 'en' ? 'Anonymous' : locale === 'fr' ? 'Anonyme' : '匿名用户';
        const displayName = nameValue.trim() || anonymousName;

        const targetUrl = isIntimate ? URL_INTIMATE : URL_GENERAL;
        const subject = isIntimate
            ? `[rayawa.top] 💗 ${displayName} - Secret Message ✨`
            : `[rayawa.top] Message from ${displayName}`;

        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="loading"></span> ' + getI18nText('sending');
        }

        const payload = {
            name: displayName,
            email: emailValue,
            message: messageValue,
            _subject: subject
        };

        try {
            const response = await fetch(targetUrl, {
                method: 'POST',
                headers: {
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(payload)
            });

            if (response.ok) {
                if (isIntimate) {
                    const intimateMsg = locale === 'en' ? `💗 Secret code verified! ${displayName}, your message has been delivered ✨` : locale === 'fr' ? `💗 Code secret vérifié ! ${displayName}, votre message a été livré ✨` : `💗 暗号认证成功！${displayName}，你的私信已投递至亲密邮箱✨`;
                    alert(intimateMsg);
                } else {
                    alert(getI18nText('sent'));
                }
                form.reset();
            } else {
                throw new Error('Response error');
            }
        } catch (err) {
            alert(getI18nText('sendFailed'));
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            }
        }
    });
}

function initLoadingScreen() {
    const screen = document.getElementById('loadingScreen');
    const bar = document.getElementById('loadingBar');
    const percent = document.getElementById('loadingPercent');
    const logoEl = document.getElementById('loadingLogo');

    if (seenOpening()) {
        if (screen) screen.remove();
        document.body.classList.remove('is-loading');
        window.requestAnimationFrame(() => {
            window.dispatchEvent(new CustomEvent('loadingScreenDone'));
        });
        return;
    }

    if (!screen || !bar || !percent) {
        window.dispatchEvent(new CustomEvent('loadingScreenDone'));
        return;
    }

    // 减弱动态效果：跳过打字机与模拟进度，直接撤掉开场遮罩。
    // 仍需派发 loadingScreenDone，否则导航栏与首屏动画不会启动。
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        screen.remove();
        document.body.classList.remove('is-loading');
        window.requestAnimationFrame(() => {
            window.dispatchEvent(new CustomEvent('loadingScreenDone'));
        });
        return;
    }

    document.body.classList.add('is-loading');

    const logoText = 'rayawa.top';
    let charIndex = 0;
    function typeLogo() {
        if (charIndex <= logoText.length) {
            if (logoEl) logoEl.textContent = logoText.slice(0, charIndex);
            charIndex++;
            window.setTimeout(typeLogo, 80 + Math.random() * 60);
        }
    }
    typeLogo();

    let progress = 0;
    let done = false;

    function setProgress(value) {
        if (done) return;
        progress = Math.min(value, 100);
        bar.style.width = `${progress}%`;
        percent.textContent = Math.floor(progress);
    }

    function finish() {
        if (done) return;
        setProgress(100);
        done = true;
        try { sessionStorage.setItem('rayawa_loaded', '1'); } catch (_) { /* Optional. */ }
        window.setTimeout(() => {
            screen.classList.add('is-done');
            document.body.classList.remove('is-loading');
            window.requestAnimationFrame(() => {
                window.dispatchEvent(new CustomEvent('loadingScreenDone'));
            });
        }, 350);
    }

    const simulatedSteps = [
        { target: 15, delay: 100 },
        { target: 30, delay: 300 },
        { target: 50, delay: 500 },
        { target: 68, delay: 800 },
        { target: 82, delay: 1200 },
        { target: 92, delay: 1600 },
    ];

    simulatedSteps.forEach((step) => {
        window.setTimeout(() => setProgress(step.target), step.delay);
    });

    window.addEventListener('load', () => {
        window.setTimeout(finish, 600);
    });

    window.setTimeout(finish, 4000);
}

function initParticlePointerFollow() {
    // 纯装饰的视差跟随。减弱动态效果下不启动，否则 animate() 会无条件
    // 递归 rAF，永久运行并每帧写 transform。
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const layer = document.getElementById('particles-js');
    if (!layer) return;

    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let frame;
    const maxOffset = 38;

    function updateTarget(clientX, clientY) {
        const cx = window.innerWidth / 2;
        const cy = window.innerHeight / 2;
        targetX = ((clientX - cx) / cx) * maxOffset;
        targetY = ((clientY - cy) / cy) * maxOffset;
    }

    function animate() {
        currentX += (targetX - currentX) * 0.03;
        currentY += (targetY - currentY) * 0.03;
        layer.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`;
        frame = window.requestAnimationFrame(animate);
    }

    window.addEventListener('pointermove', (e) => {
        updateTarget(e.clientX, e.clientY);
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        const touch = e.touches && e.touches[0];
        if (!touch) return;
        updateTarget(touch.clientX, touch.clientY);
    }, { passive: true });

    window.addEventListener('pointerleave', () => {
        targetX = 0;
        targetY = 0;
    });

    window.addEventListener('touchend', () => {
        targetX = 0;
        targetY = 0;
    }, { passive: true });

    animate();
    return enabled => {
        if (enabled) frame = window.requestAnimationFrame(animate);
        else window.cancelAnimationFrame(frame);
    };
}

function initHeroParallax() {
    const hero = document.getElementById('home');
    const stage = hero.querySelector('[data-home-stage]');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const bridges = Array.from(document.querySelectorAll('[data-photo-bridge]:not(.home-pillars)'), node => ({
        node, counter: node.querySelector('.home-bridge-count')
    }));
    if (window.IntersectionObserver) {
        const observer = new IntersectionObserver(entries => {
            for (const { target, isIntersecting } of entries) target.classList.toggle('cue-idle', !isIntersecting);
        });
        document.querySelectorAll('.home-scroll-cue').forEach(cue => observer.observe(cue));
    }
    const clamp = n => Math.max(0, Math.min(1, n));
    let frame = 0;
    let travel = 1;

    function showTitle() {
        hero.classList.add('is-stage-entered');
    }

    function update() {
        frame = 0;
        if (motion.matches) return;
        // Sample geometry together. The scroll position belongs to the browser, even on a trackpad.
        const distance = Math.max(0, -hero.getBoundingClientRect().top);
        const bounds = bridges.map(({ node }) => node.getBoundingClientRect());
        const h = innerHeight;
        if (distance < h + travel) {
            hero.style.setProperty('--stage-progress', clamp(distance / travel).toFixed(3));
            hero.style.setProperty('--snap-charge', clamp(distance / travel).toFixed(3));
        }
        bounds.forEach(({top, height}, i) => {
            if (top > h || top + height < 0) return;
            const {node, counter} = bridges[i];
            const progress = clamp((h - top) / (h + height));
            const opening = clamp((h - top) / Math.min(h * .85, height));
            node.style.setProperty('--bridge-travel', progress.toFixed(3));
            node.style.setProperty('--snap-charge', clamp(-top / height).toFixed(3));
            if (counter) {
                const value = String(Math.round(opening * 100)).padStart(2, '0');
                if (counter.textContent !== value) counter.textContent = value;
            }
        });
    }

    function measure() {
        travel = Math.max(1, hero.offsetHeight - stage.offsetHeight);
        queueUpdate();
    }

    function queueUpdate() {
        if (!frame) frame = requestAnimationFrame(update);
    }

    function setMotion() {
        hero.classList.toggle('home-scroll-motion', !motion.matches);
        if (motion.matches) {
            showTitle();
            bridges.forEach(({node, counter}) => {
                node.style.removeProperty('--bridge-travel');
                if (counter) counter.textContent = '100';
            });
        }
        measure();
    }

    setMotion();
    if (document.body.classList.contains('is-loading')) {
        window.addEventListener('loadingScreenDone', () => setTimeout(showTitle, 180), { once: true });
    } else {
        requestAnimationFrame(() => setTimeout(showTitle, 140));
    }
    motion.addEventListener('change', setMotion);
    window.addEventListener('scroll', queueUpdate, { passive: true });
    window.addEventListener('resize', measure);
    window.addEventListener('pageshow', measure);
}

initLoadingScreen();
initHeroParallax();
initContactForm();
initParticleMotion(initParticlePointerFollow);
initPageLeaveTransitions();
