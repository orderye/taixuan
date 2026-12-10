/**
 * 占卜结果页 — SVG 玄象、吉凶三表、首赞辞、五家全注、类型解读、复盘笔记与一键复制
 */
import { judgeFortune, getShouInfo, renderShouSvg } from '../core/engine.js';
import { esc } from '../core/lunar.js';
import { getShouData } from '../data/shou-data.js';
import { getAnnotations } from '../data/annotations.js';
import { store } from '../core/store.js';
import { performQuickDivine } from '../core/quick-divine.js';
import { mountAnnotationsViewer, showToast, copyToClipboard } from '../core/ui.js';

const FOUR_FACTOR_NOTES = {
  star: '五行属性，主星气运',
  time: '时令节气，天地之机',
  number: '昼夜阴阳，消长之数',
  ci: '赞位名目，判事之辞',
};

const SIX_ROUND_NOTES = {
  '方': '第一揲定方（三玄）',
  '州': '第二揲定州（九州）',
  '部': '第三揲定部（二十七部）',
  '家': '第四揲定家（八十一家）',
  '赞·高位': '第五揲定赞高',
  '赞·低位': '第六揲定赞低',
};

export function renderResultPage(el, { params, router }) {
  let result = params.id ? store.getRecordById(params.id) : store.currentResult;
  if (!result) result = store.currentResult;

  if (!result) {
    el.innerHTML = `
      <div class="empty-state">
        <div class="empty-seal">卦</div>
        <div style="font-weight:600;margin-bottom:6px">未找到该条占筮记录</div>
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:16px">记录可能已被删除或清空</div>
        <button type="button" class="btn-primary" id="btn-go-divine">重新起卦</button>
      </div>
    `;
    el.querySelector('#btn-go-divine')?.addEventListener('click', () => router.navigate('/divine'));
    return { title: '占筮结果', backTitle: '占筮结果', isSubPage: true };
  }

  const shouInfo = getShouInfo(result.shouIndex);
  const shouData = getShouData(result.shouIndex);
  const digits = result.shouDigits || shouInfo.digits;
  const fortune = judgeFortune({
    shou: { index: result.shouIndex, yinYang: result.shouYinYang || shouInfo.yinYang },
    zan: { position: result.zanPosition, xiuJiu: result.zanXiuJiu },
    biao: { type: result.biaoType },
  });

  const annotations = getAnnotations(result.shouIndex);
  const selectedTypeNames = result.selectedTypeNames || [];
  const typeInterpretations = result.typeInterpretations || [];
  const modeText = result.modeText || (result.mode === 'quick' ? '快速占测' : (result.mode === 'composite' ? '复合占测' : '单项占测'));

  el.innerHTML = `
    <section class="hero-banner-card">
      ${renderShouSvg(digits, { width: 112, height: 70, strokeWidth: 6.5 })}
      <div class="banner-name">${esc(result.shouName)} · ${esc(result.zanName)}</div>
      <div class="banner-meta">
        <span class="tag tag-gold">${esc(result.shouXuan || shouInfo.xuan)}</span>
        <span class="tag tag-gold">${esc(result.shouJiuTian || shouInfo.jiuTian)}</span>
        <span class="tag tag-jade">第 ${result.shouIndex} 首 · ${esc(result.shouYinYang || shouInfo.yinYang)}首</span>
        <span class="tag ${result.zanXiuJiu === '休' ? 'tag-jade' : 'tag-vermilion'}">${esc(result.zanXiuJiu)}（${esc(result.zanDayNight)}）</span>
      </div>
      <div class="banner-pos">方${shouInfo.fang} 州${shouInfo.zhou} 部${shouInfo.bu} 家${shouInfo.jia} · ${esc(result.zanWuxing)}行 · ${esc(result.biaoType)}表</div>
    </section>

    <div class="two-col-grid">
      <div class="stack-col">
        <section class="card">
          <div class="section-title">吉凶断语</div>
          <div class="fortune-level-pill ${fortune.tag}">${esc(fortune.level)}</div>
          <div style="font-size:14.5px;color:var(--text-primary);margin-bottom:6px">${esc(fortune.desc)}</div>
          <div style="font-size:13px;color:var(--text-secondary)">
            当前用 <strong>${esc(result.biaoType)}表</strong> · 从违格局：<strong>${esc(fortune.pattern)}</strong>
          </div>
          <div class="biao-table">
            ${['经', '纬', '杂'].map((k) => `
              <div class="biao-cell ${result.biaoType === k ? 'active' : ''}">
                <div class="biao-cell-title">${k}表${result.biaoType === k ? '（主）' : ''}</div>
                <div class="biao-cell-val">${fortune.tableStates[k].join(' · ')}</div>
              </div>
            `).join('')}
          </div>
        </section>

        ${shouData ? `
          <section class="card">
            <div class="section-title">首辞 · ${esc(result.shouName)}</div>
            <div class="ci-text">${esc(shouData.ci)}</div>
          </section>
        ` : ''}

        ${result.zanCi ? `
          <section class="card">
            <div class="section-title">赞辞与测辞 · ${esc(result.zanName)}</div>
            <div class="ci-text">${esc(result.zanCi)}</div>
            ${result.zanCe ? `
              <div class="divider"></div>
              <div style="font-size:12px;color:var(--gold);font-weight:600;margin-bottom:4px">测曰</div>
              <div class="ce-text">${esc(result.zanCe)}</div>
            ` : ''}
          </section>
        ` : ''}

        ${typeInterpretations.length > 0 ? `
          <section class="card">
            <div class="section-title">所问类型解读</div>
            ${typeInterpretations.map((t) => `
              <div class="interp-card">
                <div class="interp-head">
                  <span class="interp-name">${esc(t.name)}</span>
                  <span class="tag tag-gold">${esc(t.xuanRef)}</span>
                </div>
                <div class="interp-text">${esc(t.interpretation)}</div>
                ${t.advice ? `<div class="interp-advice"><strong>行动建议：</strong>${esc(t.advice)}</div>` : ''}
              </div>
            `).join('')}
          </section>
        ` : ''}

        <section class="card">
          <div class="section-title">四占与六揲明细</div>
          <div class="factors-grid" style="margin-bottom:14px">
            <div class="factor-item">
              <div class="factor-head"><span class="factor-label">星</span><span class="factor-value">${esc(result.fourFactors?.star || result.zanWuxing)}</span></div>
              <div class="factor-note">${FOUR_FACTOR_NOTES.star}</div>
            </div>
            <div class="factor-item">
              <div class="factor-head"><span class="factor-label">时</span><span class="factor-value">${esc(result.fourFactors?.time || '')}</span></div>
              <div class="factor-note">${FOUR_FACTOR_NOTES.time}</div>
            </div>
            <div class="factor-item">
              <div class="factor-head"><span class="factor-label">数</span><span class="factor-value">${esc(result.fourFactors?.number || result.zanDayNight)}</span></div>
              <div class="factor-note">${FOUR_FACTOR_NOTES.number}</div>
            </div>
            <div class="factor-item">
              <div class="factor-head"><span class="factor-label">辞</span><span class="factor-value">${esc(result.fourFactors?.ci || result.zanName)}</span></div>
              <div class="factor-note">${FOUR_FACTOR_NOTES.ci}</div>
            </div>
          </div>

          <div class="rounds-list" style="margin-bottom:0">
            ${(result.rounds || []).map((r, i) => `
              <div class="round-item done" style="padding:10px 12px">
                <div class="round-num">${i + 1}</div>
                <div class="round-meta">
                  <div class="round-label">${esc(r.label)}</div>
                  <div class="round-detail-sub">${esc(SIX_ROUND_NOTES[r.label] || '')}</div>
                </div>
                <div class="round-val-wrap">
                  ${r.coinsText ? `
                    <div class="round-coins">
                      ${r.coinsText.map((c) => `<span class="coin-tag ${c === '阳' ? 'coin-yang' : 'coin-yin'}" style="animation:none">${c}</span>`).join('')}
                    </div>
                  ` : ''}
                  <div class="round-val">${esc(r.valueText)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <div class="stack-col">
        <section class="card">
          <div class="section-title">占筮信息</div>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:14px">
            <div><span style="color:var(--text-muted)">所问：</span><strong>${esc(result.question || '(无问)')}</strong></div>
            <div><span style="color:var(--text-muted)">模式：</span>${esc(modeText)} · ${esc(result.methodText || '')}</div>
            <div><span style="color:var(--text-muted)">时间：</span>${esc(result.timeStr || '')}</div>
            ${result.compositeName ? `<div><span style="color:var(--text-muted)">场景：</span><span class="tag tag-jade">${esc(result.compositeName)}</span></div>` : ''}
            ${selectedTypeNames.length > 0 ? `
              <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
                <span style="color:var(--text-muted)">类型：</span>
                ${selectedTypeNames.map((n) => `<span class="tag tag-gold">${esc(n)}</span>`).join('')}
              </div>
            ` : ''}
          </div>
        </section>

        <div id="result-annotations"></div>

        <section class="card">
          <div class="section-title">应验与复盘笔记</div>
          <textarea class="note-textarea" id="result-note" rows="3" placeholder="事后可在此记录应验情况、心得体会或决策复盘……">${esc(result.note || '')}</textarea>
          <div style="display:flex;justify-content:flex-end;margin-top:10px">
            <button type="button" class="btn-outline" id="btn-save-note">保存笔记</button>
          </div>
        </section>
      </div>
    </div>

    <div class="result-actions">
      <button type="button" class="btn-primary" id="btn-quick-again">⚡ 再速占一卦</button>
      <button type="button" class="btn-outline" id="btn-again">自定义起卦</button>
      <button type="button" class="btn-outline" id="btn-copy">复制卦辞全文</button>
      <button type="button" class="btn-outline" id="btn-detail">研读此首全经</button>
    </div>
  `;

  mountAnnotationsViewer(el.querySelector('#result-annotations'), annotations, '五家注解读');

  el.querySelector('#btn-save-note').addEventListener('click', () => {
    const val = el.querySelector('#result-note').value;
    if (store.updateRecordNote(result.id, val)) {
      showToast('复盘笔记已保存');
    } else {
      showToast('保存失败：记录不在历史中');
    }
  });

  el.querySelector('#btn-copy').addEventListener('click', async () => {
    const lines = [
      `【太玄经占筮】${result.shouName}首（第${result.shouIndex}首 · ${result.shouXuan}）· ${result.zanName}`,
      `所问：${result.question || '(无问)'}`,
      `吉凶：${fortune.level}（${fortune.pattern}，${result.biaoType}表，${result.zanXiuJiu}）`,
      `首辞：${shouData ? shouData.ci : ''}`,
      `赞辞：${result.zanCi || ''}`,
      result.zanCe ? `测曰：${result.zanCe}` : '',
      `时间：${result.timeStr || ''}`,
    ].filter(Boolean).join('\n');
    const ok = await copyToClipboard(lines);
    showToast(ok ? '已复制卦辞全文到剪贴板' : '复制失败，请手动选择');
  });

  el.querySelector('#btn-quick-again').addEventListener('click', () => {
    const nextRec = performQuickDivine(result.method === 'sticks' ? 'sticks' : 'coins');
    router.navigate(`/result/${encodeURIComponent(nextRec.id)}`);
  });
  el.querySelector('#btn-again').addEventListener('click', () => router.navigate('/divine'));
  el.querySelector('#btn-detail').addEventListener('click', () => {
    router.navigate(`/shou/${result.shouIndex}?zan=${result.zanPosition}`);
  });

  return {
    title: `占筮结果 · ${result.shouName}${result.zanName}`,
    backTitle: `${result.shouName} · ${result.zanName}`,
    isSubPage: true,
  };
}
