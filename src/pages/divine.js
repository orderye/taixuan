/**
 * 卜卦页 — 单项 / 复合 / 会话三模式，硬币法 / 揲蓍法，自动六揲 / 手动逐揲仪式
 */
import {
  ROUND_ROLES,
  castSingleRound,
  buildResultFromRounds,
  judgeFortune,
  seededRNG,
  seedFromString,
  renderShouSvg,
} from '../core/engine.js';
import { formatTime, generateId, esc } from '../core/lunar.js';
import { performQuickDivine } from '../core/quick-divine.js';
import { matchTypes } from '../core/intent.js';
import { store } from '../core/store.js';
import { getShouCi, getZanCi, getZanCe } from '../data/shou-data.js';
import {
  CATEGORIES,
  COMPOSITE_PRESETS,
  getTypeById,
  getCompositeName,
  getTypeInterpretation,
} from '../data/types.js';

export function renderDivinePage(el, { router }) {
  const S = {
    mode: 'quick',           // quick | single | composite | conversation
    activeCategory: 'career',
    selectedTypeIds: [],
    compositeName: '',
    maxSelection: 1,
    method: 'coins',         // coins | sticks
    pace: 'auto',            // auto | manual
    question: '',
    conversationText: '',
    manuallySelected: false,
    autoMatches: [],
    isDivining: false,
    rounds: [],              // 已完成或待执行的 6 揲
    currentRound: -1,
    rng: null,
  };

  let timerId = null;
  let unmounted = false;

  const clearTimer = () => {
    if (timerId) {
      clearTimeout(timerId);
      timerId = null;
    }
  };

  const canStart = () => {
    if (S.mode === 'quick') return true;
    if (S.mode === 'conversation') return S.conversationText.trim().length > 0;
    if (S.mode === 'single') return S.selectedTypeIds.length === 1 || S.question.trim().length > 0;
    return S.selectedTypeIds.length === 2;
  };

  const startHint = () => {
    if (S.mode === 'quick') return '';
    if (S.mode === 'conversation') return '请描述您想占问的困惑（支持自然语言）';
    if (S.mode === 'single') return '请选择 1 个预测类型，或直接输入所问之事';
    return '请选择 2 个预测类型，或选用下方复合场景';
  };

  const renderInitView = () => {
    const cat = CATEGORIES.find((c) => c.id === S.activeCategory) || CATEGORIES[0];
    const selectedTypes = S.selectedTypeIds.map((id) => getTypeById(id)).filter(Boolean);
    const ok = canStart();

    el.innerHTML = `
      <div class="divine-layout">
        <section class="card">
          <div class="section-title">占测模式</div>
          <div class="mode-toggle">
            <button type="button" class="mode-btn ${S.mode === 'quick' ? 'active' : ''}" data-mode="quick">
              <span class="mode-title">快速占测</span>
              <span class="mode-desc">一键直出结果</span>
            </button>
            <button type="button" class="mode-btn ${S.mode === 'single' ? 'active' : ''}" data-mode="single">
              <span class="mode-title">单项占测</span>
              <span class="mode-desc">专注一事一问</span>
            </button>
            <button type="button" class="mode-btn ${S.mode === 'composite' ? 'active' : ''}" data-mode="composite">
              <span class="mode-title">复合占测</span>
              <span class="mode-desc">双维交叉推演</span>
            </button>
            <button type="button" class="mode-btn ${S.mode === 'conversation' ? 'active' : ''}" data-mode="conversation">
              <span class="mode-title">会话占测</span>
              <span class="mode-desc">自然语言归类</span>
            </button>
          </div>
        </section>

        ${S.mode === 'quick' ? `
          <section class="card quick-mode-card">
            <div class="quick-seal">速</div>
            <div class="quick-title">随心一占 · 瞬息得卦</div>
            <div class="quick-desc">无需填写所问，无需选择类型，跳过动画，点一下直接出完整太玄卦象与五家全注</div>
            <div class="quick-method-row">
              <button type="button" class="seg-btn ${S.method === 'coins' ? 'active' : ''}" data-method="coins">铜钱法</button>
              <button type="button" class="seg-btn ${S.method === 'sticks' ? 'active' : ''}" data-method="sticks">揲蓍法</button>
            </div>
            <button type="button" class="btn-primary quick-go-btn" id="btn-quick-go">⚡ 立即出卦</button>
          </section>
        ` : S.mode === 'conversation' ? `
          <section class="card">
            <div class="section-title">陈述所问</div>
            <textarea class="conv-input" id="conv-input" maxlength="120" placeholder="说出你心中的困惑，例如：最近收到两份工作 offer，不知是否该跳槽去新城市发展……">${esc(S.conversationText)}</textarea>
            <div class="conv-footer">
              <span>已输入 ${S.conversationText.length}/120 字</span>
              <span>本地词典智能匹配，保护隐私</span>
            </div>
            <div id="conv-intent-box">${renderIntentPreview()}</div>
          </section>
        ` : `
          <section class="card">
            <div class="section-title">选择预测类型（${S.mode === 'composite' ? '任选 2 项' : '可选 1 项'}）</div>
            <div class="cat-tabs">
              ${CATEGORIES.map((c) => `
                <button type="button" class="cat-tab ${S.activeCategory === c.id ? 'active' : ''}" data-cat="${c.id}">${esc(c.name)}</button>
              `).join('')}
            </div>
            <div class="type-grid">
              ${cat.types.map((t) => {
                const selIdx = S.selectedTypeIds.indexOf(t.id);
                return `
                  <div class="type-card ${selIdx >= 0 ? 'selected' : ''}" data-type-id="${t.id}">
                    <div class="type-card-top">
                      <span class="tc-num">No.${String(t.id).padStart(2, '0')}</span>
                      ${selIdx >= 0 ? `<span class="tc-order">${selIdx + 1}</span>` : ''}
                    </div>
                    <div class="tc-name">${esc(t.name)}</div>
                    <div class="tc-desc">${esc(t.desc)}</div>
                  </div>
                `;
              }).join('')}
            </div>

            ${S.mode === 'composite' ? `
              <div class="divider"></div>
              <div class="section-title">常用复合场景</div>
              <div class="preset-grid">
                ${COMPOSITE_PRESETS.map((p) => {
                  const isSelected = S.selectedTypeIds.length === 2 &&
                    S.selectedTypeIds.includes(p.typeIds[0]) &&
                    S.selectedTypeIds.includes(p.typeIds[1]);
                  return `
                    <div class="preset-card ${isSelected ? 'selected' : ''}" data-preset="${p.typeIds.join(',')}">
                      <div class="pc-name">${esc(p.name)}</div>
                      <div class="pc-desc">${esc(p.desc)}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            ` : ''}

            ${selectedTypes.length > 0 ? `
              <div class="selection-bar">
                <span class="tag tag-gold">${S.mode === 'composite' ? '复合' : '单项'}</span>
                ${selectedTypes.map((t) => `<span class="tag tag-muted">${esc(t.name)}</span>`).join('')}
                ${S.compositeName ? `<span class="tag tag-jade">${esc(S.compositeName)}</span>` : ''}
                <button type="button" class="btn-ghost" id="clear-sel" style="margin-left:auto">重置</button>
              </div>
            ` : ''}
          </section>
        `}

        ${S.mode !== 'quick' ? `
        <section class="card">
          <div class="section-title">起卦配置</div>
          <div class="config-row">
            <span class="config-label">起卦方法</span>
            <div class="seg-group">
              <button type="button" class="seg-btn ${S.method === 'coins' ? 'active' : ''}" data-method="coins">铜钱法（三钱六掷）</button>
              <button type="button" class="seg-btn ${S.method === 'sticks' ? 'active' : ''}" data-method="sticks">揲蓍法（三十三策）</button>
            </div>
          </div>
          <div class="config-row">
            <span class="config-label">起卦仪式</span>
            <div class="seg-group">
              <button type="button" class="seg-btn ${S.pace === 'auto' ? 'active' : ''}" data-pace="auto">自动六揲</button>
              <button type="button" class="seg-btn ${S.pace === 'manual' ? 'active' : ''}" data-pace="manual">手动逐揲（亲手起卦）</button>
            </div>
          </div>
          ${S.mode !== 'conversation' ? `
            <div class="config-row">
              <span class="config-label">所问之事</span>
              <input class="config-input" id="question-input" maxlength="100" value="${esc(S.question)}" placeholder="默念所问之事，输入于此……（选填）">
              <div id="question-intent-box">${renderIntentPreview()}</div>
            </div>
          ` : ''}
        </section>

        <div class="start-section">
          <button type="button" class="btn-primary" id="start-btn" ${ok ? '' : 'disabled'}>开始起卦</button>
          <div class="start-hint" id="start-hint">${ok ? '' : esc(startHint())}</div>
        </div>
        ` : ''}
      </div>
    `;
  };

  const renderIntentPreview = () => {
    if (!S.autoMatches.length) return '';
    const limit = S.mode === 'single' ? 1 : 2;
    const top = S.autoMatches.slice(0, limit);
    const chips = top.map((m) => {
      const t = getTypeById(m.id);
      return t ? `<span class="tag tag-gold">${esc(t.name)}</span>` : '';
    }).join('');
    const hits = Array.from(new Set(top.flatMap((m) => m.hits))).slice(0, 5);
    return `
      <div class="intent-preview">
        <span style="font-weight:600;color:var(--gold)">智能归类：</span>
        ${chips}
        ${hits.length ? `<span style="font-size:12px;color:var(--text-secondary)">命中词：${esc(hits.join('、'))}</span>` : ''}
      </div>
    `;
  };

  const renderDiviningStage = () => {
    const doneCount = S.rounds.length;
    const digits = [0, 1, 2, 3].map((i) => (S.rounds[i] ? S.rounds[i].value : 0));
    const seedText = S.mode === 'conversation' ? S.conversationText : S.question;
    const isFinished = doneCount >= 6;

    el.innerHTML = `
      <div class="card divining-stage">
        <div class="stage-top">
          <div class="section-title" style="margin-bottom:0">六揲定卦</div>
          <div style="font-size:13px;color:var(--text-secondary)">
            ${S.method === 'sticks' ? '揲蓍法（三十三策）' : '铜钱法（三钱六掷）'} · ${esc(seedText || '心诚则灵')}
          </div>
          <div class="stage-symbol-box">
            ${renderShouSvg(digits, { width: 112, height: 72, strokeWidth: 6.5 })}
          </div>
          <div style="font-size:12px;color:var(--text-muted)">
            ${isFinished ? '六揲已成，正在生成卦象解读……' : `进度 ${doneCount} / 6 · 正在定「${ROUND_ROLES[doneCount]}」`}
          </div>
        </div>

        <div class="rounds-list">
          ${ROUND_ROLES.map((role, idx) => {
            const r = S.rounds[idx];
            const isCurrent = idx === doneCount && !isFinished;
            const cls = r ? 'done' : (isCurrent ? 'current' : '');
            let subText = idx < 4 ? '定八十一首之位' : '定首中九赞之位';
            if (r && r.steps) {
              subText = `一揲分(${r.steps[0].left}/${r.steps[0].right})余${r.steps[0].rem} · 二揲余${r.steps[1].rem} · 得${r.quotient}`;
            }
            return `
              <div class="round-item ${cls}">
                <div class="round-num">${idx + 1}</div>
                <div class="round-meta">
                  <div class="round-label">${esc(role)}</div>
                  <div class="round-detail-sub">${esc(subText)}</div>
                </div>
                <div class="round-val-wrap">
                  ${r && r.coinsText ? `
                    <div class="round-coins">
                      ${r.coinsText.map((c) => `<span class="coin-tag ${c === '阳' ? 'coin-yang' : 'coin-yin'}">${c}</span>`).join('')}
                    </div>
                  ` : ''}
                  <div class="round-val">${r ? esc(r.valueText) : '·'}</div>
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <div class="stage-actions">
          ${!isFinished && S.pace === 'manual' ? `
            <button type="button" class="btn-primary" id="btn-cast-next">
              ${S.method === 'sticks' ? `分策揲蓍 · 定${ROUND_ROLES[doneCount]}` : `掷钱起卦 · 定${ROUND_ROLES[doneCount]}`}
            </button>
          ` : ''}
          ${!isFinished ? `<button type="button" class="btn-outline" id="btn-skip">一键完成</button>` : ''}
          <button type="button" class="btn-ghost" id="btn-cancel-divine">取消重来</button>
        </div>
      </div>
    `;
  };

  const startDivine = () => {
    if (S.isDivining || !canStart()) return;
    S.isDivining = true;
    S.rounds = [];
    const seedText = (S.mode === 'conversation' ? S.conversationText : S.question).trim();
    S.rng = seedText
      ? seededRNG(seedFromString(`${seedText}_${Date.now()}_${Math.random()}`))
      : Math.random;

    renderDiviningStage();

    if (S.pace === 'auto') {
      const step = () => {
        if (unmounted || !S.isDivining) return;
        if (S.rounds.length >= 6) {
          finishDivine();
          return;
        }
        S.rounds.push(castSingleRound(S.method, S.rounds.length, S.rng));
        renderDiviningStage();
        timerId = setTimeout(step, S.rounds.length >= 6 ? 450 : 620);
      };
      timerId = setTimeout(step, 320);
    }
  };

  const castNextManual = () => {
    if (!S.isDivining || S.rounds.length >= 6) return;
    S.rounds.push(castSingleRound(S.method, S.rounds.length, S.rng));
    renderDiviningStage();
    if (S.rounds.length >= 6) {
      timerId = setTimeout(() => {
        if (!unmounted && S.isDivining) finishDivine();
      }, 450);
    }
  };

  const skipRemaining = () => {
    clearTimer();
    while (S.rounds.length < 6) {
      S.rounds.push(castSingleRound(S.method, S.rounds.length, S.rng));
    }
    renderDiviningStage();
    timerId = setTimeout(() => {
      if (!unmounted && S.isDivining) finishDivine();
    }, 260);
  };

  const finishDivine = () => {
    clearTimer();
    const rawResult = buildResultFromRounds(S.method, S.rounds);
    const fortune = judgeFortune(rawResult);
    const { shou, zan } = rawResult;

    const isConv = S.mode === 'conversation';
    let typeIds = [];
    if (isConv) {
      const matches = matchTypes(S.conversationText);
      typeIds = matches.length > 0 ? matches.slice(0, 2).map((m) => m.id) : [32];
    } else if (S.mode === 'single') {
      if (S.selectedTypeIds.length === 1) {
        typeIds = S.selectedTypeIds.slice();
      } else if (S.question.trim()) {
        const matches = matchTypes(S.question);
        typeIds = matches.length > 0 ? [matches[0].id] : [];
      }
    } else {
      typeIds = S.selectedTypeIds.slice();
    }

    const compositeName = typeIds.length === 2 ? getCompositeName(typeIds) : '';

    const record = {
      id: generateId('div'),
      time: Date.now(),
      timeStr: formatTime(new Date(), 'YYYY-MM-DD HH:mm'),
      question: isConv ? S.conversationText.trim() : (S.question.trim() || '(无问)'),
      method: S.method,
      methodText: S.method === 'sticks' ? '揲蓍法' : '硬币法',
      mode: S.mode,
      modeText: isConv ? '会话占测' : (S.mode === 'single' ? '单项占测' : '复合占测'),
      selectedTypeIds: typeIds,
      selectedTypeNames: typeIds.map((id) => getTypeById(id)?.name).filter(Boolean),
      compositeName,
      typeInterpretations: typeIds.map((id) => getTypeInterpretation(id, fortune.level)).filter(Boolean),
      shouName: shou.name,
      shouIndex: shou.index,
      shouXuan: shou.xuan,
      shouJiuTian: shou.jiuTian,
      shouYinYang: shou.yinYang,
      shouPosition: shou.position,
      shouDigits: shou.digits,
      shouCi: getShouCi(shou.index),
      zanName: zan.name,
      zanPosition: zan.position,
      zanWuxing: zan.wuxing,
      zanDayNight: zan.dayNight,
      zanXiuJiu: zan.xiuJiu,
      zanCi: getZanCi(shou.index, zan.position),
      zanCe: getZanCe(shou.index, zan.position),
      biaoType: rawResult.biao.type,
      fortuneLevel: fortune.level,
      fortuneDesc: fortune.desc,
      fortunePattern: fortune.pattern,
      rounds: S.rounds,
      fourFactors: rawResult.fourFactors,
      symbol: shou.symbol,
      note: '',
    };

    store.addRecord(record);
    S.isDivining = false;
    router.navigate(`/result/${encodeURIComponent(record.id)}`);
  };

  // 事件委托
  el.addEventListener('click', (e) => {
    if (S.isDivining) {
      if (e.target.closest('#btn-cast-next')) return castNextManual();
      if (e.target.closest('#btn-skip')) return skipRemaining();
      if (e.target.closest('#btn-cancel-divine')) {
        clearTimer();
        S.isDivining = false;
        S.rounds = [];
        renderInitView();
      }
      return;
    }

    const modeBtn = e.target.closest('[data-mode]');
    if (modeBtn) {
      S.mode = modeBtn.dataset.mode;
      S.maxSelection = S.mode === 'composite' ? 2 : 1;
      S.selectedTypeIds = [];
      S.compositeName = '';
      S.manuallySelected = false;
      S.autoMatches = matchTypes(S.mode === 'conversation' ? S.conversationText : S.question);
      renderInitView();
      return;
    }

    const catTab = e.target.closest('[data-cat]');
    if (catTab) {
      S.activeCategory = catTab.dataset.cat;
      renderInitView();
      return;
    }

    const typeCard = e.target.closest('[data-type-id]');
    if (typeCard) {
      const id = Number(typeCard.dataset.typeId);
      const idx = S.selectedTypeIds.indexOf(id);
      if (idx >= 0) {
        S.selectedTypeIds.splice(idx, 1);
      } else {
        if (S.selectedTypeIds.length >= S.maxSelection) S.selectedTypeIds.shift();
        S.selectedTypeIds.push(id);
      }
      S.manuallySelected = true;
      S.compositeName = S.selectedTypeIds.length === 2 ? getCompositeName(S.selectedTypeIds) : '';
      renderInitView();
      return;
    }

    const preset = e.target.closest('[data-preset]');
    if (preset) {
      S.selectedTypeIds = preset.dataset.preset.split(',').map(Number);
      S.manuallySelected = true;
      S.compositeName = getCompositeName(S.selectedTypeIds);
      renderInitView();
      return;
    }

    if (e.target.closest('#clear-sel')) {
      S.selectedTypeIds = [];
      S.compositeName = '';
      S.manuallySelected = false;
      renderInitView();
      return;
    }

    const methodBtn = e.target.closest('[data-method]');
    if (methodBtn) {
      S.method = methodBtn.dataset.method;
      renderInitView();
      return;
    }

    const paceBtn = e.target.closest('[data-pace]');
    if (paceBtn) {
      S.pace = paceBtn.dataset.pace;
      renderInitView();
      return;
    }

    if (e.target.closest('#btn-quick-go')) {
      const record = performQuickDivine(S.method);
      router.navigate(`/result/${encodeURIComponent(record.id)}`);
      return;
    }

    if (e.target.closest('#start-btn')) {
      startDivine();
    }
  });

  el.addEventListener('input', (e) => {
    if (e.target.id === 'conv-input') {
      S.conversationText = e.target.value.slice(0, 120);
      S.autoMatches = matchTypes(S.conversationText);
      const box = el.querySelector('#conv-intent-box');
      if (box) box.innerHTML = renderIntentPreview();
      const btn = el.querySelector('#start-btn');
      const hint = el.querySelector('#start-hint');
      const ok = canStart();
      if (btn) btn.disabled = !ok;
      if (hint) hint.textContent = ok ? '' : startHint();
      const counter = el.querySelector('.conv-footer span');
      if (counter) counter.textContent = `已输入 ${S.conversationText.length}/120 字`;
      return;
    }

    if (e.target.id === 'question-input') {
      S.question = e.target.value;
      S.autoMatches = matchTypes(S.question);
      if (S.mode === 'composite' && !S.manuallySelected && S.autoMatches.length >= 2) {
        S.selectedTypeIds = S.autoMatches.slice(0, 2).map((m) => m.id);
        S.compositeName = getCompositeName(S.selectedTypeIds);
      }
      const box = el.querySelector('#question-intent-box');
      if (box) box.innerHTML = renderIntentPreview();
      const btn = el.querySelector('#start-btn');
      const hint = el.querySelector('#start-hint');
      const ok = canStart();
      if (btn) btn.disabled = !ok;
      if (hint) hint.textContent = ok ? '' : startHint();
    }
  });

  renderInitView();

  return {
    title: '起卦占筮',
    tab: 'divine',
    cleanup() {
      unmounted = true;
      clearTimer();
    },
  };
}
