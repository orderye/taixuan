/**
 * 通用 UI 组件：Toast、Modal、五家全注阅读器（支持单家切换 + 五家并览对照）
 */
import { esc } from './lunar.js';

let toastTimer = null;

export function showToast(msg, duration = 2000) {
  const el = document.getElementById('tx-toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), duration);
}

export function showModal({ title = '提示', content = '', confirmText = '确定', cancelText = '取消', showCancel = true, danger = false }) {
  return new Promise((resolve) => {
    const mask = document.getElementById('tx-modal');
    if (!mask) return resolve(false);

    mask.innerHTML = `
      <div class="tx-modal" role="dialog" aria-modal="true">
        <div class="tx-modal-title">${esc(title)}</div>
        <div class="tx-modal-content">${esc(content)}</div>
        <div class="tx-modal-btns">
          ${showCancel ? `<button type="button" class="tx-modal-btn cancel">${esc(cancelText)}</button>` : ''}
          <button type="button" class="tx-modal-btn confirm ${danger ? 'danger' : ''}">${esc(confirmText)}</button>
        </div>
      </div>
    `;
    mask.classList.add('show');

    const close = (confirmed) => {
      mask.classList.remove('show');
      mask.removeEventListener('click', onMaskClick);
      document.removeEventListener('keydown', onKey);
      resolve(confirmed);
    };

    const onMaskClick = (e) => {
      if (e.target === mask && showCancel) close(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape' && showCancel) close(false);
    };

    mask.addEventListener('click', onMaskClick);
    document.addEventListener('keydown', onKey);

    const cancelBtn = mask.querySelector('.tx-modal-btn.cancel');
    const confirmBtn = mask.querySelector('.tx-modal-btn.confirm');
    if (cancelBtn) cancelBtn.addEventListener('click', () => close(false));
    if (confirmBtn) confirmBtn.addEventListener('click', () => close(true));
  });
}

/**
 * 挂载可复用的五家全注阅读器（支持单家精读 / 五家并览对照模式）
 */
export function mountAnnotationsViewer(container, annotations, title = '五家全注') {
  if (!container || !annotations || annotations.length === 0) return;

  let activeIdx = 0;
  let compareAll = false;

  const renderPanel = (a) => `
    <div class="annot-panel">
      <div class="annot-source-row">
        <span class="annot-era-badge">${esc(a.era)}</span>
        <span class="annot-source">${esc(a.source)}</span>
      </div>
      ${a.quote ? `
        <div class="annot-quote">
          <span class="quote-label">原文</span>
          <span class="quote-text">${esc(a.quote)}</span>
        </div>
      ` : ''}
      <div class="annot-gloss">${esc(a.gloss)}</div>
      <div class="annot-loc">辑自 ${esc(a.loc)}</div>
    </div>
  `;

  const render = () => {
    container.innerHTML = `
      <div class="annotations-card card">
        <div class="annot-header-bar">
          <div class="section-title">${esc(title)}</div>
          <button type="button" class="annot-mode-btn ${compareAll ? 'active' : ''}" data-annot-toggle="1">
            ${compareAll ? '切回单家' : '五家并览'}
          </button>
        </div>
        ${compareAll ? `
          <div class="annot-compare-list">
            ${annotations.map((a) => renderPanel(a)).join('')}
          </div>
        ` : `
          <div class="annot-tabs" role="tablist">
            ${annotations.map((a, i) => `
              <button type="button" role="tab" aria-selected="${activeIdx === i}" class="annot-tab ${activeIdx === i ? 'active' : ''}" data-annot-idx="${i}">
                <span class="annot-tab-era">${esc(a.era)}</span>
                <span class="annot-tab-name">${esc(a.name)}</span>
              </button>
            `).join('')}
          </div>
          <div class="annot-content">${renderPanel(annotations[activeIdx])}</div>
        `}
      </div>
    `;
  };

  container.addEventListener('click', (e) => {
    if (e.target.closest('[data-annot-toggle]')) {
      compareAll = !compareAll;
      render();
      return;
    }
    const tab = e.target.closest('[data-annot-idx]');
    if (tab) {
      activeIdx = Number(tab.dataset.annotIdx);
      render();
    }
  });

  render();
}

export async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch { /* fallback below */ }

  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch { /* noop */ }
  document.body.removeChild(ta);
  return ok;
}
