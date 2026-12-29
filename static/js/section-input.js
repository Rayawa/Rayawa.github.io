// Shared input rules for the home chapters and the fixed credits screen.
// Each page decides how to display a turn and where native scrolling resumes.
const sectionInput = (() => {
    const menu = document.getElementById('home-nav-links');
    const threshold = 48;
    const wheelGap = 200;

    function nativeInput(e) {
        return document.hidden || window.visualViewport?.scale > 1 || menu?.classList.contains('is-open') ||
            e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey ||
            e.target.closest?.('input, textarea, select, [contenteditable], dialog');
    }

    function keyDirection(e) {
        if (e.key === ' ') {
            if (e.target.closest?.('button, [role="button"]')) return 0;
            return e.shiftKey ? -1 : 1;
        }
        if (e.shiftKey) return 0;
        if (e.key === 'ArrowDown' || e.key === 'PageDown') return 1;
        if (e.key === 'ArrowUp' || e.key === 'PageUp') return -1;
        return 0;
    }

    function wheelPixels(e) {
        if (!e.cancelable || e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return 0;
        return e.deltaY * (e.deltaMode === 1 ? 24 : e.deltaMode === 2 ? innerHeight : 1);
    }

    function chargeWheel(gesture, dy, time, { blocked, atEdge }) {
        const sign = Math.sign(dy);
        const amount = Math.abs(dy);
        // A busy renderer can batch trailing samples for a whole transition.
        // Keep the direction and decay history while that turn is in flight.
        const tail = gesture?.spent && gesture.decaying && (amount < gesture.last || amount < threshold);
        const expired = time - gesture?.time > (tail ? 600 : wheelGap);
        if (gesture?.sign !== sign || (expired && !blocked)) {
            gesture = { sign, charge: 0, remainder: 0 };
        }
        const fading = amount < gesture.last;
        if (fading) gesture.decaying = true;
        gesture.last = amount;
        gesture.time = time;
        gesture.ready = false;
        if (blocked) {
            gesture.continued = true;
            gesture.spent = true;
            gesture.charge = 0;
            return gesture;
        }
        // A merged pair of decreasing samples can look like new acceleration.
        // Require sustained input once the tail of a flick begins.
        if (atEdge || gesture.spent) {
            const damped = gesture.spent && gesture.decaying;
            const step = damped ? Math.min(amount, threshold / 4) : amount;
            gesture.charge = damped && fading ? 0 : gesture.charge + step;
            if (gesture.charge < threshold) return gesture;
            gesture.charge = 0;
            gesture.spent = atEdge;
        }
        gesture.ready = true;
        return gesture;
    }

    return { nativeInput, keyDirection, wheelPixels, chargeWheel, wheelGap, turnMs: 460, restMs: 140, swipeDistance: 72 };
})();
