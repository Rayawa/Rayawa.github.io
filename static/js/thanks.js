// The desktop dedication precedes the seven numbered sections. Phones keep
// the original cover and continuous list, with native document scrolling.
(() => {
    const desktop = matchMedia('(min-width: 801px) and (min-height: 521px), (min-width: 960px) and (hover: hover)');
    const list = document.getElementById('thanks-list');
    const opening = list.querySelector('.thanks-opening');
    const groups = Array.from(list.querySelectorAll('.thanks-group'));
    const links = Array.from(document.querySelectorAll('.thanks-index a'));
    const last = groups.length - 1;
    let current = -1;
    let active = opening;
    let reading = fromHash();
    let gesture, touch, listeners;
    let nextRepeat = 0;

    function cancel() {
        gesture = touch = null;
        nextRepeat = 0;
    }

    function fromHash() {
        return groups.findIndex(group => '#' + group.id === location.hash);
    }

    function show(index, updateURL = true, fromBelow = false) {
        if (index < -1 || index > last) return;
        current = index;
        active = groups[current] || opening;
        opening.hidden = active !== opening;
        list.style.setProperty('--group-index', current);
        groups.forEach((group, i) => {
            group.hidden = i !== current;
            if (i === current) links[i].setAttribute('aria-current', 'step');
            else links[i].removeAttribute('aria-current');
        });
        active.scrollTop = fromBelow ? active.scrollHeight : 0;
        // Wheel and key presses should not fill the browser's Back history.
        const hash = index < 0 ? '' : '#' + active.id;
        if (updateURL && location.hash !== hash) {
            history.replaceState(history.state, '', hash || location.pathname + location.search);
        }
    }

    function canScroll(direction) {
        return direction > 0
            ? active.scrollTop < active.scrollHeight - active.clientHeight - 1
            : active.scrollTop > 1;
    }

    function step(direction) {
        // Finish a long translation at high text zoom before turning the page.
        if (canScroll(direction)) {
            active.scrollBy(0, direction * active.clientHeight * .78);
        } else {
            show(current + direction, true, direction < 0);
        }
    }

    function wheel(event) {
        touch = null;
        const dy = sectionInput.wheelPixels(event);
        if (!dy || sectionInput.nativeInput(event)) return;
        event.preventDefault();
        const direction = Math.sign(dy);
        const now = performance.now();
        // A new gesture can interrupt a fade. Keep filtering the ongoing
        // flick, but don't swallow a separate turn back to the opening.
        const blocked = gesture?.sign === direction && event.timeStamp - gesture.time <= sectionInput.wheelGap &&
            now < gesture.turnEnd + (gesture.continued ? sectionInput.restMs : 0);
        gesture = sectionInput.chargeWheel(gesture, dy, event.timeStamp, {
            blocked, atEdge: !canScroll(direction)
        });
        if (!gesture.ready) return;
        if (!gesture.spent) {
            const travel = dy + gesture.remainder;
            const before = active.scrollTop;
            active.scrollTop += travel;
            gesture.remainder = travel - (active.scrollTop - before);
            gesture.spent = !canScroll(direction);
            return;
        }
        gesture.turnEnd = now + sectionInput.turnMs;
        gesture.continued = false;
        gesture.remainder = 0;
        step(direction);
    }

    function keydown(event) {
        gesture = touch = null;
        if (sectionInput.nativeInput(event) || (event.shiftKey && event.key !== ' ')) return;
        const direction = sectionInput.keyDirection(event) ||
            (event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0);
        if (!direction && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        if (event.repeat && performance.now() < nextRepeat) return;
        nextRepeat = performance.now() + sectionInput.turnMs;
        if (direction) step(direction);
        else show(event.key === 'Home' ? -1 : last);
        if (event.target.closest?.('.thanks-index')) {
            (links[current] || document.getElementById('main-content')).focus({ preventScroll: true });
        }
    }

    function touchstart(event) {
        cancel();
        if (event.touches.length !== 1 || sectionInput.nativeInput(event)) return;
        const finger = event.touches[0];
        touch = { x: finger.clientX, y: finger.clientY, top: active.scrollTop };
    }

    function touchend(event) {
        const start = touch;
        touch = null;
        if (!start || event.touches.length || sectionInput.nativeInput(event)) return;
        // Allow native panning inside an overflowing group and pinch zoom anywhere.
        if (Math.abs(active.scrollTop - start.top) > 1) return;
        const finger = event.changedTouches[0];
        const dy = start.y - finger.clientY;
        if (Math.abs(dy) < sectionInput.swipeDistance || Math.abs(dy) <= Math.abs(start.x - finger.clientX)) return;
        step(Math.sign(dy));
    }

    // Text wraps at the new width before the media query fires. Remember the
    // last mobile reading position while the old section boundaries are valid.
    function rememberReadingPosition() {
        if (desktop.matches) return;
        const line = document.getElementById('navbar').offsetHeight +
            parseFloat(getComputedStyle(groups[0]).scrollMarginTop) + 16;
        reading = groups.findLastIndex(group => group.getBoundingClientRect().top <= line);
    }

    function layout(change) {
        cancel();
        listeners?.abort();
        if (!desktop.matches) {
            document.documentElement.classList.remove('thanks-stage');
            list.removeAttribute('aria-live');
            opening.hidden = true;
            groups.forEach(group => { group.hidden = false; });
            links.forEach(link => link.removeAttribute('aria-current'));
            reading = fromHash();
            if (reading >= 0) groups[reading].scrollIntoView({ behavior: 'instant' });
            return;
        }

        document.documentElement.classList.add('thanks-stage');
        window.scrollTo(0, 0);
        show(reading, Boolean(change));
        list.setAttribute('aria-live', 'polite');
        listeners = new AbortController();
        const { signal } = listeners;
        window.addEventListener('wheel', wheel, { signal, passive: false });
        window.addEventListener('keydown', keydown, { signal });
        window.addEventListener('touchstart', touchstart, { signal, passive: true });
        window.addEventListener('touchend', touchend, { signal, passive: true });
        for (const type of ['pointerdown', 'touchcancel', 'pagehide', 'popstate']) {
            window.addEventListener(type, cancel, { signal, passive: true });
        }
    }

    for (const group of list.children) {
        group.querySelectorAll('h2, p, dt, li, small, a').forEach((item, i) => {
            item.style.setProperty('--order', Math.min(i, 9));
        });
    }
    window.addEventListener('scroll', rememberReadingPosition, { passive: true });
    window.addEventListener('hashchange', () => {
        cancel();
        if (desktop.matches) show(fromHash(), false);
    });
    desktop.addEventListener('change', layout);
    if (desktop.matches) layout();
})();
