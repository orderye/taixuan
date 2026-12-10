/**
 * 轻量级 Hash 路由引擎
 * 支持浏览器前进/后退、直链分享、页面卸载清理（防定时器/监听器泄漏）
 */

export class Router {
  constructor(container) {
    this.container = container;
    this.routes = [];
    this.currentCleanup = null;
    this.currentRoute = null;
    this.onNavigateCallbacks = [];
  }

  register(pattern, handler) {
    const paramNames = [];
    const regexStr = pattern.replace(/:([^/]+)/g, (_, name) => {
      paramNames.push(name);
      return '([^/]+)';
    });
    this.routes.push({
      pattern,
      regex: new RegExp(`^${regexStr}$`),
      paramNames,
      handler,
    });
    return this;
  }

  onNavigate(fn) {
    this.onNavigateCallbacks.push(fn);
  }

  navigate(path) {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const targetHash = `#${normalized}`;
    if (window.location.hash === targetHash) {
      this.resolve();
    } else {
      window.location.hash = targetHash;
    }
  }

  back(fallback = '/') {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      this.navigate(fallback);
    }
  }

  start() {
    window.addEventListener('hashchange', () => this.resolve());
    this.resolve();
  }

  getPath() {
    const raw = window.location.hash.replace(/^#/, '');
    return raw || '/';
  }

  resolve() {
    const fullPath = this.getPath();
    const [pathOnly, queryStr] = fullPath.split('?');
    const path = pathOnly || '/';
    const query = Object.fromEntries(new URLSearchParams(queryStr || ''));

    let matched = null;
    let params = {};

    for (const route of this.routes) {
      const m = path.match(route.regex);
      if (m) {
        matched = route;
        route.paramNames.forEach((name, idx) => {
          params[name] = decodeURIComponent(m[idx + 1]);
        });
        break;
      }
    }

    if (!matched) {
      this.navigate('/');
      return;
    }

    // 清理上一页的定时器、全局键盘监听等副作用
    if (typeof this.currentCleanup === 'function') {
      try {
        this.currentCleanup();
      } catch { /* noop */ }
      this.currentCleanup = null;
    }

    this.currentRoute = { pattern: matched.pattern, path, params, query };
    this.container.innerHTML = '';

    const pageEl = document.createElement('div');
    pageEl.className = 'page-view fade-in';
    this.container.appendChild(pageEl);

    const meta = matched.handler(pageEl, { params, query, router: this }) || {};
    if (typeof meta.cleanup === 'function') {
      this.currentCleanup = meta.cleanup;
    }
    if (meta.title) {
      document.title = `${meta.title} · 太玄经`;
    }

    window.scrollTo({ top: 0, behavior: 'instant' });

    for (const cb of this.onNavigateCallbacks) {
      cb({ path, pattern: matched.pattern, meta });
    }
  }
}
