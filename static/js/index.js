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
    // The photograph and heading are visible on first paint, even without JS.
    if (!location.hash) document.getElementById('home')?.classList.add('is-stage-entered');
}

initHeroParallax();
initContactForm();
initParticleMotion(initParticlePointerFollow);
initPageLeaveTransitions();
