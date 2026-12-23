/**
 * 浏览页 — 三玄九州分览、阴阳/收藏筛选、全文检索（首辞 + 729赞 + 405条五家全注）
 */
import { SAN_XUAN, getShouInfo, renderShouSvg } from '../core/engine.js';
import { esc, highlightText } from '../core/lunar.js';
import { getAllShou, getXuanGroup } from '../data/shou-data.js';
import { getAnnotations } from '../data/annotations.js';
import { store } from '../core/store.js';

export function renderBrowsePage(el, { router }) {
  const state = {
    xuanIdx: 0,           // 0 天玄, 1 地玄, 2 人玄, -1 全部81首
    yinYangFilter: 'all', // all | 阳 | 阴 | bookmarked
    keyword: '',
  };

  const searchFullText = (kw) => {
    const q = kw.trim();
    if (!q) return [];
    const hits = [];
    const all = getAllShou();

    for (const shou of all) {
      const info = getShouInfo(shou.index);
      // 1. 首名、首序、首辞
      if (String(shou.index) === q || shou.name.includes(q) || shou.ci.includes(q)) {
        hits.push({
          index: shou.index,
          name: shou.name,
          xuan: info.xuan,
          jiuTian: info.jiuTian,
          matchType: '首辞',
          snippet: shou.ci,
        });
        continue;
      }
      // 2. 九赞与测辞
      let foundZan = null;
      for (const z of shou.zan || []) {
        if ((z.ci && z.ci.includes(q)) || (z.ce && z.ce.includes(q))) {
          foundZan = z;
          break;
        }
      }
      if (foundZan) {
        hits.push({
          index: shou.index,
          name: shou.name,
          xuan: info.xuan,
          jiuTian: info.jiuTian,
          matchType: `${foundZan.name}赞`,
          snippet: `${foundZan.ci}　测曰：${foundZan.ce}`,
        });
        continue;
      }
      // 3. 五家全注
      const annots = getAnnotations(shou.index);
      const foundAnnot = annots.find((a) => (a.gloss && a.gloss.includes(q)) || (a.quote && a.quote.includes(q)));
      if (foundAnnot) {
        const raw = foundAnnot.gloss.includes(q) ? foundAnnot.gloss : foundAnnot.quote;
        const pos = raw.indexOf(q);
        const start = Math.max(0, pos - 24);
        const end = Math.min(raw.length, pos + q.length + 56);
        const snippet = (start > 0 ? '…' : '') + raw.slice(start, end) + (end < raw.length ? '…' : '');
        hits.push({
          index: shou.index,
          name: shou.name,
          xuan: info.xuan,
          jiuTian: info.jiuTian,
          matchType: `${foundAnnot.name}注`,
          snippet,
        });
      }
    }
    return hits;
  };

  const renderCard = (s) => {
    const info = getShouInfo(s.index);
    const bookmarked = store.isBookmarked(s.index);
    return `
      <div class="shou-card" data-shou-index="${s.index}">
        <div class="shou-card-head">
          <span class="shou-card-name">${esc(s.name)}</span>
          ${renderShouSvg(info.digits, { width: 32, height: 24, strokeWidth: 3.6 })}
        </div>
        <div class="shou-card-ci">${esc(s.ci)}</div>
        <div class="shou-card-foot">
          <span>第${s.index}首 · ${info.yinYang}</span>
          <a class="seo-shou-link" href="shou/${s.index}/" target="_blank" rel="noopener" title="静态研读页">原文页</a>
          <span>${bookmarked ? '<span class="bookmark-dot" title="已收藏">★</span>' : esc(info.position)}</span>
        </div>
      </div>
    `;
  };

  const renderContent = () => {
    const body = el.querySelector('#browse-body');
    if (!body) return;

    if (state.keyword.trim()) {
      const hits = searchFullText(state.keyword);
      body.innerHTML = `
        <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px">
          全文检索“${esc(state.keyword.trim())}”（覆盖 81 首、729 赞及五家全注），共找到 <strong>${hits.length}</strong> 首
        </div>
        ${hits.length > 0 ? `
          <div class="search-hit-list">
            ${hits.map((h) => `
              <div class="search-hit-card" data-shou-index="${h.index}">
                <div class="search-hit-head">
                  <span class="search-hit-name">${highlightText(h.name, state.keyword)}</span>
                  <span class="tag tag-gold">第${h.index}首</span>
                  <span class="tag tag-muted">${esc(h.xuan)} · ${esc(h.jiuTian)}</span>
                  <span class="tag tag-jade">${esc(h.matchType)}</span>
                </div>
                <div class="search-hit-snippet">${highlightText(h.snippet, state.keyword)}</div>
              </div>
            `).join('')}
          </div>
        ` : `
          <div class="empty-state">
            <div class="empty-seal">寻</div>
            <div style="font-weight:600;margin-bottom:4px">未找到匹配经文</div>
            <div style="font-size:13px;color:var(--text-muted)">可尝试搜索首名（如“中”“周”）、首序（如“42”）或经文/注释关键字</div>
          </div>
        `}
      `;
      return;
    }

    const filterList = (list) => {
      if (state.yinYangFilter === 'all') return list;
      if (state.yinYangFilter === 'bookmarked') return list.filter((s) => store.isBookmarked(s.index));
      return list.filter((s) => getShouInfo(s.index).yinYang === state.yinYangFilter);
    };

    if (state.xuanIdx === -1 || state.yinYangFilter === 'bookmarked') {
      const list = filterList(getAllShou());
      if (list.length === 0) {
        body.innerHTML = `
          <div class="empty-state">
            <div class="empty-seal">藏</div>
            <div style="font-weight:600;margin-bottom:4px">暂无收藏经文</div>
            <div style="font-size:13px;color:var(--text-muted)">打开任意一首详情页，点击右上角“收藏”即可归入此处</div>
          </div>
        `;
        return;
      }
      body.innerHTML = `<div class="shou-grid">${list.map(renderCard).join('')}</div>`;
      return;
    }

    const fang = state.xuanIdx + 1;
    const xuanName = SAN_XUAN[state.xuanIdx];
    const groupList = filterList(getXuanGroup(fang));
    const zhouNames = ['一州', '二州', '三州'];

    body.innerHTML = [1, 2, 3].map((z) => {
      const zList = groupList.filter((s) => getShouInfo(s.index).zhou === z);
      if (zList.length === 0) return '';
      return `
        <section class="zhou-section">
          <div class="zhou-header">
            <span class="zhou-title">${esc(xuanName)} · ${zhouNames[z - 1]}</span>
            <div class="zhou-line"></div>
          </div>
          <div class="shou-grid">${zList.map(renderCard).join('')}</div>
        </section>
      `;
    }).join('');
  };

  el.innerHTML = `
    <div class="browse-toolbar">
      <div class="search-box">
        <input class="search-input" id="browse-search" placeholder="全文检索：首名、首序、首辞、729赞辞或五家注释……">
        <button type="button" class="search-clear" id="search-clear" aria-label="清空">×</button>
      </div>
      <div class="filter-row">
        <div class="xuan-pills" id="xuan-pills">
          ${SAN_XUAN.map((name, i) => `<button type="button" class="pill-btn ${i === 0 ? 'active' : ''}" data-xuan="${i}">${esc(name)}</button>`).join('')}
          <button type="button" class="pill-btn" data-xuan="-1">全览 81 首</button>
        </div>
        <div class="xuan-pills" id="yy-pills">
          <button type="button" class="pill-btn active" data-yy="all">全部</button>
          <button type="button" class="pill-btn" data-yy="阳">阳首</button>
          <button type="button" class="pill-btn" data-yy="阴">阴首</button>
          <button type="button" class="pill-btn" data-yy="bookmarked">★ 收藏</button>
        </div>
      </div>
    </div>
    <div id="browse-body"></div>
  `;

  const searchInput = el.querySelector('#browse-search');
  const clearBtn = el.querySelector('#search-clear');

  searchInput.addEventListener('input', (e) => {
    state.keyword = e.target.value;
    clearBtn.classList.toggle('visible', state.keyword.length > 0);
    renderContent();
  });

  clearBtn.addEventListener('click', () => {
    state.keyword = '';
    searchInput.value = '';
    clearBtn.classList.remove('visible');
    renderContent();
    searchInput.focus();
  });

  el.addEventListener('click', (e) => {
    const xuanBtn = e.target.closest('[data-xuan]');
    if (xuanBtn) {
      state.xuanIdx = Number(xuanBtn.dataset.xuan);
      if (state.yinYangFilter === 'bookmarked') {
        state.yinYangFilter = 'all';
        el.querySelectorAll('[data-yy]').forEach((b) => b.classList.toggle('active', b.dataset.yy === 'all'));
      }
      el.querySelectorAll('[data-xuan]').forEach((b) => b.classList.toggle('active', Number(b.dataset.xuan) === state.xuanIdx));
      renderContent();
      return;
    }

    const yyBtn = e.target.closest('[data-yy]');
    if (yyBtn) {
      state.yinYangFilter = yyBtn.dataset.yy;
      el.querySelectorAll('[data-yy]').forEach((b) => b.classList.toggle('active', b.dataset.yy === state.yinYangFilter));
      renderContent();
      return;
    }

    const card = e.target.closest('[data-shou-index]');
    if (card) {
      router.navigate(`/shou/${card.dataset.shouIndex}`);
    }
  });

  renderContent();

  return { title: '典籍全览', tab: 'browse' };
}
