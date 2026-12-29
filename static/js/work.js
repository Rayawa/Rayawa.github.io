'use strict';

function initProjectBrowser({ byId, language, motion, view }) {
    const section = byId('projects');
    const header = section.querySelector('.home-projects-header');
    const title = header.querySelector('.home-projects-header-main');
    const toolbar = section.querySelector('.project-toolbar');
    const number = n => String(n).padStart(2, '0');

    function initDescriptions() {
        const toggle = byId('project-descriptions');
        const label = toggle.textContent;
        const descriptions = [...section.querySelectorAll('.project-briefing')];
        function updateToggle() {
            const visible = descriptions.filter(item => !item.closest('[hidden]'));
            const expanded = visible.length > 0 && visible.every(item => item.open);
            if (toggle.getAttribute('aria-pressed') === String(expanded)) return;
            toggle.setAttribute('aria-pressed', String(expanded));
            toggle.textContent = expanded ? toggle.dataset.collapse : label;
        }
        toggle.addEventListener('click', () => {
            const expanded = toggle.getAttribute('aria-pressed') !== 'true';
            for (const item of descriptions) {
                if (!item.closest('[hidden]')) item.open = expanded;
            }
            updateToggle();
        });
        for (const item of descriptions) item.addEventListener('toggle', updateToggle);
        return updateToggle;
    }

    // The index reuses the original cover links. On touch screens, short windows
    // and in the grid, each image stays with its title and disclosure.
    function initProjectLayout(main, projects) {
        const frames = main.querySelector('.project-frames');
        const preview = main.querySelector('.project-exhibit');
        const modes = [...section.querySelectorAll('[data-project-layout]')];
        const wide = matchMedia('(min-width: 960px) and (min-height: 680px) and (hover: hover) and (pointer: fine)');
        const items = projects.map(card => {
            const titleLink = card.querySelector('h4 a');
            const award = card.querySelector('.home-award-link');
            return {
                card,
                cover: card.querySelector('.home-project-media'),
                title: titleLink.firstChild.textContent.trim(),
                href: titleLink.getAttribute('href'),
                target: titleLink.target,
                cat: card.querySelector('.home-project-cat')?.textContent.trim() || '',
                stack: card.querySelector('.home-project-stack')?.textContent.trim() || '',
                desc: card.querySelector('.project-briefing p')?.textContent.trim() || '',
                awardHref: award?.getAttribute('href') || '',
                awardText: award?.firstChild?.textContent?.trim() || ''
            };
        });
        const totalEl = main.querySelector('.project-total');
        const posEl = main.querySelector('.project-position');
        const nameEl = main.querySelector('.project-current-name');
        const catEl = main.querySelector('.project-exhibit-cat');
        const descEl = main.querySelector('.project-exhibit-desc');
        const stackEl = main.querySelector('.project-exhibit-stack');
        const linkEl = main.querySelector('.project-exhibit-link');
        const awardEl = main.querySelector('.project-exhibit-award');
        let showing = [], active, frame, observer;
        function highlight(item) {
            if (active === item) return;
            active?.card.classList.remove('is-previewed');
            active?.cover.classList.remove('is-previewed');
            active?.card.removeAttribute('aria-current');
            active = item;
            if (!item) return;
            item.card.classList.add('is-previewed');
            item.cover.classList.add('is-previewed');
            item.card.setAttribute('aria-current', 'true');
            const ordinal = showing.indexOf(item) + 1;
            if (posEl) posEl.textContent = number(ordinal);
            if (nameEl) nameEl.textContent = item.title;
            if (catEl) catEl.textContent = item.cat;
            if (descEl) descEl.textContent = item.desc;
            if (stackEl) stackEl.textContent = item.stack;
            if (linkEl && item.href) {
                linkEl.setAttribute('href', item.href);
                linkEl.target = item.target;
                linkEl.rel = item.target ? 'noopener' : '';
                linkEl.setAttribute('aria-label', linkEl.textContent.trim() + ' · ' + item.title);
            }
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
            // Never change the target of a focused preview link on scroll.
            if (!showing.length || scrollY <= 0 || preview.contains(document.activeElement)) return;
            const focused = showing.find(({card}) => {
                if (!card.contains(document.activeElement)) return false;
                const bounds = card.getBoundingClientRect();
                return bounds.bottom > toolbar.getBoundingClientRect().bottom && bounds.top < innerHeight;
            });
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
            if (window.IntersectionObserver) {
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
            totalEl.textContent = number(showing.length);
            highlight(showing[0]);
            watchRows();
        }
        function setLayout(layout) {
            view.layout = layout;
            section.dataset.layout = layout;
            for (const button of modes) {
                button.setAttribute('aria-pressed', String(button.dataset.projectLayout === layout));
            }
        }
        function select(layout) {
            if (layout === view.layout) return;
            // Prefer the first readable row over the last few pixels of a
            // preceding project disappearing under the toolbar.
            const edge = toolbar.getBoundingClientRect().bottom;
            const reference = [...section.querySelectorAll('article:not([hidden])')].find(card => {
                const rect = card.getBoundingClientRect();
                return rect.height && rect.bottom - edge > Math.min(40, rect.height / 2);
            });
            const restore = reference && section.getBoundingClientRect().top < 0 &&
                reference.getBoundingClientRect().top < edge + 48;
            setLayout(layout);
            refresh();
            if (restore) scrollBy({top: reference.getBoundingClientRect().top - edge - 12, behavior: 'instant'});
        }
        for (const button of modes) {
            button.addEventListener('click', () => select(button.dataset.projectLayout));
        }
        function previewRow(event) {
            if (!showing.length || preview.contains(document.activeElement)) return;
            const card = event.target.closest('[data-project-card]');
            if (!card || card === active?.card) return;
            const item = showing.find(entry => entry.card === card);
            if (item) highlight(item);
        }
        main.addEventListener('pointermove', previewRow, {passive: true});
        main.addEventListener('focusin', previewRow);
        preview.addEventListener('focusout', queue);
        wide.addEventListener('change', refresh);
        if (!window.IntersectionObserver) addEventListener('scroll', queue, {passive: true});
        addEventListener('resize', watchRows);
        addEventListener('pageshow', queue);
        setLayout(view.layout === 'grid' ? 'grid' : 'index');
        return refresh;
    }

    function initProjectTabs() {
        const main = byId('main-projects-group');
        const archive = byId('archive-projects-group');
        const list = byId('main-projects-list');
        const status = byId('home-project-count');
        const tabs = [...section.querySelectorAll('[data-project-tab]')];
        const projects = [...list.querySelectorAll('[data-project-card]')];
        const archiveCount = archive.querySelectorAll('article').length;
        const more = byId('projects-show-all');
        const featuredCount = projects.filter(card => card.dataset.featured === 'true').length;
        const total = projects.length + archiveCount;
        const updateDescriptions = initDescriptions();
        const refreshLayout = initProjectLayout(main, projects);
        // Measure actual translated button widths. A native selector makes even
        // the last category visible without horizontal scrolling or clipped text.
        const rail = tabs[0].parentElement;
        const picker = document.createElement('label');
        const selectedName = document.createElement('span');
        const select = document.createElement('select');
        picker.className = 'project-picker';
        picker.hidden = true;
        selectedName.setAttribute('aria-hidden', 'true');
        select.setAttribute('aria-label', rail.getAttribute('aria-label'));
        for (const tab of tabs) select.add(new Option(tab.textContent, tab.dataset.projectTab));
        picker.append(selectedName, select);
        rail.after(picker);
        function measure() {
            // Only the title row stays pinned in compact layouts. Use the real
            // translated heights for the next sticky element and focus targets.
            const heading = header.getBoundingClientRect().height || title.getBoundingClientRect().height;
            const tools = getComputedStyle(toolbar).position === 'sticky' ? toolbar.getBoundingClientRect().height : 0;
            const compact = rail.scrollWidth > rail.clientWidth + 1;
            section.style.setProperty('--work-heading', heading + 'px');
            section.style.setProperty('--work-tools', tools + 'px');
            const wasCompact = !picker.hidden;
            if (wasCompact === compact) return;
            const restore = rail.contains(document.activeElement) || document.activeElement === select;
            rail.classList.toggle('is-compact', compact);
            picker.hidden = !compact;
            if (restore) focusFilter();
        }
        // A font swap can change a label's width without resizing the rail.
        // Observe the labels too, so skipped content waits for its first layout.
        if (window.ResizeObserver) {
            // Resizing the preview can also change the observed section height.
            const sizes = new ResizeObserver(() => requestAnimationFrame(measure));
            for (const item of [header, title, toolbar, rail, ...tabs]) sizes.observe(item);
            matchMedia('(max-height: 520px)').addEventListener('change', measure);
        } else {
            addEventListener('resize', measure);
            document.fonts.addEventListener('loadingdone', measure);
            requestAnimationFrame(measure);
        }
        const labels = {
            zh: {
                featured: `当前展示 ${featuredCount} 项代表作品，可切换全部 ${projects.length} 项主要项目与 ${archiveCount} 项课程创作`,
                main: n => `当前展示全部 ${n} 个主要项目`,
                filtered: n => `当前筛选显示 ${n} 个主要项目`,
                archive: `当前展示 ${archiveCount} 项课程项目与个人创作`,
                all: `当前展示全部 ${total} 个项目（${projects.length} 主要项目 · ${archiveCount} 课程与创作）`,
                more: `查看全部 ${total} 个项目`,
                less: `收起至精选代表 (${featuredCount})`
            },
            en: {
                featured: `${featuredCount} featured works · ${projects.length} main projects · ${archiveCount} other projects`,
                main: n => `Showing all ${n} main projects`,
                filtered: n => `${n} projects in this category`,
                archive: `Showing ${archiveCount} other projects`,
                all: `Showing all ${total} projects (${projects.length} main · ${archiveCount} other)`,
                more: `View all ${total} projects`,
                less: `Back to featured (${featuredCount})`
            },
            fr: {
                featured: `${featuredCount} projets sélectionnés · ${projects.length} principaux · ${archiveCount} autres`,
                main: n => `Les ${n} projets principaux`,
                filtered: n => `${n} projets dans cette catégorie`,
                archive: `${archiveCount} autres projets`,
                all: `Les ${total} projets (${projects.length} principaux · ${archiveCount} autres)`,
                more: `Voir les ${total} projets`,
                less: `Retour à la sélection (${featuredCount})`
            }
        }[language];

        function focusFilter() {
            const current = picker.hidden ? tabs.find(button => button.dataset.projectTab === view.tab) : select;
            current?.focus({preventScroll: true});
        }

        let lastTab;
        function apply(tab, fromEnd = false) {
            if (tab === lastTab) return;
            const reset = lastTab && !fromEnd &&
                toolbar.getBoundingClientRect().top <= parseFloat(getComputedStyle(toolbar).top) + 2;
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
                if (matches) {
                    const marker = card.querySelector('.home-work-num');
                    const position = number(++visible);
                    if (marker.textContent !== position) marker.textContent = position;
                }
            }
            const messages = {
                featured: labels.featured,
                archive: labels.archive,
                'all-main': labels.main(visible),
                all: labels.all
            };
            status.textContent = messages[tab] || labels.filtered(visible);
            refreshLayout();
            select.value = tab;
            selectedName.textContent = select.selectedOptions[0]?.text || '';
            if (animate) {
                const group = main.hidden ? archive : list;
                group.getAnimations().forEach(effect => effect.cancel());
                group.animate([{opacity: .55, transform: 'translateY(6px)'}, {opacity: 1, transform: 'none'}],
                    { duration: 210, easing: 'cubic-bezier(.22,1,.36,1)' });
            }
            if (reset) status.parentElement.scrollIntoView({behavior: 'instant', block: 'start'});
            updateDescriptions();
            more.setAttribute('aria-expanded', String(all));
            more.firstChild.textContent = (all ? labels.less : labels.more) + ' ';
            more.lastElementChild.textContent = all ? '↑' : '→';
        }

        select.addEventListener('change', () => apply(select.value));
        tabs.forEach(button => button.addEventListener('click', () => apply(button.dataset.projectTab)));
        more.addEventListener('click', () => {
            const collapse = more.getAttribute('aria-expanded') === 'true';
            apply(collapse ? 'featured' : 'all', true);
            focusFilter();
            byId('projects').scrollIntoView({ behavior: motion.matches ? 'instant' : 'smooth' });
        });
        apply(tabs.some(button => button.dataset.projectTab === view.tab) ? view.tab : 'all');
    }

    initProjectTabs();
}
