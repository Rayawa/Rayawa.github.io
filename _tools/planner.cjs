// Generate the same accessible controls for all three editions. Rank boundaries
// live in the markup, so the client does not have to guess them from a label.
const copy = {
    'zh-CN': {
        season: '赛季设置', start: '开始日期', end: '结束日期', target: '目标积分',
        results: '计算结果', days: '剩余天数', daily: '日均所需积分', points: '当前积分',
        progress: '积分进度', ratio: '当前积分/目标积分', rank: '当前段位进度', goal: '目标',
        ranks: ['四阶', '五阶', '六阶'], rankProgress: '当前进度',
        rule: '四阶每 20 分点亮一颗星，五阶每 30 分点亮一颗星。每个小段位共 5 颗星。',
        adjustment: '积分调整', manual: '手动调整当前积分', input: '段位分输入', example: '输入调整值，如 +10 或 -3',
        apply: '提交调整', negate: '切换加分和减分', zero: '重置当前积分', reset: '重置计算器',
        history: '调整历史记录', empty: '暂无调整记录', hint: '调整积分后，记录将显示在这里',
        storage: '记录只保存在当前浏览器。', remove: '删除这条积分调整记录',
        disabled: '请启用 JavaScript 查看计算结果并记录积分。'
    },
    en: {
        season: 'Season settings', start: 'Start date', end: 'End date', target: 'Target points',
        results: 'Results', days: 'Days left', daily: 'Points per day', points: 'Current points',
        progress: 'Points progress', ratio: 'current / target', rank: 'Current rank progress', goal: 'Target',
        ranks: ['IV-', 'V-', 'VI-'], rankProgress: 'Current progress',
        rule: 'Each division has five stars. Earn one star every 20 points in tier IV and every 30 points in tier V.',
        adjustment: 'Points adjustment', manual: 'Adjust current points manually', input: 'Rank point input', example: 'Enter a change, e.g. +10 or -3',
        apply: 'Apply adjustment', negate: 'Switch between adding and subtracting points', zero: 'Reset current points', reset: 'Reset calculator',
        history: 'Adjustment history', empty: 'No adjustments yet', hint: 'Your records will appear here after you adjust points',
        storage: 'Records are saved in this browser only.', remove: 'Delete this adjustment',
        disabled: 'Enable JavaScript to calculate your progress and log points.'
    },
    fr: {
        season: 'Paramètres de la saison', start: 'Date de début', end: 'Date de fin', target: 'Objectif en points',
        results: 'Résultats', days: 'Jours restants', daily: 'Points par jour', points: 'Points actuels',
        progress: 'Progression', ratio: 'points / objectif', rank: 'Progression du rang', goal: 'Objectif',
        ranks: ['IV-', 'V-', 'VI-'], rankProgress: 'Progression actuelle',
        rule: 'Chaque division compte cinq étoiles. Vous gagnez une étoile tous les 20 points au rang IV et tous les 30 points au rang V.',
        adjustment: 'Ajustement des points', manual: 'Modifier les points actuels', input: 'Points à ajouter ou à retirer', example: 'Ex. +10 ou -3',
        apply: 'Appliquer', negate: 'Inverser le signe des points', zero: 'Remettre les points à zéro', reset: 'Réinitialiser le calculateur',
        history: 'Historique', empty: 'Aucun ajustement', hint: 'Vos ajustements apparaîtront ici.',
        storage: 'Les données restent dans ce navigateur.', remove: 'Supprimer cet ajustement',
        disabled: 'Activez JavaScript pour calculer votre progression et enregistrer vos points.'
    }
};

function ladder(t) {
    const divisions = ['V', 'IV', 'III', 'II', 'I'];
    return [100, 200, 300, 400, 500, 650, 800, 950, 1100, 1250, null].map((limit, i, limits) => {
        const tier = Math.floor(i / 5);
        const division = divisions[i % 5];
        const range = limit ? `${i ? limits[i - 1] + 1 : 0}-${limit}` : t.goal;
        return `          <li class="rank-node"${limit ? ` data-limit="${limit}"` : ''}>
            <span class="rank-circle" aria-hidden="true">${4 + tier}${division}</span>
            <span class="rank-label">${t.ranks[tier]}${division}</span>
            <span class="rank-stars" aria-hidden="true">☆☆☆☆☆</span>
            <span>${range}</span>
          </li>`;
    }).join('\n');
}

function planner(lang) {
    const t = copy[lang];
    const stats = [['daysRemaining', t.days], ['dailyPoints', t.daily], ['currentPointsDisplay', t.points], ['totalPoints', t.target]];
    return `  <div class="planner">
      <noscript>${t.disabled}</noscript>
      <section aria-labelledby="season-title">
        <h2 id="season-title">${t.season}</h2>
        <div class="planner-settings">
          <label>${t.start}<input type="date" id="startDate" required value="2025-11-27" aria-describedby="season-status"></label>
          <label>${t.end}<input type="date" id="endDate" required value="2026-02-05" aria-describedby="season-status"></label>
          <label>${t.target}<input type="number" id="targetPoints" required min="1" step="1" value="1250" aria-describedby="season-status"></label>
        </div>
        <p id="season-status" role="status"></p>
      </section>
      <section aria-labelledby="results-title">
        <h2 id="results-title">${t.results}</h2>
        <dl class="planner-stats">
${stats.map(([id, label]) => `          <div><dt>${label}</dt><dd id="${id}">—</dd></div>`).join('\n')}
        </dl>
        <div class="planner-row">
          <p>${t.progress} <span>(${t.ratio})</span></p>
          <p><span id="progressPoints">—</span> <strong id="progressPercentage">—</strong></p>
        </div>
        <div class="planner-track" role="progressbar" aria-label="${t.progress}"><div id="progressBar"></div></div>
      </section>
      <div class="planner-log">
        <section aria-labelledby="adjust-title">
          <h2 id="adjust-title">${t.adjustment}</h2>
          <div class="planner-row">
            <span>${t.manual}</span>
            <strong id="manualPointsDisplay">0</strong>
          </div>
          <form id="adjust-form" novalidate>
            <label for="adjustInput">${t.input}</label>
            <div class="planner-controls">
              <button type="button" id="negate" aria-label="${t.negate}" title="${t.negate}">±</button>
              <input type="number" id="adjustInput" aria-describedby="notification" placeholder="${t.example}" step="1" value="50" required>
              <button type="submit" id="applyAdjustBtn">${t.apply}</button>
              <button type="button" id="resetManualBtn" aria-label="${t.zero}" title="${t.zero}"><i class="fa fa-rotate-left" aria-hidden="true"></i></button>
            </div>
          </form>
          <p id="notification" role="status"><i id="notificationIcon" aria-hidden="true"></i><span id="notificationText"></span></p>
        </section>
        <section aria-labelledby="history-title">
          <h2 id="history-title">${t.history} <span id="historyCount">0</span></h2>
          <p id="storage-status" role="status">${t.storage}</p>
          <p id="emptyHistoryMessage">${t.empty}<span>${t.hint}</span></p>
          <ol id="historyList" aria-labelledby="history-title"></ol>
          <template id="history-row">
            <li class="history-item">
              <strong></strong><time></time><span></span>
              <button type="button" class="delete-history-btn" aria-label="${t.remove}" title="${t.remove}"><i class="fa fa-trash" aria-hidden="true"></i></button>
            </li>
          </template>
        </section>
      </div>
      <section aria-labelledby="rank-title">
        <div class="planner-row">
          <h2 id="rank-title">${t.rank}</h2>
          <p>${t.points} <span id="rankPointsDisplay">0</span> · <strong id="currentRankDisplay"></strong></p>
        </div>
        <div class="planner-track" role="progressbar" aria-labelledby="rank-title"><div id="rankProgressBar"></div></div>
        <ol class="rank-ladder">
${ladder(t)}
        </ol>
        <p>${t.rankProgress} <strong id="currentRankProgress">—</strong></p>
        <p class="rank-rule">${t.rule}</p>
      </section>
      <button id="resetBtn" type="button">${t.reset}</button>
    </div>`;
}

module.exports = { planner };
