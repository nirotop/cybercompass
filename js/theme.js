/* ==========================================================================
   КиберКомпас — Управление темой (Dark / Light) и адаптивной навигацией
   100% локально, без сторонних библиотек и трекеров
   ========================================================================== */

(() => {
  const root = document.documentElement;
  const themeBtn = document.getElementById('theme-toggle');
  const burger = document.getElementById('burger-btn');
  const navMenu = document.getElementById('nav-menu');

  // 1. Инициализация цветовой темы с учётом localStorage и настроек ОС
  const savedTheme = localStorage.getItem('cybercompass-theme');
  const systemLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  root.dataset.theme = savedTheme || (systemLight ? 'light' : 'dark');

  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      localStorage.setItem('cybercompass-theme', next);
      themeBtn.setAttribute(
        'aria-label',
        next === 'dark' ? 'Переключить на светлую тему' : 'Переключить на тёмную тему'
      );
    });
  }

  // 2. Адаптивное бургер-меню
  if (burger && navMenu) {
    const closeMenu = () => {
      burger.classList.remove('open');
      navMenu.classList.remove('open');
      burger.setAttribute('aria-expanded', 'false');
    };

    burger.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      burger.classList.toggle('open', isOpen);
      burger.setAttribute('aria-expanded', String(isOpen));
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });
  }

  // 3. Подсветка активной страницы в навигации
  const currentFile = window.location.pathname.split('/').pop() || 'index.html';
  document.querySelectorAll('#nav-menu a').forEach((link) => {
    const href = link.getAttribute('href');
    if (href === currentFile) {
      link.classList.add('active');
      link.setAttribute('aria-current', 'page');
    }
  });
})();
