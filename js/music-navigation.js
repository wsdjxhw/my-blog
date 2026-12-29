// 只有开始听歌后才接管站内跳转。保留原来的 audio，让每个内容页独立运行 Fluid。
(() => {
  const music = window.blogMusic;
  if (!music || window !== window.top) return;
  const { audio } = music;
  const siteRoot = new URL('../', document.currentScript.src).pathname;
  const initialTitle = document.title;
  const initialPath = location.pathname.replace(/index\.html$/, '');
  const dock = document.querySelector('.music-dock');
  const link = dock.querySelector('a');
  const musicPath = link.pathname;
  const cover = link.querySelector('img');
  const [prev, button, next] = dock.querySelectorAll('button');
  let frame;
  let initialScroll = 0;

  // 读文章时切换主题，悬浮控件和外层页面也要同步。
  function syncTheme() {
    const scheme = frame?.contentDocument?.documentElement.dataset.userColorScheme;
    if (!scheme || scheme === document.documentElement.dataset.userColorScheme) return;
    document.documentElement.dataset.userColorScheme = scheme;
    const icon = document.getElementById('color-toggle-icon');
    if (icon) {
      icon.className = 'iconfont icon-' + scheme;
      icon.setAttribute('data', scheme === 'dark' ? 'light' : 'dark');
    }
  }
  const themeObserver = new MutationObserver(syncTheme);

  function syncDock() {
    const track = music.current;
    dock.hidden = location.pathname.replace(/index\.html$/, '') === musicPath || !track?.audio;
    if (dock.hidden) return;
    if (cover.getAttribute('src') !== track.cover) cover.src = track.cover;
    link.title = track.title;
    link.querySelector('strong').textContent = track.title;
    link.querySelector('small').textContent = music.error ? '播放失败' : music.playlist.title;
    button.setAttribute('aria-label', audio.paused ? '播放' : '暂停');
    button.classList.toggle('is-playing', !audio.paused);
  }

  function showPage() {
    const url = new URL(location.href);
    if (frame) {
      themeObserver.disconnect();
      frame.remove();
      frame = null;
    } else {
      initialScroll = window.scrollY;
    }
    syncDock();
    if (url.pathname.replace(/index\.html$/, '') === initialPath) {
      document.title = initialTitle;
      window.scrollTo({ top: initialScroll, behavior: 'instant' });
      (document.querySelector('.music-play') || button).focus({ preventScroll: true });
      return;
    }

    // 每次只保留一个内容页。新建时设置 src，避免子页面额外添加一条历史记录。
    const page = document.createElement('iframe');
    frame = page;
    page.className = 'music-page';
    page.title = '博客内容';
    page.allowFullscreen = true;
    page.addEventListener('load', () => {
      if (page !== frame) return;
      const doc = page.contentDocument;
      if (!doc) return;
      syncTheme();
      themeObserver.observe(doc.documentElement, { attributes: true, attributeFilter: ['data-user-color-scheme'] });
      document.title = doc.title || initialTitle;
      page.title = document.title;
      doc.addEventListener('click', navigate, true);
      if (history.state?.initialScroll != null) {
        page.contentWindow.scrollTo({ top: history.state.initialScroll, behavior: 'instant' });
      }
      page.contentWindow.focus();
    });
    page.src = url.href;
    document.body.append(page);
  }

  function navigate(event) {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.altKey || event.shiftKey) return;
    const link = event.target.closest('a[href]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    if (!/^https?:$/.test(link.protocol)) return;
    const url = new URL(link.href);
    if (url.origin !== location.origin || !url.pathname.startsWith(siteRoot)) {
      if (frame) link.target = '_top';
      return;
    }
    if (!/\/(?:[^/]+\.html)?$/.test(url.pathname)) return;
    if (url.pathname === location.pathname && url.search === location.search) {
      if (!url.hash && !link.getAttribute('href').startsWith('#')) event.preventDefault();
      return;
    }

    event.preventDefault();
    if (frame) history.replaceState({ initialScroll: frame.contentDocument?.defaultView.scrollY }, '');
    else document.querySelector('#modalSearch.show .close')?.click();
    history.pushState({}, '', url);
    showPage();
  }

  function activate() {
    document.body.append(dock);
    prev.addEventListener('click', () => music.step(-1));
    next.addEventListener('click', () => music.step(1));
    button.addEventListener('click', music.toggle);
    syncDock();
    music.events.addEventListener('change', syncDock);
    document.addEventListener('click', navigate, true);
    window.addEventListener('popstate', showPage);
  }
  audio.addEventListener('play', activate, { once: true });
  // 首次加载失败也要能在首页重试。
  audio.addEventListener('error', () => {
    if (dock.parentNode !== document.body && music.current?.audio) {
      audio.removeEventListener('play', activate);
      activate();
    }
  });
})();
