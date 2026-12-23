/**
 * 首详情页 — SVG 玄象图、首辞、五家全注（支持单家/并览）、九赞全览、键盘翻首
 */
import {
  ZAN_POSITIONS,
  ZAN_WUXING,
  getShouInfo,
  zanDayNight,
  zanXiuJiu,
  getBiao,
  renderShouSvg,
} from '../core/engine.js';
import { esc } from '../core/lunar.js';
import { getShouData, getZanData } from '../data/shou-data.js';
import { getAnnotations } from '../data/annotations.js';
import { store } from '../core/store.js';
import { mountAnnotationsViewer, showToast } from '../core/ui.js';

export function renderDetailPage(el, { params, query, router }) {
  const index = Math.min(81, Math.max(1, parseInt(params.index, 10) || 1));
  const highlightZan = parseInt(query.zan, 10) || 0;
  const shouData = getShouData(index);

  if (!shouData) {
    router.navigate('/browse');
    return { title: '首详情' };
  }

  const info = getShouInfo(index);
  const annotations = getAnnotations(index);
  const bookmarked = store.isBookmarked(index);

  const zanList = ZAN_POSITIONS.map((zp) => {
    const zData = getZanData(index, zp.index);
    const biao = getBiao(zp.index);
    return {
      ...zp,
      wuxing: ZAN_WUXING[zp.index],
      dayNight: zanDayNight(index, zp.index),
      xiuJiu: zanXiuJiu(index, zp.index),
      biaoType: biao.type,
      ci: zData ? zData.ci : '(赞辞待补)',
      ce: zData ? zData.ce : '',
    };
  });

  el.innerHTML = `
    <section class="hero-banner-card">
      <a class="bookmark-fab btn-outline" href="shou/${index}/" target="_blank" rel="noopener" id="btn-seo-static" style="text-decoration:none">静态原文页</a>
      <button type="button" class="bookmark-fab ${bookmarked ? 'active' : ''}" id="btn-bookmark">
        ${bookmarked ? '★ 已收藏' : '☆ 收藏'}
      </button>
      ${renderShouSvg(info.digits, { width: 108, height: 68, strokeWidth: 6.5 })}
      <div class="banner-name">${esc(shouData.name)}</div>
      <div class="banner-meta">
        <span class="tag tag-gold">${esc(info.xuan)}</span>
        <span class="tag tag-jade">${esc(info.yinYang)}首</span>
        <span class="tag tag-gold">${esc(info.jiuTian)}</span>
      </div>
      <div class="banner-pos">第 ${index} 首 · 方${info.fang} 州${info.zhou} 部${info.bu} 家${info.jia}</div>
    </section>

    <div class="two-col-grid">
      <div class="stack-col">
        <section class="card">
          <div class="section-title">首辞</div>
          <div class="ci-text">${esc(shouData.ci)}</div>
        </section>

        <section class="card">
          <div class="section-title">九赞与测辞</div>
          <div class="zan-list">
            ${zanList.map((z) => `
              <div class="zan-item ${highlightZan === z.index ? 'highlight' : ''}">
                <div class="zan-item-head">
                  <span class="zan-item-name">${esc(z.name)}</span>
                  <div style="display:flex;gap:5px;flex-wrap:wrap">
                    <span class="tag tag-gold">${esc(z.wuxing)}</span>
                    <span class="tag ${z.xiuJiu === '休' ? 'tag-jade' : 'tag-vermilion'}">${esc(z.xiuJiu)}</span>
                    <span class="tag tag-muted">${esc(z.dayNight)}</span>
                    <span class="tag tag-muted">${esc(z.biaoType)}</span>
                  </div>
                </div>
                <div class="zan-item-sub">${esc(z.subName)} · ${esc(z.category)}${esc(z.level)}</div>
                <div class="zan-ci-line"><strong>辞：</strong>${esc(z.ci)}</div>
                ${z.ce ? `<div class="zan-ce-line"><strong>测：</strong>${esc(z.ce)}</div>` : ''}
              </div>
            `).join('')}
          </div>
        </section>
      </div>

      <div class="stack-col">
        <div id="detail-annotations"></div>
      </div>
    </div>

    <div class="pager-bar">
      <button type="button" class="btn-outline" id="btn-prev" ${index <= 1 ? 'disabled' : ''}>‹ 上一首</button>
      <span style="font-family:var(--font-mono);font-size:13px;color:var(--text-muted)">${index} / 81</span>
      <button type="button" class="btn-outline" id="btn-next" ${index >= 81 ? 'disabled' : ''}>下一首 ›</button>
    </div>
  `;

  mountAnnotationsViewer(el.querySelector('#detail-annotations'), annotations, '五家全注');

  el.querySelector('#btn-bookmark').addEventListener('click', (e) => {
    const nowSaved = store.toggleBookmark(index);
    e.currentTarget.classList.toggle('active', nowSaved);
    e.currentTarget.textContent = nowSaved ? '★ 已收藏' : '☆ 收藏';
    showToast(nowSaved ? `已收藏「${shouData.name}」首` : '已取消收藏');
  });

  el.querySelector('#btn-prev').addEventListener('click', () => {
    if (index > 1) router.navigate(`/shou/${index - 1}`);
  });
  el.querySelector('#btn-next').addEventListener('click', () => {
    if (index < 81) router.navigate(`/shou/${index + 1}`);
  });

  const onKeyDown = (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (e.key === 'ArrowLeft' && index > 1) router.navigate(`/shou/${index - 1}`);
    if (e.key === 'ArrowRight' && index < 81) router.navigate(`/shou/${index + 1}`);
  };
  document.addEventListener('keydown', onKeyDown);

  return {
    title: `第${index}首 · ${shouData.name}`,
    backTitle: `第${index}首 · ${shouData.name}`,
    isSubPage: true,
    cleanup() {
      document.removeEventListener('keydown', onKeyDown);
    },
  };
}
