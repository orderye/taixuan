/**
 * 历史记录页 — 搜索与休咎筛选、复盘预览、JSON 备份导出与导入恢复
 */
import { esc } from '../core/lunar.js';
import { store } from '../core/store.js';
import { showModal, showToast } from '../core/ui.js';

export function renderHistoryPage(el, { router }) {
  const state = {
    keyword: '',
    filter: 'all', // all | 休 | 咎 | noted
  };

  const renderList = () => {
    const all = store.getHistory();
    const kw = state.keyword.trim().toLowerCase();

    const filtered = all.filter((r) => {
      if (state.filter === '休' && r.zanXiuJiu !== '休') return false;
      if (state.filter === '咎' && r.zanXiuJiu !== '咎') return false;
      if (state.filter === 'noted' && !(r.note && r.note.trim())) return false;
      if (kw) {
        const hay = `${r.shouName} ${r.zanName} ${r.question || ''} ${r.note || ''} ${r.fortuneLevel || ''}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const listEl = el.querySelector('#history-list-box');
    const countEl = el.querySelector('#history-count');
    if (countEl) countEl.textContent = `共 ${all.length} 条（当前显示 ${filtered.length} 条）`;

    if (all.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-seal">录</div>
          <div style="font-weight:600;margin-bottom:4px">尚无占筮记录</div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:16px">每次起卦后将自动保存于本地浏览器</div>
          <button type="button" class="btn-primary" id="btn-empty-divine">前往起卦</button>
        </div>
      `;
      return;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `
        <div class="empty-state">
          <div class="empty-seal">寻</div>
          <div style="font-weight:600">没有符合筛选条件的记录</div>
        </div>
      `;
      return;
    }

    listEl.innerHTML = `
      <div class="record-list">
        ${filtered.map((r) => `
          <div class="record-card" data-record-id="${esc(r.id)}">
            <div class="record-main">
              <div class="recent-badge">
                <span class="recent-shou">${esc(r.shouName)}</span>
                <span class="recent-zan">${esc(r.zanName)}</span>
              </div>
              <div class="recent-body">
                <div class="recent-question" style="white-space:normal">${esc(r.question || '(无问)')}</div>
                <div class="recent-meta" style="flex-wrap:wrap;margin-top:6px">
                  <span class="tag tag-gold">${esc(r.shouXuan)}</span>
                  <span class="tag ${r.zanXiuJiu === '休' ? 'tag-jade' : 'tag-vermilion'}">${esc(r.zanXiuJiu)}</span>
                  <span class="tag tag-muted">${esc(r.fortuneLevel)}</span>
                </div>
                ${r.note ? `<div class="record-note-preview">复盘：${esc(r.note)}</div>` : ''}
              </div>
            </div>
            <div class="record-footer">
              <span>${esc(r.timeStr)} · ${esc(r.methodText || '')}</span>
              <button type="button" class="btn-ghost danger" data-del-id="${esc(r.id)}">删除</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  };

  el.innerHTML = `
    <div class="browse-toolbar">
      <div class="search-box">
        <input class="search-input" id="history-search" placeholder="搜索所问、首名、吉凶或复盘笔记……">
      </div>
      <div class="history-toolbar">
        <div class="xuan-pills">
          <button type="button" class="pill-btn active" data-hfilter="all">全部</button>
          <button type="button" class="pill-btn" data-hfilter="休">逢昼 · 休</button>
          <button type="button" class="pill-btn" data-hfilter="咎">逢夜 · 咎</button>
          <button type="button" class="pill-btn" data-hfilter="noted">有复盘</button>
        </div>
        <div class="history-actions">
          <button type="button" class="btn-ghost" id="btn-export">导出备份</button>
          <button type="button" class="btn-ghost" id="btn-import">导入恢复</button>
          <button type="button" class="btn-ghost danger" id="btn-clear-all">清空</button>
          <input type="file" id="import-file" accept="application/json" style="display:none">
        </div>
      </div>
      <div style="font-size:12.5px;color:var(--text-muted)" id="history-count"></div>
    </div>

    <div id="history-list-box"></div>
  `;

  el.querySelector('#history-search').addEventListener('input', (e) => {
    state.keyword = e.target.value;
    renderList();
  });

  const fileInput = el.querySelector('#import-file');
  fileInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const added = store.importBackup(text);
      showToast(`导入成功，新增 ${added} 条记录`);
      renderList();
    } catch {
      showToast('导入失败：文件格式无效');
    }
    fileInput.value = '';
  });

  el.addEventListener('click', async (e) => {
    if (e.target.closest('#btn-empty-divine')) {
      router.navigate('/divine');
      return;
    }

    const filterBtn = e.target.closest('[data-hfilter]');
    if (filterBtn) {
      state.filter = filterBtn.dataset.hfilter;
      el.querySelectorAll('[data-hfilter]').forEach((b) => b.classList.toggle('active', b.dataset.hfilter === state.filter));
      renderList();
      return;
    }

    if (e.target.closest('#btn-export')) {
      const blob = new Blob([store.exportBackup()], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `taixuan-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('已导出 JSON 备份文件');
      return;
    }

    if (e.target.closest('#btn-import')) {
      fileInput.click();
      return;
    }

    if (e.target.closest('#btn-clear-all')) {
      if (store.getHistory().length === 0) return;
      const ok = await showModal({
        title: '清空占筮记录',
        content: '确定清空全部本地占筮记录？建议先点击“导出备份”，清空后不可恢复。',
        confirmText: '确认清空',
        danger: true,
      });
      if (ok) {
        store.clearHistory();
        renderList();
        showToast('已清空记录');
      }
      return;
    }

    const delBtn = e.target.closest('[data-del-id]');
    if (delBtn) {
      e.stopPropagation();
      const id = delBtn.dataset.delId;
      const ok = await showModal({
        title: '删除记录',
        content: '确定删除此条占筮记录？',
        confirmText: '删除',
        danger: true,
      });
      if (ok) {
        store.deleteRecord(id);
        renderList();
        showToast('已删除');
      }
      return;
    }

    const card = e.target.closest('[data-record-id]');
    if (card) {
      const rec = store.getRecordById(card.dataset.recordId);
      if (rec) {
        store.currentResult = rec;
        router.navigate(`/result/${encodeURIComponent(rec.id)}`);
      }
    }
  });

  renderList();

  return { title: '占筮记录', tab: 'history' };
}
