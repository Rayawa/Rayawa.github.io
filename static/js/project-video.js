// Enhance a native, user-controlled video. A manual pause survives scrolling.
(() => {
    'use strict';
    const video = document.querySelector('video.project-demo');
    if (!video || !window.IntersectionObserver) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let resume = !motion.matches;
    let suspended = false;

    function update() {
        if (!visible || document.hidden) {
            if (!video.paused) {
                suspended = true;
                video.pause();
            }
        } else if (resume && !motion.matches) {
            video.play().catch(() => { /* Autoplay policy or the user interrupted playback. */ });
        }
    }

    video.addEventListener('pause', () => {
        if (!suspended) resume = false;
        suspended = false;
    });
    video.addEventListener('play', () => { resume = true; });
    motion.addEventListener('change', () => {
        if (motion.matches) {
            resume = false;
            video.pause();
        }
    });
    document.addEventListener('visibilitychange', update);
    new IntersectionObserver(([entry]) => {
        visible = entry.intersectionRatio >= .25;
        update();
    }, {threshold: .25}).observe(video);
})();
