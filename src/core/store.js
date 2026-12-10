/**
 * 本地持久化状态管理
 * 兼容旧版 localStorage key (`divinationHistory`)，新增收藏、复盘笔记、主题偏好与 JSON 导入导出
 */

const KEYS = {
  HISTORY: 'divinationHistory',
  BOOKMARKS: 'taixuanBookmarks',
  THEME: 'taixuanTheme',
};

const MAX_HISTORY = 200;

function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 隐私模式或空间已满时静默降级
  }
}

class Store {
  constructor() {
    this.history = readJSON(KEYS.HISTORY, []);
    this.bookmarks = new Set(readJSON(KEYS.BOOKMARKS, []));
    this.theme = this._loadTheme();
    this.currentResult = null;
  }

  _loadTheme() {
    try {
      const saved = localStorage.getItem(KEYS.THEME);
      if (saved === 'dark' || saved === 'light') return saved;
    } catch { /* noop */ }
    if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
    return 'light';
  }

  applyTheme(theme = this.theme) {
    this.theme = theme === 'dark' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', this.theme);
    }
    try {
      localStorage.setItem(KEYS.THEME, this.theme);
    } catch { /* noop */ }
    return this.theme;
  }

  toggleTheme() {
    return this.applyTheme(this.theme === 'dark' ? 'light' : 'dark');
  }

  // ============ 占卜历史 ============
  getHistory() {
    return this.history;
  }

  getRecordById(id) {
    return this.history.find((r) => r.id === id) || null;
  }

  addRecord(record) {
    this.history.unshift(record);
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(0, MAX_HISTORY);
    }
    this.currentResult = record;
    writeJSON(KEYS.HISTORY, this.history);
  }

  updateRecordNote(id, note) {
    const rec = this.getRecordById(id);
    if (!rec) return false;
    rec.note = String(note || '').trim();
    rec.noteUpdatedAt = Date.now();
    writeJSON(KEYS.HISTORY, this.history);
    return true;
  }

  deleteRecord(id) {
    this.history = this.history.filter((r) => r.id !== id);
    if (this.currentResult && this.currentResult.id === id) {
      this.currentResult = null;
    }
    writeJSON(KEYS.HISTORY, this.history);
  }

  clearHistory() {
    this.history = [];
    this.currentResult = null;
    try {
      localStorage.removeItem(KEYS.HISTORY);
    } catch { /* noop */ }
  }

  exportBackup() {
    return JSON.stringify(
      {
        version: 2,
        exportedAt: new Date().toISOString(),
        history: this.history,
        bookmarks: Array.from(this.bookmarks),
      },
      null,
      2
    );
  }

  importBackup(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || !Array.isArray(parsed.history)) {
      throw new Error('备份格式无效');
    }
    const existingIds = new Set(this.history.map((r) => r.id));
    let added = 0;
    for (const item of parsed.history) {
      if (item && item.id && item.shouIndex && !existingIds.has(item.id)) {
        this.history.push(item);
        existingIds.add(item.id);
        added++;
      }
    }
    this.history.sort((a, b) => (b.time || 0) - (a.time || 0));
    if (this.history.length > MAX_HISTORY) {
      this.history = this.history.slice(0, MAX_HISTORY);
    }
    writeJSON(KEYS.HISTORY, this.history);

    if (Array.isArray(parsed.bookmarks)) {
      for (const b of parsed.bookmarks) {
        const idx = Number(b);
        if (idx >= 1 && idx <= 81) this.bookmarks.add(idx);
      }
      writeJSON(KEYS.BOOKMARKS, Array.from(this.bookmarks));
    }
    return added;
  }

  // ============ 典籍收藏 ============
  isBookmarked(shouIndex) {
    return this.bookmarks.has(Number(shouIndex));
  }

  toggleBookmark(shouIndex) {
    const idx = Number(shouIndex);
    if (this.bookmarks.has(idx)) {
      this.bookmarks.delete(idx);
    } else {
      this.bookmarks.add(idx);
    }
    writeJSON(KEYS.BOOKMARKS, Array.from(this.bookmarks));
    return this.bookmarks.has(idx);
  }

  getBookmarks() {
    return Array.from(this.bookmarks).sort((a, b) => a - b);
  }
}

export const store = new Store();
