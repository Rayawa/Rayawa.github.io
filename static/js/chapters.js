// The same chapter bar serves static articles and the locally rendered handbook.
// The reading line and narrow-screen chapter picker adapt Waldo and Tocbot (see docs/design-sources.md).
(() => {
    'use strict';

    function mount(nav) {
        const page = nav.closest('main');
        const track = nav.querySelector('.pe-toc-inner');
        const chapters = Array.from(track.querySelectorAll('a[href^="#"]'), link => ({
            link, section: document.getElementById(link.hash.slice(1))
        })).filter(entry => entry.section);
        if (!chapters.length) return;

        // Keep the strip swipeable. A native picker makes the last chapter reachable in one step.
        const labels = {zh: '选择章节', en: 'Choose a chapter', fr: 'Choisir un chapitre'};
        const picker = document.createElement('label');
        picker.className = 'chapter-picker';
        picker.hidden = true;
        picker.innerHTML = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.5"><path d="M2 4.5h2m3 0h11M2 10h2m3 0h11M2 15.5h2m3 0h11"/></svg>';
        const select = document.createElement('select');
        select.setAttribute('aria-label', labels[document.documentElement.lang.split('-')[0]]);
        for (const {link} of chapters) select.add(new Option(link.textContent.trim(), link.hash));
        picker.append(select);
        nav.append(picker);
        select.addEventListener('change', () => chapters[select.selectedIndex].link.click());

        let current;
        let line;
        let frame;
        let requested;
        let idle;
        function revealLink(link) {
            const rect = link.getBoundingClientRect();
            const bar = track.getBoundingClientRect();
            if (rect.left < bar.left || rect.right > bar.right) {
                track.scrollLeft += (rect.left + rect.right - bar.left - bar.right) / 2;
            }
        }
        function highlight(chapter) {
            if (current === chapter) return;
            current = chapter;
            for (const {link} of chapters) {
                if (link === chapter.link) link.setAttribute('aria-current', 'location');
                else link.removeAttribute('aria-current');
                link.classList.toggle('is-active', link === chapter.link);
            }
            select.value = chapter.link.hash;
            revealLink(chapter.link);
        }
        function update() {
            frame = 0;
            if (requested) return;
            let active = chapters[0];
            for (const chapter of chapters) {
                if (chapter.section.getBoundingClientRect().top <= line) active = chapter;
            }
            if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = chapters.at(-1);
            highlight(active);
        }
        function settle() {
            clearTimeout(idle);
            requested = null;
            queue();
        }
        function queue() {
            if (requested) {
                clearTimeout(idle);
                idle = setTimeout(settle, 160);
            }
            if (!frame) frame = requestAnimationFrame(update);
        }
        function measure() {
            const css = getComputedStyle(nav);
            const available = nav.clientWidth - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
            // Measure against the entire bar so the picker can disappear again on rotation.
            picker.hidden = track.scrollWidth <= available + 1;
            const top = parseFloat(css.top) || 0;
            const root = getComputedStyle(document.documentElement);
            const padding = parseFloat(root.scrollPaddingTop) || 0;
            const offset = nav.offsetHeight + Math.max(0, top - padding);
            page.style.setProperty('--pe-toc-offset', `${offset}px`);
            line = padding + offset + parseFloat(root.fontSize) + 3;
            if (current) revealLink(current.link);
            queue();
        }

        track.addEventListener('click', event => {
            if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
            const link = event.target.closest('a');
            const target = chapters.find(chapter => chapter.link === link);
            if (!target) return;
            requested = target;
            highlight(target);
            queue();
        });
        addEventListener('scroll', queue, {passive: true});
        addEventListener('scrollend', settle);
        addEventListener('pageshow', measure);
        addEventListener('resize', measure);
        if (window.ResizeObserver) {
            const observer = new ResizeObserver(measure);
            observer.observe(nav);
            observer.observe(page);
        }
        measure();
        document.fonts?.ready.then(measure);
    }

    const nav = document.querySelector('.pe-toc');
    if (nav) mount(nav);
    else document.addEventListener('handbook-ready', event => mount(event.target), {once: true});
})();
