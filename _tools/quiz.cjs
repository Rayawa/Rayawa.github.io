// The initial description and inactive templates are static in each edition.
const { POOLS, KEYWORD_MATCH } = require('./questions.cjs');

const copy = {
    zh: {
        heroTitle: "xxh的感情契合度测试",
        heroDesc: "两个人在同一台设备上轮流匿名作答。答完两轮后，可以对照价值观、生活方式和附加议题三个维度的得分，查看总分与分项明细。",
        privacyNote: "答案只在当前页面处理，不会上传。",
        category: "网页",
        backToProjects: "返回项目列表",
        startBtn: "开始测试",
        personA: "A",
        personB: "B",
        roundLabel: "第 {n} 轮：{who}",
        submitBtn: "提交本轮",
        aloneLabel: "独处",
        togetherLabel: "陪伴",
        transitionMsg: "第一轮完成，请将设备交给 {who}。",
        readyBtn: "继续",
        resultTitle: "结果总览",
        detailTitle: "分项明细",
        retryBtn: "重新测试",
        validationRequired: "请先完成该题",
        validationNum100: "请输入两个和为 100 的非负整数。",
        validationNumSingle: "请输入非负整数",
        validationTextLen: "请输入简短回答（最多 50 字）",
        confirmRefresh: "当前答案将丢失，确定刷新页面吗？",
        placeholder: "请输入",
        sections: {
            value: "价值观",
            life: "生活方式",
            add: "附加议题"
        },
        modules: {
            baseValue: "核心价值观",
            money: "金钱观",
            boundary: "边界感",
            conflict: "冲突处理",
            routine: "作息习惯",
            hobby: "兴趣社交",
            emotion: "情绪处理",
            social: "社会议题",
            evaluate: "相互评价"
        },
        script: "请启用 JavaScript 并刷新页面后开始测试。",
        next: "跳到第一道未完成的题",
        finish: "跳到提交按钮",
        progress: "本轮已完成题数"
    },
    en: {
        heroTitle: "Relationship Compatibility Test",
        heroDesc: "Take turns answering the same questions anonymously on one device. You’ll see a joint score and a breakdown covering values, lifestyle and other topics.",
        privacyNote: "Your answers stay on this page and are never uploaded.",
        category: "Web",
        backToProjects: "Back to projects",
        startBtn: "Start test",
        personA: "Person A",
        personB: "Person B",
        roundLabel: "Round {n}: {who}",
        submitBtn: "Submit this round",
        aloneLabel: "Alone",
        togetherLabel: "Together",
        transitionMsg: "Round one is complete. Please hand the device to {who}.",
        readyBtn: "Continue",
        resultTitle: "Results overview",
        detailTitle: "Scores by topic",
        retryBtn: "Try again",
        validationRequired: "Please answer this question",
        validationNum100: "Enter two non-negative whole numbers that add up to 100.",
        validationNumSingle: "Enter a non-negative integer",
        validationTextLen: "Enter a short answer of at most 50 characters",
        confirmRefresh: "Your current answers will be lost. Refresh anyway?",
        placeholder: "Your answer",
        sections: {
            value: "Values",
            life: "Lifestyle",
            add: "Additional topics"
        },
        modules: {
            baseValue: "Core values",
            money: "Money",
            boundary: "Boundaries",
            conflict: "Conflict",
            routine: "Daily routine",
            hobby: "Interests and friends",
            emotion: "Emotional response",
            social: "Social issues",
            evaluate: "Mutual impressions"
        },
        script: "Enable JavaScript and reload the page to start the test.",
        next: "Go to the first unfinished question",
        finish: "Go to the submit button",
        progress: "Questions completed this round"
    },
    fr: {
        heroTitle: "Test de compatibilité amoureuse",
        heroDesc: "Répondez à deux, à tour de rôle et anonymement, sur le même appareil. Comparez ensuite vos scores par thème : valeurs, mode de vie et sujets complémentaires.",
        privacyNote: "Vos réponses restent sur cette page et ne sont jamais envoyées.",
        category: "Web",
        backToProjects: "Retour aux projets",
        startBtn: "Commencer",
        personA: "Personne A",
        personB: "Personne B",
        roundLabel: "Tour {n} : {who}",
        submitBtn: "Valider ce tour",
        aloneLabel: "Seul",
        togetherLabel: "Ensemble",
        transitionMsg: "Le premier tour est terminé. Passez l’appareil à {who}.",
        readyBtn: "Continuer",
        resultTitle: "Vue des résultats",
        detailTitle: "Détail par thème",
        retryBtn: "Recommencer",
        validationRequired: "Répondez à cette question",
        validationNum100: "Saisissez deux entiers positifs ou nuls dont la somme vaut 100.",
        validationNumSingle: "Saisissez un entier positif ou nul",
        validationTextLen: "Saisissez une réponse courte de 50 caractères au maximum",
        confirmRefresh: "Vos réponses actuelles seront perdues. Actualiser quand même ?",
        placeholder: "Votre réponse",
        sections: {
            value: "Valeurs",
            life: "Mode de vie",
            add: "Sujets complémentaires"
        },
        modules: {
            baseValue: "Valeurs essentielles",
            money: "Rapport à l’argent",
            boundary: "Limites personnelles",
            conflict: "Gestion des conflits",
            routine: "Habitudes quotidiennes",
            hobby: "Loisirs et amis",
            emotion: "Gestion des émotions",
            social: "Questions de société",
            evaluate: "Impressions mutuelles"
        },
        script: "Activez JavaScript et rechargez la page pour commencer.",
        next: "Aller à la première question incomplète",
        finish: "Aller au bouton de validation",
        progress: "Questions terminées pour ce tour"
    }
};

const maxima = { value: 40, life: 40, add: 20 };
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

function question(q, name, lang, t) {
    const error = 'xxh-err-' + name;
    const prompt = escape(q.q[lang]);
    const field = `class="xxh-question" data-type="${q.type}"`;
    const common = `required aria-describedby="${error}"`;
    const message = `<p class="xxh-error" id="${error}"></p>`;
    if (q.options) {
        const options = q.options.map((option, index) =>
            `<label class="xxh-option"><input type="radio" name="${name}" value="${index}" ${common}><span>${escape(option[lang])}</span></label>`);
        return `<fieldset ${field}>
              <legend class="xxh-q-text">${prompt}</legend>
              <div class="xxh-options">
                ${options.join('\n                ')}
              </div>${message}
            </fieldset>`;
    }
    if (q.type === 'num100') {
        const ratio = (id, label) => `<label class="xxh-ratio">${label}
                  <span><input class="xxh-input xxh-num100-${id}" type="number" inputmode="numeric" min="0" max="100" placeholder="0" ${common}> %</span>
                </label>`;
        return `<fieldset ${field}>
              <legend class="xxh-q-text">${prompt}</legend>
              <div class="xxh-num100">
                ${ratio('a', t.aloneLabel)}
                ${ratio('b', t.togetherLabel)}
              </div>${message}
            </fieldset>`;
    }
    const input = q.type === 'num_single'
        ? 'type="number" class="xxh-input xxh-input-num" min="0" inputmode="numeric" placeholder="0"'
        : `type="text" class="xxh-input" maxlength="50" placeholder="${t.placeholder}"`;
    return `<div ${field}>
              <label class="xxh-q-text" for="${name}">${prompt}</label>
              <input id="${name}" ${input} ${common}>${message}
            </div>`;
}

function quiz(locale) {
    const lang = locale.split('-')[0];
    const t = copy[lang];
    const config = {
        rounds: [t.personA, t.personB].map((who, index) => t.roundLabel.replace('{n}', index + 1).replace('{who}', who)),
        required: t.validationRequired, ratio: t.validationNum100, integer: t.validationNumSingle,
        length: t.validationTextLen, refresh: t.confirmRefresh, next: t.next, finish: t.finish,
        keywords: KEYWORD_MATCH[lang]
    };
    const sections = Object.entries(POOLS).map(([dimension, groups]) => {
        const modules = Object.entries(groups).map(([group, pool]) => {
            const fields = pool.questions.map((q, i) => question(q, 'xxh-' + group + '-' + i, lang, t));
            return `<div class="xxh-module" data-take="${pool.select}">
            <h3>${t.modules[group]}</h3>
            ${fields.join('\n            ')}
          </div>`;
        });
        return `<section class="xxh-section" data-max="${maxima[dimension]}">
          <h2>${t.sections[dimension]}</h2>
          ${modules.join('\n          ')}
        </section>`;
    });
    return `<main class="page project-page" id="xxh-app" tabindex="-1">
    <div id="xxh-intro">
      <section class="xxh-landing">
        <span class="project-category">${t.category}</span>
        <h1 tabindex="-1">${t.heroTitle}</h1>
        <p>${t.heroDesc}</p>
        <p class="xxh-privacy"><i class="fas fa-user-shield" aria-hidden="true"></i>${t.privacyNote}</p>
        <button class="btn" id="xxh-start" type="button" hidden><i class="fas fa-heart" aria-hidden="true"></i>${t.startBtn}</button>
        <p id="xxh-fallback">${t.script}</p>
      </section>
      <div class="bottombar"><a href="../index.html#projects"><i class="fas fa-arrow-left" aria-hidden="true"></i>${t.backToProjects}</a></div>
    </div>
  </main>
  <template id="xxh-round">
    <form class="xxh-quiz" autocomplete="off" novalidate>
      <header class="xxh-quiz-header">
        <h1 tabindex="-1"></h1>
        <button type="button" id="xxh-jump"><span id="xxh-progress-text"></span><span aria-hidden="true">↓</span></button>
        <progress id="xxh-progress" value="0" aria-label="${t.progress}"></progress>
      </header>
      ${sections.join('\n      ')}
      <div class="xxh-actions">
        <button class="btn" type="submit" id="xxh-submit"><i class="fas fa-paper-plane" aria-hidden="true"></i>${t.submitBtn}</button>
      </div>
    </form>
  </template>
  <template id="xxh-transition">
    <section class="xxh-transition">
      <i class="fas fa-user-shield" aria-hidden="true"></i>
      <h1 tabindex="-1">${t.transitionMsg.replace('{who}', t.personB)}</h1>
      <button class="btn" type="button" id="xxh-ready"><i class="fas fa-play" aria-hidden="true"></i>${t.readyBtn}</button>
    </section>
  </template>
  <template id="xxh-result">
    <section class="xxh-results">
      <h1 tabindex="-1">${t.resultTitle}</h1>
      <div class="xxh-result-hero">
        <div class="xxh-score-circle">
          <svg viewBox="0 0 120 120" aria-hidden="true" fill="none" stroke-width="6">
            <circle cx="60" cy="60" r="54" stroke="var(--home-line)"></circle>
            <circle cx="60" cy="60" r="54" stroke="var(--home-accent)" class="xxh-score-ring" pathLength="100" stroke-dasharray="100" transform="rotate(-90 60 60)"></circle>
          </svg>
          <div class="xxh-score-text"><strong class="xxh-score-num"></strong><span>/ 100</span></div>
        </div>
        <dl class="xxh-dim-scores"></dl>
      </div>
      <h2>${t.detailTitle}</h2>
      <dl class="xxh-detail-grid"></dl>
      <div class="xxh-actions">
        <button class="btn" type="button" id="xxh-retry"><i class="fas fa-redo" aria-hidden="true"></i>${t.retryBtn}</button>
      </div>
    </section>
  </template>
  <script id="xxh-config" type="application/json">${JSON.stringify(config).replaceAll('<', '\\u003c')}</script>`;
}

module.exports = { quiz };
