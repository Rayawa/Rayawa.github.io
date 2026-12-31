// Install before the first possible rendering opportunity. Adapted from Bramus
// Van Damme’s stack-navigator MPA demo (see docs/design-sources.md). This small
// handler also runs when a page returns from the back/forward cache.
function handleSkip(transition) {
    // Hidden tabs, interrupted navigations and slow loads can all skip a snapshot.
    transition.ready.catch(error => {
        if (!['AbortError', 'InvalidStateError', 'TimeoutError'].includes(error.name)) throw error;
    });
}

function revealRoute(event) {
    const transition = event.viewTransition;
    if (!transition) return;
    handleSkip(transition);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const page = url => new URL(url).pathname.replace(/^\/(en|fr)\//, '/').replace(/\/index\.html$/, '/');
    const to = page(location.href);
    const activation = window.navigation?.activation;
    function skip() {
        transition.skipTransition();
    }
    // A snapshot would cover the homepage opening or a restored reading position.
    if (motion.matches || location.hash || activation?.navigationType === 'traverse' ||
        document.documentElement.classList.contains('is-opening')) {
        skip();
        return;
    }
    if (!activation?.from?.url) return;
    const from = page(activation.from.url);
    const root = document.documentElement;
    if (from === to) root.dataset.route = 'translate';
    else if (to === '/') root.dataset.route = 'return';
    else if (from === '/') root.dataset.route = 'enter';
    else root.dataset.route = 'next';
    const update = () => { if (motion.matches) skip(); };
    motion.addEventListener('change', update);
    transition.finished.then(() => {
        motion.removeEventListener('change', update);
        delete root.dataset.route;
    });
}

addEventListener('pagereveal', revealRoute);
addEventListener('pageswap', event => {
    if (!event.viewTransition) return;
    handleSkip(event.viewTransition);
    if (event.activation?.navigationType === 'traverse' || event.activation?.entry?.url?.includes('#')) {
        event.viewTransition.skipTransition();
    }
});
