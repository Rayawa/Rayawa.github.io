// Inlined after the opening markup so playback never waits for index.js.
(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    const cover = document.querySelector('.home-opening');

    function showHero() {
        if (!location.hash && !scrollY) document.getElementById('home')?.classList.add('is-stage-entered');
    }

    function enteringHome() {
        const type = performance.getEntriesByType('navigation')[0]?.type;
        if (type === 'reload') return false;
        if (type === 'back_forward') return true;
        const previous = window.navigation?.activation?.from?.url || document.referrer;
        if (previous) {
            const from = new URL(previous);
            const path = url => url.pathname.replace(/\/index\.html$/, '/');
            if (from.origin === location.origin) return path(from) !== path(location);
        }
        return !location.hash && !scrollY;
    }

    function play() {
        if (motion.matches || root.classList.contains('is-opening')) return;
        const events = new AbortController();
        const { signal } = events;
        let photoReady = false, wordReady = false;
        let limit, timeout;

        function finish() {
            events.abort();
            clearTimeout(limit);
            clearTimeout(timeout);
            root.classList.remove('is-opening', 'opening-reveal');
            showHero();
        }
        function reveal() {
            if (signal.aborted || !wordReady || !photoReady) return;
            root.classList.add('opening-reveal');
            showHero();
        }
        function ready() {
            photoReady = true;
            reveal();
        }

        // Swallow input before chapter navigation handles it. Leave native
        // history restoration and programmatic alignment of fragments alone.
        function block(event) {
            if (event.type === 'keydown' && (event.ctrlKey || event.metaKey || event.altKey)) return;
            if (event.type === 'wheel' && event.ctrlKey) return;
            event.stopImmediatePropagation();
            if (event.cancelable) event.preventDefault();
        }
        for (const type of ['pointerdown', 'touchstart', 'click', 'wheel', 'keydown']) {
            addEventListener(type, block, { capture: true, passive: false, signal });
        }
        addEventListener('pagehide', finish, { signal });
        motion.addEventListener('change', finish, { signal });
        cover.addEventListener('animationend', event => {
            if (event.animationName === 'opening-line') {
                wordReady = true;
                reveal();
            }
            if (event.animationName === 'opening-exit') finish();
        }, { signal });
        root.classList.add('is-opening');
        requestAnimationFrame(() => {
            if (signal.aborted) return;
            // Keep a stalled photo or a disabled CSS animation from trapping input.
            limit = setTimeout(ready, 1400);
            timeout = setTimeout(finish, 2100);
            const photo = document.querySelector('.home-welcome-image');
            if (!location.hash && !scrollY && photo?.decode) photo.decode().then(ready, ready);
            else ready();
        });
    }

    if (enteringHome()) play();
    document.addEventListener('DOMContentLoaded', () => {
        if (!root.classList.contains('is-opening')) showHero();
    }, { once: true });
    addEventListener('pageshow', event => {
        if (event.persisted) play();
    });
})();
