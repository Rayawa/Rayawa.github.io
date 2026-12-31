(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const app = $('xxh-app');
    const intro = $('xxh-intro');
    const config = JSON.parse($('xxh-config').textContent);
    const keywords = Object.entries(config.keywords);
    const format = new Intl.NumberFormat(document.documentElement.lang, {maximumFractionDigits: 2});
    const clone = id => $(id).content.firstElementChild.cloneNode(true);
    let blank;
    let first;

    function show(view) {
        app.replaceChildren(view);
        view.querySelector('h1').focus({preventScroll: true});
        window.scrollTo({top: 0, behavior: 'instant'});
    }

    // Draw once. Both rounds clone this pristine, detached form in the same order.
    function draw() {
        const form = clone('xxh-round');
        for (const group of form.querySelectorAll('.xxh-module')) {
            const count = Number(group.dataset.take);
            const pool = [...group.querySelectorAll('.xxh-question')];
            if (!count || count >= pool.length) continue;
            for (let i = pool.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [pool[i], pool[j]] = [pool[j], pool[i]];
            }
            for (const field of pool.splice(count)) field.remove();
            group.append(...pool);
        }
        return form;
    }

    function keyword(text) {
        const normalized = text.toLowerCase();
        return keywords.find(([, terms]) => terms.some(term => normalized.includes(term.toLowerCase())))?.[0] ?? text;
    }

    function textAnswer(input, text) {
        // A ranking compares all three positions, even when the same words appear.
        if (input.id === 'xxh-baseValue-0') {
            const order = text.normalize('NFKC').toLowerCase().split(/\s*[>,、→]\s*/);
            return order.length === 3 ? order.map(keyword).join('>') : text;
        }
        // Match explicit opposition before its embedded positive keyword.
        if (input.id.startsWith('xxh-social-')) {
            if (/不(?:太|怎么)?(?:支持|赞同|同意|认可|应该)/.test(text)) return '反对';
            if (/\b(?:disagree|disapprove|(?:not|don['’]t) (?:support|agree|approve)|should(?:n['’]t| not))\b/i.test(text)) return 'oppose';
            if (/\b(?:désaccord|pas (?:d['’]accord|pour))\b/i.test(text)) return 'opposé';
        }
        return keyword(text);
    }

    // The counter, inline messages and submission all use the same validity rules.
    function read(field) {
        const input = field.querySelector('input');
        if (input.type === 'radio') {
            const checked = field.querySelector(':checked');
            return checked ? {value: checked.value} : {error: config.required};
        }
        if (input.type === 'text') {
            const text = input.value.trim();
            if (!text) return {error: config.required};
            if (text.length > input.maxLength) return {error: config.length};
            return {value: textAnswer(input, text)};
        }
        if (field.dataset.type === 'num100') {
            const inputs = [...field.querySelectorAll('input')];
            if (inputs.every(el => el.validity.valueMissing && !el.validity.badInput)) return {error: config.required};
            const [a, b] = inputs.map(el => el.valueAsNumber);
            if (inputs.some(el => !el.validity.valid) || a + b !== 100) return {error: config.ratio};
            return {value: [a, b]};
        }
        if (input.validity.badInput) return {error: config.integer};
        if (input.value === '') return {error: config.required};
        const n = input.valueAsNumber;
        if (!Number.isSafeInteger(n) || n < 0) return {error: config.integer};
        return {value: n};
    }

    function feedback(field, error) {
        field.classList.toggle('xxh-invalid', Boolean(error));
        field.querySelector('.xxh-error').textContent = error || '';
        for (const input of field.querySelectorAll('input')) {
            if (error) input.setAttribute('aria-invalid', 'true');
            else input.removeAttribute('aria-invalid');
        }
    }

    function jump(field) {
        const control = field.querySelector('input') || field;
        control.focus({preventScroll: true});
        field.scrollIntoView({block: 'center', behavior: 'instant'});
    }

    function round() {
        const form = blank.cloneNode(true);
        const fields = [...form.querySelectorAll('.xxh-question')];
        const complete = new Set();
        const progress = form.querySelector('progress');
        const next = form.querySelector('#xxh-jump');
        const counter = form.querySelector('#xxh-progress-text');
        form.querySelector('h1').textContent = config.rounds[first ? 1 : 0];
        progress.max = fields.length;

        function updateCount() {
            progress.value = complete.size;
            counter.textContent = complete.size + '/' + fields.length;
            next.title = complete.size < fields.length ? config.next : config.finish;
            next.setAttribute('aria-label', counter.textContent + ' · ' + next.title);
        }
        updateCount();
        next.addEventListener('click', () => jump(fields.find(field => !complete.has(field)) || $('xxh-submit')));

        form.addEventListener('input', event => {
            const input = event.target;
            const field = input.closest('.xxh-question');
            if (!field) return;
            protect();
            if (field.dataset.type === 'num100') {
                const other = [...field.querySelectorAll('input')].find(el => el !== input);
                other.value = input.validity.valid ? 100 - input.valueAsNumber : '';
            }
            const {error} = read(field);
            if (error) complete.delete(field);
            else complete.add(field);
            if (error !== config.required || field.classList.contains('xxh-invalid')) feedback(field, error);
            updateCount();
        });

        form.addEventListener('submit', event => {
            event.preventDefault();
            const answers = fields.map(field => {
                const {value, error} = read(field);
                feedback(field, error);
                if (error) complete.delete(field);
                else complete.add(field);
                return value;
            });
            updateCount();
            if (complete.size < fields.length) {
                jump(form.querySelector('.xxh-invalid'));
                return;
            }
            if (!first) {
                first = answers;
                protect();
                // Remove all of A's controls before handing the device to B.
                show(clone('xxh-transition'));
                $('xxh-ready').addEventListener('click', round);
                return;
            }
            const results = score(blank, first, answers);
            first = blank = null;
            unprotect();
            showResults(results);
        });
        show(form);
    }

    function agreement(a, b) {
        // The two percentages are complements, so the differences are identical.
        if (Array.isArray(a)) {
            const gap = Math.abs(a[0] - b[0]);
            return gap <= 10 ? 1 : (100 - gap) / 100;
        }
        return a === b ? 1 : 0;
    }

    // Divide each dimension equally across its topics. Keep the full precision
    // of thirds until display, or three equal parts of 40 add up to 39.9.
    function score(form, a, b) {
        let index = 0;
        return [...form.querySelectorAll('.xxh-section')].map(section => {
            const groups = [...section.querySelectorAll('.xxh-module')];
            const maximum = Number(section.dataset.max);
            const weight = maximum / groups.length;
            const topics = groups.map(group => {
                const fields = group.querySelectorAll('.xxh-question');
                let matches = 0;
                for (let i = 0; i < fields.length; i++, index++) matches += agreement(a[index], b[index]);
                return {label: group.querySelector('h3').textContent, points: matches / fields.length * weight, maximum: weight};
            });
            return {label: section.querySelector('h2').textContent, points: sum(topics), maximum, topics};
        });
    }

    function sum(rows) {
        return rows.reduce((total, row) => total + row.points, 0);
    }

    function showResults(results) {
        const view = clone('xxh-result');
        const total = sum(results);
        view.querySelector('.xxh-score-num').textContent = format.format(total);
        view.querySelector('.xxh-score-ring').style.strokeDashoffset = 100 - total;
        function add(list, row) {
            const term = document.createElement('dt');
            term.textContent = row.label;
            const value = document.createElement('dd');
            const max = document.createElement('span');
            max.textContent = ' / ' + format.format(row.maximum);
            value.append(format.format(row.points), max);
            const pair = document.createElement('div');
            pair.append(term, value);
            if (row.topics) pair.style.setProperty('--portion', (row.points / row.maximum));
            list.append(pair);
        }
        const dimensions = view.querySelector('.xxh-dim-scores');
        const details = view.querySelector('.xxh-detail-grid');
        for (const result of results) {
            add(dimensions, result);
            for (const topic of result.topics) add(details, topic);
        }
        show(view);
        $('xxh-retry').addEventListener('click', () => show(intro));
    }

    function warn(event) {
        event.preventDefault();
        event.returnValue = true;
    }

    function refresh(event) {
        if (window.confirm(config.refresh)) unprotect();
        else event.preventDefault();
    }

    // Attach the unload guard only while an answer could be lost, including handoff.
    function protect() {
        window.addEventListener('beforeunload', warn);
        window.addEventListener('xxh-refresh-check', refresh);
    }

    function unprotect() {
        window.removeEventListener('beforeunload', warn);
        window.removeEventListener('xxh-refresh-check', refresh);
    }

    $('xxh-start').addEventListener('click', () => {
        blank = draw();
        round();
    });
    $('xxh-fallback').remove();
    $('xxh-start').hidden = false;
})();
