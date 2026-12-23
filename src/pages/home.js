/**
 * 首页 — 典籍 Hero、今日太玄值首（冬至首气推算）、功能入口与最近占筮
 */
import { getTodayShou, getCurrentBiaoByHour, renderShouSvg } from '../core/engine.js';
import { performQuickDivine } from '../core/quick-divine.js';
import { formatLunar, esc } from '../core/lunar.js';
import { getShouData } from '../data/shou-data.js';
import { store } from '../core/store.js';

export function renderHomePage(el, { router }) {
  const now = new Date();
  const lunarStr = formatLunar(now);
  const currentBiao = getCurrentBiaoByHour(now);
  const today = getTodayShou(now);
  const todayShouData = getShouData(today.shouInfo.index);
  const recent = store.getHistory().slice(0, 4);

  el.innerHTML = `
    <section class="home-hero">
      <picture>
        <source srcset="assets/images/hero-bg.webp" type="image/webp">
        <img class="home-hero-bg" src="assets/images/hero-bg.jpg" alt="太玄经长卷书法背景" width="1080" height="393" loading="lazy" decoding="async">
      </picture>
      <div class="home-hero-overlay"></div>
      <div class="home-hero-inner">
        <div>
          <div class="hero-eyebrow">西汉 · 扬雄</div>
          <h1 class="hero-title">太玄经</h1>
          <div class="hero-quote">“观大易之损益兮，览老氏之倚伏。”</div>
          <div class="hero-date-row">
            <span>${esc(lunarStr)}</span>
            <span>·</span>
            <span>${esc(currentBiao.desc)}</span>
          </div>
          <div class="hero-cta-row">
            <button type="button" class="btn-primary" id="btn-home-quick">⚡ 快速一占</button>
            <button type="button" class="hero-cta-secondary" data-go="/divine">起卦占筮</button>
            <button type="button" class="hero-cta-secondary" data-go="/browse">浏览八十一首</button>
          </div>
        </div>

        <div class="today-shou-card" data-go="/shou/${today.shouInfo.index}" title="点击研读今日值首">
          <div class="today-badge">
            <span>今日首气值首 · 第 ${today.shouInfo.index} 首</span>
            <span>${esc(today.zanInfo.name)} ›</span>
          </div>
          <div class="today-shou-head">
            ${renderShouSvg(today.shouInfo.digits, { width: 64, height: 46, strokeWidth: 5 })}
            <div>
              <div class="today-shou-name">${esc(today.shouInfo.name)}</div>
              <div class="today-shou-meta">${esc(today.shouInfo.xuan)} · ${esc(today.shouInfo.jiuTian)} · ${esc(today.shouInfo.yinYang)}首</div>
            </div>
          </div>
          <div class="today-shou-ci">${esc(todayShouData ? todayShouData.ci : '')}</div>
        </div>
      </div>
    </section>

    <section class="entry-grid">
      <div class="entry-card entry-card-highlight" id="card-home-quick">
        <div class="entry-seal">速</div>
        <div>
          <div class="entry-title">快速一占</div>
          <div class="entry-desc">免选免填 · 点一下直出结果</div>
        </div>
      </div>
      <div class="entry-card" data-go="/divine">
        <div class="entry-seal">卜</div>
        <div>
          <div class="entry-title">起卦占筮</div>
          <div class="entry-desc">揲蓍法 · 硬币法 · 仪式起卦</div>
        </div>
      </div>
      <div class="entry-card" data-go="/browse">
        <div class="entry-seal">览</div>
        <div>
          <div class="entry-title">典籍全览</div>
          <div class="entry-desc">三玄九天 · 全文检索</div>
        </div>
      </div>
      <div class="entry-card" data-go="/history">
        <div class="entry-seal">录</div>
        <div>
          <div class="entry-title">占筮记录</div>
          <div class="entry-desc">复盘笔记 · 备份导出</div>
        </div>
      </div>
    </section>

    <section class="stats-bar">
      <div class="stat-item"><span class="stat-num">81</span><span class="stat-label">首</span></div>
      <div class="stat-item"><span class="stat-num">729</span><span class="stat-label">赞</span></div>
      <div class="stat-item"><span class="stat-num">405</span><span class="stat-label">五家注</span></div>
      <div class="stat-item"><span class="stat-num">50</span><span class="stat-label">占测场景</span></div>
    </section>

    <section class="card">
      <div class="annot-header-bar">
        <div class="section-title">最近占筮</div>
        ${recent.length > 0 ? '<button type="button" class="btn-ghost" data-go="/history">查看全部 ›</button>' : ''}
      </div>
      ${recent.length > 0 ? `
        <div class="recent-list">
          ${recent.map((r) => `
            <div class="recent-item" data-record-id="${esc(r.id)}">
              <div class="recent-badge">
                <span class="recent-shou">${esc(r.shouName)}</span>
                <span class="recent-zan">${esc(r.zanName)}</span>
              </div>
              <div class="recent-body">
                <div class="recent-question">${esc(r.question || '(无问)')}</div>
                <div class="recent-meta">
                  <span class="tag ${r.zanXiuJiu === '休' ? 'tag-jade' : 'tag-vermilion'}">${esc(r.zanXiuJiu)}</span>
                  <span class="tag tag-gold">${esc(r.fortuneLevel)}</span>
                  <span>${esc(r.timeStr)}</span>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="empty-state" style="border:none;padding:28px 12px;background:transparent">
          <div class="empty-seal">玄</div>
          <div style="font-weight:600;margin-bottom:4px">尚未起卦</div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:14px">心有所疑，可借三进制象数观其时位与进退</div>
          <button type="button" class="btn-outline" data-go="/divine">立即起卦</button>
        </div>
      `}
    </section>
  `;

  el.addEventListener('click', (e) => {
    if (e.target.closest('#btn-home-quick') || e.target.closest('#card-home-quick')) {
      const record = performQuickDivine('coins');
      router.navigate(`/result/${encodeURIComponent(record.id)}`);
      return;
    }
    const goEl = e.target.closest('[data-go]');
    if (goEl) {
      router.navigate(goEl.dataset.go);
      return;
    }
    const recEl = e.target.closest('[data-record-id]');
    if (recEl) {
      const rec = store.getRecordById(recEl.dataset.recordId);
      if (rec) {
        store.currentResult = rec;
        router.navigate(`/result/${encodeURIComponent(rec.id)}`);
      }
    }
  });

  return { title: '首页', tab: 'home' };
}
