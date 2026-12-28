(() => {
    'use strict';
    const $ = id => document.getElementById(id);
    const locale = document.documentElement.lang;
    const t = {
        'zh-CN': {
            range: '结束日期必须晚于开始日期。', dates: '请填写开始和结束日期。', target: '请输入正整数目标积分。',
            ended: '该赛季已结束。调整日期后可查看日均所需积分。', amount: '请输入非零的整数。', floor: '积分已为零。',
            remove: '删除这条记录并重新计算积分？', removed: '已删除记录，积分已重新计算。', reset: '恢复默认设置并清空所有积分记录？',
            cleared: '计算器已重置。', saved: '已记录', zero: '当前积分已重置为 0。', gain: '积分增加', loss: '积分减少',
            temporary: '无法使用本地存储。本次更改仅在当前页面有效。'
        },
        en: {
            range: 'End date must be after the start date.', dates: 'Enter both dates.', target: 'Enter a positive whole number for your target.',
            ended: 'This season has ended. Update the dates to see your daily target.', amount: 'Enter a non-zero whole number.', floor: 'You already have zero points.',
            remove: 'Delete this entry and recalculate points?', removed: 'Entry deleted. Points recalculated.', reset: 'Restore the defaults and delete all records?',
            cleared: 'Calculator reset.', saved: 'Recorded', zero: 'Current points reset to zero.', gain: 'Points added', loss: 'Points deducted',
            temporary: 'Storage unavailable. Changes will only last until you leave this page.'
        },
        fr: {
            range: 'La date de fin doit suivre la date de début.', dates: 'Renseignez les deux dates.', target: 'L’objectif doit être un entier positif.',
            ended: 'La saison est terminée. Modifiez les dates pour voir votre objectif quotidien.', amount: 'Saisissez un entier non nul.', floor: 'Vous avez déjà zéro point.',
            remove: 'Supprimer cette entrée et recalculer les points ?', removed: 'Entrée supprimée et points recalculés.', reset: 'Rétablir les valeurs par défaut et effacer tout l’historique ?',
            cleared: 'Calculateur réinitialisé.', saved: 'Ajustement enregistré', zero: 'Points remis à zéro.', gain: 'Points ajoutés', loss: 'Points retirés',
            temporary: 'Stockage indisponible. Les modifications seront perdues lorsque vous quitterez la page.'
        }
    }[locale];
    const start = $('startDate'), end = $('endDate'), target = $('targetPoints'), amount = $('adjustInput');
    const settings = [start, end, target];
    const number = new Intl.NumberFormat(locale);
    const signed = new Intl.NumberFormat(locale, { signDisplay: 'exceptZero' });
    const date = new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const ranks = [...document.querySelectorAll('.rank-node')];
    const goal = Number(ranks.at(-2).dataset.limit);
    const historyKey = 'idvRankHistory';
    const planKey = 'idvRankPlan';
    let records = [];
    let points = 0;
    let canSave = true;

    function temporary() {
        canSave = false;
        $('storage-status').textContent = t.temporary;
    }

    function save(key, data) {
        if (!canSave) return;
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch {
            temporary();
        }
    }

    function restore() {
        try {
            const list = JSON.parse(localStorage.getItem(historyKey) || '[]');
            // Preserve the existing newest-first array and never replace unreadable records.
            if (!Array.isArray(list) || !list.every(r => r && Number.isSafeInteger(r.adjustValue)
                && Number.isFinite(Date.parse(r.timestamp)))) return temporary();
            records = list;
            const plan = JSON.parse(localStorage.getItem(planKey) || 'null');
            if (Array.isArray(plan) && plan.length === settings.length) {
                settings.forEach((input, i) => { input.value = plan[i]; });
            }
        } catch {
            temporary();
        }
    }

    function progress(id, value, max) {
        const track = $(id);
        const percent = max ? Math.min(100, 100 * value / max) : 0;
        track.style.transform = `scaleX(${percent / 100})`;
        track.parentElement.setAttribute('aria-valuenow', Math.round(percent));
        return number.format(Math.round(percent)) + '%';
    }

    function updateRank() {
        progress('rankProgressBar', points, goal);
        $('rankPointsDisplay').textContent = number.format(points);
        let previous = 0;
        for (const node of ranks) {
            const limit = Number(node.dataset.limit);
            const final = !limit;
            const reached = points > previous || previous === 0;
            const active = reached && (final || points <= limit);
            const span = limit - previous;
            const earned = points - previous;
            const ratio = !reached ? 0 : final ? 1 : Math.min(1, earned / span);
            const stars = Math.floor(5 * ratio);
            node.querySelector('.rank-stars').textContent = '★'.repeat(stars) + '☆'.repeat(5 - stars);
            node.classList.toggle('completed-rank-node', ratio === 1);
            if (active) {
                node.setAttribute('aria-current', 'step');
                $('currentRankDisplay').textContent = node.querySelector('.rank-label').textContent;
                $('currentRankProgress').textContent = final ? '100%' : `${Math.round(ratio * 100)}% (${earned}/${span})`;
            } else node.removeAttribute('aria-current');
            previous = limit;
        }
    }

    function calculate() {
        // Date inputs describe local calendar days. Use UTC day numbers to avoid DST changes.
        const now = new Date();
        const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
        const from = Date.parse(start.value), until = Date.parse(end.value);
        const validDates = from < until;
        const days = validDates ? Math.max(0, (until - Math.max(today, from)) / 86400000) : 0;
        const value = Number(target.value);
        const validTarget = value > 0 && Number.isSafeInteger(value);
        const message = !start.value || !end.value ? t.dates : !validDates ? t.range : !validTarget ? t.target : !days ? t.ended : '';
        $('season-status').textContent = message;
        start.setAttribute('aria-invalid', String(!start.value));
        end.setAttribute('aria-invalid', String(!end.value || Boolean(start.value && !validDates)));
        target.setAttribute('aria-invalid', String(!validTarget));
        $('daysRemaining').textContent = validDates ? number.format(days) : '—';
        $('dailyPoints').textContent = days && validTarget ? number.format(Math.ceil(Math.max(0, value - points) / days)) : '—';
        $('totalPoints').textContent = validTarget ? number.format(value) : '—';
        const percent = progress('progressBar', points, validTarget ? value : 0);
        $('progressPercentage').textContent = validTarget ? percent : '—';
        $('progressPoints').textContent = number.format(points) + '/' + $('totalPoints').textContent;
        return validDates && validTarget;
    }

    function historyRow(record) {
        const row = $('history-row').content.firstElementChild.cloneNode(true);
        const delta = signed.format(record.adjustValue);
        const when = row.querySelector('time');
        when.dateTime = record.timestamp;
        when.textContent = date.format(new Date(record.timestamp));
        row.querySelector('strong').textContent = delta;
        row.querySelector('strong').title = record.reset ? t.zero : record.adjustValue > 0 ? t.gain : t.loss;
        row.querySelector('span').textContent = number.format(record.newTotal);
        const button = row.querySelector('button');
        button.setAttribute('aria-label', `${button.title} · ${delta} · ${when.textContent}`);
        return row;
    }

    function display() {
        const list = $('historyList');
        const rows = document.createDocumentFragment();
        points = 0;
        // Replaying from the oldest change keeps later balances correct after a deletion.
        for (let i = records.length - 1; i >= 0; i--) {
            const record = records[i];
            if (record.reset) record.adjustValue = -points;
            points = Math.max(0, points + record.adjustValue);
            record.newTotal = points;
            rows.prepend(historyRow(record));
        }
        list.replaceChildren(rows);
        updateSummary();
    }

    function updateSummary() {
        $('emptyHistoryMessage').hidden = records.length > 0;
        $('historyCount').textContent = number.format(records.length);
        $('currentPointsDisplay').textContent = $('manualPointsDisplay').textContent = number.format(points);
        calculate();
        updateRank();
    }

    function notify(text, error = false) {
        $('notificationText').textContent = text;
        $('notificationIcon').className = error ? 'fa fa-circle-exclamation' : 'fa fa-check';
        $('notification').classList.toggle('is-error', error);
        amount.setAttribute('aria-invalid', String(error));
    }

    function persist(text) {
        save(historyKey, records);
        notify(text);
    }

    function adjust(value, reset = false) {
        if (!value || !Number.isSafeInteger(value) || !Number.isSafeInteger(points + value)) return notify(t.amount, true);
        const delta = Math.max(-points, value);
        if (!delta) return notify(t.floor, true);
        const now = new Date();
        records.unshift({
            id: now.getTime(), timestamp: now.toISOString(), adjustValue: delta,
            note: delta > 0 ? t.gain : t.loss, ...(reset ? { reset: true } : {})
        });
        points += delta;
        records[0].newTotal = points;
        $('historyList').prepend(historyRow(records[0]));
        updateSummary();
        persist(reset ? t.zero : `${t.saved} ${signed.format(delta)}`);
        $('historyList').scrollTop = 0;
        if (!reset) amount.value = value > 0 ? '50' : '-30';
    }

    for (const input of settings) {
        input.addEventListener('input', () => {
            if (calculate()) save(planKey, settings.map(field => field.value));
        });
    }
    $('adjust-form').addEventListener('submit', event => {
        event.preventDefault();
        adjust(Number(amount.value));
    });
    amount.addEventListener('input', () => amount.removeAttribute('aria-invalid'));
    $('negate').addEventListener('click', () => {
        amount.value = -Number(amount.value || 0);
        amount.removeAttribute('aria-invalid');
        amount.focus();
    });
    $('resetManualBtn').addEventListener('click', () => points ? adjust(-points, true) : notify(t.floor));
    $('historyList').addEventListener('click', event => {
        const button = event.target.closest('.delete-history-btn');
        if (!button || !confirm(t.remove)) return;
        const index = Array.prototype.indexOf.call($('historyList').children, button.closest('li'));
        records.splice(index, 1);
        display();
        persist(t.removed);
        const next = $('historyList').children[Math.min(index, records.length - 1)];
        (next?.querySelector('button') || amount).focus();
    });
    $('resetBtn').addEventListener('click', () => {
        if (records.length && !confirm(t.reset)) return;
        for (const input of [...settings, amount]) input.value = input.defaultValue;
        records = [];
        save(planKey, null);
        display();
        persist(t.cleared);
    });
    restore();
    display();
})();
