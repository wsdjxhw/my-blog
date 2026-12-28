// 只有开始听歌后才接管站内跳转。保留原来的 audio，让每个内容页独立运行 Fluid。
(() => {
  const audio = document.querySelector('.music audio');
  if (!audio || window !== window.top) return;
  const siteRoot = new URL('../', document.currentScript.src).pathname;
  const musicTitle = document.title;
  const musicPath = location.pathname.replace(/index\.html$/, '');
  const dock = document.querySelector('.music-dock');
  const cover = dock.querySelector('img');
  const button = dock.querySelector('button');
  const play = document.querySelector('.music-play');
  let frame;
  let musicScroll = 0;

  // 读文章时切换主题，悬浮控件和原来的音乐页也要同步。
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
    const track = document.querySelector('.music-track[aria-current="true"]');
    const title = track.querySelector('strong').textContent;
    cover.src = track.querySelector('img').src;
    dock.querySelector('a').title = title;
    button.setAttribute('aria-label', (audio.paused ? '播放' : '暂停') + title);
    button.classList.toggle('is-playing', !audio.paused);
  }

  function showPage() {
    const url = new URL(location.href);
    if (frame) {
      themeObserver.disconnect();
      frame.remove();
      frame = null;
    } else {
      musicScroll = window.scrollY;
    }
    if (url.pathname.replace(/index\.html$/, '') === musicPath) {
      dock.hidden = true;
      document.title = musicTitle;
      window.scrollTo({ top: musicScroll, behavior: 'instant' });
      play.focus({ preventScroll: true });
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
      document.title = doc.title || musicTitle;
      page.title = document.title;
      doc.addEventListener('click', navigate, true);
      if (history.state?.musicScroll != null) {
        page.contentWindow.scrollTo({ top: history.state.musicScroll, behavior: 'instant' });
      }
      page.contentWindow.focus();
    });
    page.src = url.href;
    document.body.append(page);
    dock.hidden = false;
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
    if (frame) history.replaceState({ musicScroll: frame.contentDocument?.defaultView.scrollY }, '');
    else document.querySelector('#modalSearch.show .close')?.click();
    history.pushState({}, '', url);
    showPage();
  }

  audio.addEventListener('play', () => {
    document.body.append(dock);
    button.append(play.querySelector('svg').cloneNode(true));
    button.addEventListener('click', () => play.click());
    syncDock();
    for (const event of ['play', 'pause', 'error']) audio.addEventListener(event, syncDock);
    document.addEventListener('click', navigate, true);
    window.addEventListener('popstate', showPage);
  }, { once: true });
})();
