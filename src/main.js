/**
 * 应用入口：初始化主题、路由注册、桌面/移动导航联动
 */
import { Router } from './core/router.js';
import { store } from './core/store.js';
import { renderHomePage } from './pages/home.js';
import { renderDivinePage } from './pages/divine.js';
import { renderBrowsePage } from './pages/browse.js';
import { renderDetailPage } from './pages/detail.js';
import { renderResultPage } from './pages/result.js';
import { renderHistoryPage } from './pages/history.js';
import { renderAboutPage } from './pages/about.js';

function initApp() {
  // 应用主题
  const themeBtn = document.getElementById('theme-toggle');
  const syncThemeBtn = (theme) => {
    if (themeBtn) {
      themeBtn.textContent = theme === 'dark' ? '☀ 昼韵' : '☾ 玄夜';
      themeBtn.setAttribute('aria-label', theme === 'dark' ? '切换浅色宣纸主题' : '切换深色玄夜主题');
    }
  };
  syncThemeBtn(store.applyTheme());

  themeBtn?.addEventListener('click', () => {
    const next = store.toggleTheme();
    syncThemeBtn(next);
  });

  // 初始化路由
  const container = document.getElementById('page-container');
  const backBar = document.getElementById('back-bar');
  const backTitle = document.getElementById('back-title');
  const router = new Router(container);

  router
    .register('/', renderHomePage)
    .register('/divine', renderDivinePage)
    .register('/browse', renderBrowsePage)
    .register('/shou/:index', renderDetailPage)
    .register('/result/:id', renderResultPage)
    .register('/history', renderHistoryPage)
    .register('/about', renderAboutPage);

  // 导航高亮与返回栏联动
  router.onNavigate(({ meta }) => {
    const activeTab = meta.tab || '';
    document.querySelectorAll('[data-nav]').forEach((el) => {
      el.classList.toggle('active', el.dataset.nav === activeTab);
    });

    if (backBar && backTitle) {
      if (meta.isSubPage) {
        backBar.classList.remove('hidden');
        backTitle.textContent = meta.backTitle || meta.title || '';
      } else {
        backBar.classList.add('hidden');
      }
    }
  });

  // 绑定顶栏与底栏点击
  document.addEventListener('click', (e) => {
    const navEl = e.target.closest('[data-route]');
    if (navEl) {
      e.preventDefault();
      router.navigate(navEl.dataset.route);
      return;
    }
    if (e.target.closest('#back-btn')) {
      router.back('/');
    }
  });

  router.start();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
