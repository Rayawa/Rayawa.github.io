'use strict';

function initProjectBrowser({ byId, language, motion, view }) {
    const section = byId('projects');
    const header = section.querySelector('.home-projects-header');
    const number = n => String(n).padStart(2, '0');

    // The index reuses the original cover links. On touch screens, short windows
    // and in the grid, each image stays with its title and brief.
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
                stack: card.querySelector('.home-project-stack')?.textContent.trim() || '',
                desc: card.querySelector('.home-project-desc')?.textContent.trim() || '',
                awardHref: award?.getAttribute('href') || '',
                awardText: award?.firstChild?.textContent?.trim() || ''
            };
        });
        const nameEl = main.querySelector('.project-current-name');
        const descEl = main.querySelector('.project-exhibit-desc');
        const stackEl = main.querySelector('.project-exhibit-stack');
        const linkEl = main.querySelector('.project-exhibit-link');
        const awardEl = main.querySelector('.project-exhibit-award');
        const pane = byId('projects-scroll-pane');
        const list = byId('main-projects-list');
        let showing = [], active, frame, line, bottomGap;
        let held, selectionY, markerTimer, fromBelow = false;
        let lastPointer, scrollAnchor, scrollLockUntil = 0, pointerHovering = false;
        // The last rows remain on screen together. Stop the document when
        // the last one fits and step through the projects inside that spread.
        function firstReadable() {
            const index = showing.findIndex(({card}) => card.getBoundingClientRect().bottom > line);
            return index < 0 ? showing.length - 1 : index;
        }
        function hoveredItem() {
            if (!pointerHovering || list.classList.contains('is-wheel-stepping')) return null;
            const target = lastPointer
                ? document.elementFromPoint(lastPointer.x, lastPointer.y)?.closest('[data-project-card]')
                : list.querySelector('[data-project-card]:hover');
            if (!target || !list.contains(target)) return null;
            const box = target.getBoundingClientRect();
            if (box.bottom <= header.getBoundingClientRect().bottom || box.top >= innerHeight) return null;
            return showing.find(item => item.card === target) || null;
        }
        function lockPointerForScroll() {
            const now = performance.now();
            if (now >= scrollLockUntil) {
                scrollAnchor = lastPointer ? { ...lastPointer } : null;
            }
            scrollLockUntil = now + 220;
        }
        function distanceToStop(rect) {
            const distance = Math.round(rect.bottom + bottomGap - innerHeight);
            if (Math.abs(distance) > 1) {
                fromBelow = distance < 0;
                held = null;
            } else if (!held) {
                const first = firstReadable();
                const current = active ? showing.indexOf(active) : -1;
                const index = fromBelow
                    ? showing.length - 1
                    : (pointerHovering && current >= first ? current : first);
                held = { first, index, offset: 0 };
            }
            return distance;
        }
        function route(y, sign, pixels) {
            if (!showing.length || preview.contains(document.activeElement)) return;
            const bounds = section.getBoundingClientRect();
            if (bounds.top > 1 || bounds.bottom < innerHeight - 1) return;
            const distance = distanceToStop(main.getBoundingClientRect());
            if (!held) {
                // A large wheel delta cannot pass the stop in either direction.
                if (distance * sign > 0) return { limit: Math.round(y + distance) };
                return;
            }
            const next = held.index + sign;
            if (next < held.first || next >= showing.length) {
                // Finish the last half row before returning any unused pixels
                // to the document. Keys and discrete ticks are already centred.
                if (pixels === undefined || sign * held.offset >= 0) return;
                const consumed = sign * Math.min(Math.abs(pixels), Math.abs(held.offset));
                held.offset += consumed;
                followRow();
                return { remaining: pixels - consumed };
            }
            return { step: (pixels, carry) => advance(next, pixels, carry) };
        }
        function advance(next, pixels, carry = 0) {
            lockPointerForScroll();
            list.classList.add('is-wheel-stepping');
            // The reading position is measured from the selected row's centre.
            // Carry the distance across the row boundary, including on reversal.
            const height = showing[held.index].card.getBoundingClientRect().height;
            if (pixels !== undefined && Math.abs(pixels) < height) {
                // Keep the sub-row distance left on entering the stop. A
                // large overshoot must not turn the next tiny input into a jump.
                held.offset += pixels + (Math.abs(carry) < height ? carry : 0);
                const sign = next - held.index;
                const pastEdge = sign * held.offset - height / 2;
                if (pastEdge >= 0) {
                    const adjacent = showing[next].card.getBoundingClientRect().height;
                    const end = next === held.first || next === showing.length - 1;
                    const across = Math.min(pastEdge, end ? adjacent / 2 : adjacent);
                    held.offset = sign * (across - adjacent / 2);
                    held.index = next;
                }
            } else {
                // A keyboard command or a large wheel tick always visits one row.
                held.offset = 0;
                held.index = next;
            }
            highlight(showing[held.index]);
            followRow();
        }
        function followRow() {
            // Follow even a sub-row movement. Only the marker recentres on
            // idle; no input is delayed and the position above is preserved.
            if (motion.matches || !held.offset) return centerMarker();
            clearTimeout(markerTimer);
            active.card.classList.add('is-tracking');
            active.card.style.setProperty('--preview-offset', held.offset + 'px');
            markerTimer = setTimeout(centerMarker, 100);
        }
        function centerMarker() {
            clearTimeout(markerTimer);
            active?.card.classList.remove('is-tracking');
            active?.card.style.removeProperty('--preview-offset');
        }
        function highlight(item) {
            if (active === item) return;
            centerMarker();
            active?.card.classList.remove('is-previewed');
            active?.cover.classList.remove('is-previewed');
            active?.card.removeAttribute('aria-current');
            active = item;
            if (!item) return;
            item.card.classList.add('is-previewed');
            item.cover.classList.add('is-previewed');
            item.card.setAttribute('aria-current', 'true');
            nameEl.textContent = item.title;
            descEl.textContent = item.desc;
            stackEl.textContent = item.stack;
            linkEl.setAttribute('href', item.href);
            linkEl.target = item.target;
            linkEl.rel = item.target ? 'noopener' : '';
            awardEl.hidden = !item.awardHref;
            if (item.awardHref) {
                awardEl.setAttribute('href', item.awardHref);
                awardEl.textContent = item.awardText + ' ';
                const arrow = document.createElement('span');
                arrow.setAttribute('aria-hidden', 'true');
                arrow.textContent = '↗';
                awardEl.append(arrow);
            }
        }
        function track() {
            frame = 0;
            if (!showing.length) return;
            const rect = main.getBoundingClientRect();
            if (rect.top >= innerHeight || rect.bottom <= 0) {
                held = null;
                pointerHovering = false;
                list.classList.remove('is-wheel-stepping');
                fromBelow = rect.bottom <= 0;
                return;
            }
            const distance = distanceToStop(rect);
            // A scroll event may arrive a frame after the pointer settled.
            if (selectionY === scrollY || preview.contains(document.activeElement)) return;
            selectionY = undefined;
            if (held) return highlight(showing[held.index]);
            const focused = showing.find(({card}) => {
                if (!card.contains(document.activeElement)) return false;
                const box = card.getBoundingClientRect();
                return box.bottom > header.getBoundingClientRect().bottom && box.top < innerHeight;
            });
            const hovered = !focused && hoveredItem();
            const index = distance < -1 ? showing.length - 1 : firstReadable();
            highlight(focused || hovered || showing[index]);
        }
        function queue() {
            if (showing.length && !frame) frame = requestAnimationFrame(track);
        }
        function watchRows() {
            held = null;
            selectionY = undefined;
            if (!showing.length) return;
            bottomGap = parseFloat(getComputedStyle(pane).paddingTop);
            line = Math.round(parseFloat(getComputedStyle(header).top) + header.offsetHeight + 44);
            queue();
        }
        function refresh() {
            const paired = wide.matches && view.layout === 'index' && !main.hidden;
            const changed = main.classList.contains('has-exhibit') !== paired;
            main.classList.toggle('has-exhibit', paired);
            list.classList.remove('is-wheel-stepping');
            fromBelow = false;
            highlight(null);
            if (changed) {
                for (const {cover, card} of items) {
                    if (paired) frames.append(cover);
                    else card.prepend(cover);
                }
            }
            showing = paired ? items.filter(({card}) => !card.hidden) : [];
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
            const edge = header.getBoundingClientRect().bottom;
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
        function selectRow(target) {
            if (!showing.length || preview.contains(document.activeElement)) return;
            const card = target.closest('[data-project-card]');
            if (!card) return;
            const index = showing.findIndex(item => item.card === card);
            if (index < 0) return;
            selectionY = scrollY;
            if (held && held.index !== index) {
                held.index = Math.max(held.first, index);
                held.offset = 0;
            }
            highlight(showing[index]);
        }
        function restore(target) {
            if (!showing.length) return;
            distanceToStop(main.getBoundingClientRect());
            selectRow(target);
        }
        main.addEventListener('pointermove', event => {
            if (event.pointerType === 'touch') return;
            if (event.isTrusted) {
                const insideList = list.contains(event.target);
                pointerHovering = insideList;
                const moved = !lastPointer || event.clientX !== lastPointer.x || event.clientY !== lastPointer.y;
                if (!moved) return;
                if (performance.now() < scrollLockUntil) {
                    if (!scrollAnchor) scrollAnchor = { x: event.clientX, y: event.clientY };
                    if (Math.hypot(event.clientX - scrollAnchor.x, event.clientY - scrollAnchor.y) < 12) return;
                    scrollLockUntil = 0;
                    scrollAnchor = null;
                }
                lastPointer = { x: event.clientX, y: event.clientY };
                list.classList.remove('is-wheel-stepping');
                if (!insideList) return;
            }
            selectRow(event.target);
        }, {passive: true});
        list.addEventListener('pointerleave', () => {
            pointerHovering = false;
            list.classList.remove('is-wheel-stepping');
        }, {passive: true});
        main.addEventListener('focusin', event => {
            list.classList.remove('is-wheel-stepping');
            selectRow(event.target);
        });
        addEventListener('wheel', lockPointerForScroll, {passive: true});
        preview.addEventListener('focusout', queue);
        wide.addEventListener('change', refresh);
        addEventListener('scroll', queue, {passive: true});
        addEventListener('resize', watchRows);
        addEventListener('pageshow', queue);
        setLayout(view.layout === 'grid' ? 'grid' : 'index');
        return { refresh, watchRows, route, restore };
    }

    function initProjectTabs() {
        const main = byId('main-projects-group');
        const archive = byId('archive-projects-group');
        const list = byId('main-projects-list');
        const status = byId('home-project-count');
        const tabs = [...section.querySelectorAll('[data-project-tab]')];
        const projects = [...list.querySelectorAll('[data-project-card]')];
        const archiveCount = archive.querySelectorAll('article').length;
        const featuredCount = projects.filter(card => card.dataset.featured === 'true').length;
        const total = projects.length + archiveCount;
        const layout = initProjectLayout(main, projects);
        // Measure actual translated button widths. A native selector makes even
        // the last category visible without horizontal scrolling or clipped text.
        const rail = tabs[0].parentElement;
        const picker = document.createElement('label');
        const selectedName = document.createElement('span');
        const select = document.createElement('select');
        picker.className = 'project-picker';
        // The native picker fits before offscreen content and fonts have
        // been laid out. Only reveal the full row after it has been measured.
        rail.classList.add('is-compact');
        selectedName.setAttribute('aria-hidden', 'true');
        select.setAttribute('aria-label', rail.getAttribute('aria-label'));
        for (const tab of tabs) select.add(new Option(tab.textContent, tab.dataset.projectTab));
        picker.append(selectedName, select);
        rail.after(picker);
        function measure() {
            if (!rail.clientWidth) return;
            const heading = header.getBoundingClientRect().height + 'px';
            if (section.style.getPropertyValue('--work-heading') !== heading) {
                section.style.setProperty('--work-heading', heading);
                layout.watchRows();
            }
            const compact = rail.scrollWidth > rail.clientWidth + 1;
            const wasCompact = !picker.hidden;
            if (wasCompact === compact) return;
            const restore = rail.contains(document.activeElement) || document.activeElement === select;
            rail.classList.toggle('is-compact', compact);
            picker.hidden = !compact;
            if (restore) focusFilter();
        }
        // A font swap can change a label's width without resizing the rail.
        // Observe the labels too, so skipped content waits for its first layout.
        addEventListener('resize', measure);
        if (window.ResizeObserver) {
            // Resizing the preview can also change the observed section height.
            const sizes = new ResizeObserver(() => requestAnimationFrame(measure));
            for (const item of [header, rail, ...tabs]) sizes.observe(item);
        } else {
            document.fonts.addEventListener('loadingdone', measure);
        }
        const labels = {
            zh: {
                featured: `当前展示 ${featuredCount} 项代表作品，可切换全部 ${projects.length} 项主要项目与 ${archiveCount} 项课程创作`,
                main: n => `当前展示全部 ${n} 个主要项目`,
                filtered: n => `当前筛选显示 ${n} 个主要项目`,
                archive: `当前展示 ${archiveCount} 项课程项目与个人创作`,
                all: `当前展示全部 ${total} 个项目（${projects.length} 主要项目 · ${archiveCount} 课程与创作）`
            },
            en: {
                featured: `${featuredCount} featured works · ${projects.length} main projects · ${archiveCount} other projects`,
                main: n => `Showing all ${n} main projects`,
                filtered: n => `${n} projects in this category`,
                archive: `Showing ${archiveCount} other projects`,
                all: `Showing all ${total} projects (${projects.length} main · ${archiveCount} other)`
            },
            fr: {
                featured: `${featuredCount} projets sélectionnés · ${projects.length} principaux · ${archiveCount} autres`,
                main: n => `Les ${n} projets principaux`,
                filtered: n => `${n} projets dans cette catégorie`,
                archive: `${archiveCount} autres projets`,
                all: `Les ${total} projets (${projects.length} principaux · ${archiveCount} autres)`
            }
        }[language];

        function focusFilter() {
            const current = picker.hidden ? tabs.find(button => button.dataset.projectTab === view.tab) : select;
            current?.focus({preventScroll: true});
        }

        let lastTab;
        function apply(tab) {
            if (tab === lastTab) return;
            const reset = lastTab && section.getBoundingClientRect().top < -1;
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
            layout.refresh();
            select.value = tab;
            selectedName.textContent = select.selectedOptions[0]?.text || '';
            if (animate) {
                const group = main.hidden ? archive : list;
                group.getAnimations().forEach(effect => effect.cancel());
                group.animate([{opacity: .55}, {opacity: 1}], { duration: 160, easing: 'ease-out' });
            }
            if (reset) section.scrollIntoView({behavior: 'instant', block: 'start'});
        }

        select.addEventListener('change', () => apply(select.value));
        tabs.forEach(button => button.addEventListener('click', () => apply(button.dataset.projectTab)));
        apply(tabs.some(button => button.dataset.projectTab === view.tab) ? view.tab : 'all');
        requestAnimationFrame(measure);
        return layout;
    }

    return initProjectTabs();
}
