// Start before the first paint when possible. A late script must never cover
// a page somebody is already using, including a restored history entry.
function initOpening() {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (motion.matches || location.hash || scrollY ||
        performance.getEntriesByType('navigation')[0]?.type === 'back_forward' ||
        performance.getEntriesByName('first-contentful-paint').length) return;
    try {
        if (sessionStorage.getItem('rayawa_loaded')) return;
        sessionStorage.setItem('rayawa_loaded', '1');
    } catch (_) { /* Session storage is optional. */ }

    const root = document.documentElement;
    const events = new AbortController();
    const { signal } = events;
    function finish() {
        events.abort();
        root.classList.remove('is-opening', 'opening-reveal');
        document.querySelector('.home-opening')?.remove();
        initHeroParallax();
    }
    for (const type of ['wheel', 'scroll', 'pointerdown', 'touchstart', 'keydown', 'hashchange', 'pagehide']) {
        addEventListener(type, finish, { signal, passive: true });
    }
    motion.addEventListener('change', finish, { signal });
    root.classList.add('is-opening');
    let photoReady = false, wordReady = false;
    function reveal() {
        if (signal.aborted || !wordReady || !photoReady) return;
        root.classList.add('opening-reveal');
        initHeroParallax();
    }
    function ready() {
        photoReady = true;
        reveal();
    }
    function waitForPhoto() {
        const photo = document.querySelector('.home-welcome-image');
        if (photo?.decode) photo.decode().then(ready, ready);
        else ready();
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', waitForPhoto, { signal });
    } else waitForPhoto();
    document.addEventListener('animationend', event => {
        if (event.animationName === 'opening-line') {
            wordReady = true;
            reveal();
        }
        if (event.animationName === 'opening-exit') finish();
    }, { signal });
    // A stalled image or a disabled animation cannot keep the page covered.
    const limit = setTimeout(ready, 1400);
    const timeout = setTimeout(finish, 2100);
    signal.addEventListener('abort', () => {
        clearTimeout(limit);
        clearTimeout(timeout);
    });
}

function initContactForm() {
    const form = document.getElementById('contactForm');
    if (!form) return;

    const URL_INTIMATE = "https://formspree.io/f/mnjorrro";
    const URL_GENERAL = "https://formspree.io/f/mqegjjgr";

    const SECRET_CODE = "#sweet";

    const locale = document.documentElement.lang.split('-')[0];
    const labels = {
        zh: {
            sending: '正在发送…',
            sent: '发送成功！感谢您的留言。',
            edits: '发送期间的修改已保留。',
            empty: '请输入消息内容。',
            failed: '发送失败，内容已保留。请稍后重试。',
            unknown: '尚未收到发送确认，内容已保留。请检查网络或改用邮件联系。'
        },
        en: {
            sending: 'Sending…',
            sent: 'Message sent! Thank you for your message.',
            edits: 'Your latest edits are still here.',
            empty: 'Please enter a message.',
            failed: 'Could not send your message. Your text is still here. Please try again later.',
            unknown: 'Delivery unconfirmed. Your text is still here. Check your connection or contact me by email.'
        },
        fr: {
            sending: 'Envoi en cours…',
            sent: 'Message envoyé ! Merci pour votre message.',
            edits: 'Vos dernières modifications sont conservées.',
            empty: 'Saisissez un message.',
            failed: 'Échec de l’envoi. Votre texte est conservé. Veuillez réessayer plus tard.',
            unknown: 'Envoi non confirmé. Votre texte est conservé. Vérifiez votre connexion ou écrivez-moi par e-mail.'
        }
    }[locale];

    const submit = form.querySelector('button[type="submit"]');
    const icon = submit.querySelector('[aria-hidden]');
    const initialIcon = icon.textContent;
    const status = form.querySelector('[role="status"]');
    const fields = ['name', 'email', 'message'].map(id => document.getElementById(id));
    const message = fields[2];
    let pending = false;

    function privateReceipt(displayName) {
        return locale === 'en' ? `💗 Secret code verified! ${displayName}, your message has been delivered ✨`
            : locale === 'fr' ? `💗 Code secret vérifié ! ${displayName}, votre message a été livré ✨`
            : `💗 暗号认证成功！${displayName}，你的私信已投递至亲密邮箱✨`;
    }

    function report(state, text) {
        // The feedback may wrap below the fold on a short phone.
        icon.textContent = {pending: '…', sent: '✓', error: '!'}[state] || initialIcon;
        status.dataset.state = state;
        status.textContent = text;
    }

    form.addEventListener('input', () => {
        message.setCustomValidity('');
        if (!pending && status.textContent) report('', '');
    });

    form.addEventListener('submit', async event => {
        event.preventDefault();
        if (pending) return;
        if (!message.value.trim()) {
            message.setCustomValidity(labels.empty);
            message.reportValidity();
            return;
        }

        const snapshot = fields.map(field => field.value);
        const [nameValue, emailValue, messageValue] = snapshot;
        const isIntimate = messageValue.toLowerCase().includes(SECRET_CODE.toLowerCase());
        const anonymousName = locale === 'en' ? 'Anonymous' : locale === 'fr' ? 'Anonyme' : '匿名用户';
        const displayName = nameValue.trim() || anonymousName;

        const targetUrl = isIntimate ? URL_INTIMATE : URL_GENERAL;
        const subject = isIntimate
            ? `[rayawa.top] 💗 ${displayName} - Secret Message ✨`
            : `[rayawa.top] Message from ${displayName}`;

        const payload = {
            name: displayName,
            email: emailValue,
            message: messageValue,
            _subject: subject
        };

        pending = true;
        submit.setAttribute('aria-disabled', 'true');
        report('pending', labels.sending);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 20000);
        try {
            const response = await fetch(targetUrl, {
                method: 'POST',
                headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
                signal: controller.signal
            });
            if (!response.ok) {
                report('error', labels.failed);
                return;
            }
            // Keep the form editable during a slow request. Clear only what was sent.
            const edited = fields.some((field, index) => field.value !== snapshot[index]);
            if (!edited) form.reset();
            const success = isIntimate ? privateReceipt(displayName) : labels.sent;
            report('sent', edited ? success + ' ' + labels.edits : success);
        } catch {
            // A lost response may still mean delivery. Never retry automatically.
            report('error', labels.unknown);
        } finally {
            clearTimeout(timeout);
            pending = false;
            submit.removeAttribute('aria-disabled');
        }
    });

    // Keep the email link available if this script never starts.
    submit.disabled = false;
    status.replaceChildren();
    form.classList.add('is-ready');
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
    if (!location.hash && !scrollY) document.getElementById('home')?.classList.add('is-stage-entered');
}

function initHomepage() {
    if (!document.documentElement.classList.contains('is-opening')) initHeroParallax();
    initContactForm();
    initParticleMotion(initParticlePointerFollow,
        document.querySelectorAll('main > .home-page:not(.home-welcome), .footer'));
}

initOpening();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initHomepage);
else initHomepage();
