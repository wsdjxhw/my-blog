(() => {
  if (window.blogBilibili) return;

  function emit(action, bvid, page, source) {
    window.dispatchEvent(new CustomEvent('blog:video', {
      detail: { provider: 'bilibili', action, bvid, page, source, path: window.location.pathname }
    }));
  }

  function mount(container, bvid, page = 1, source = 'article') {
    if (!container || !/^BV[0-9A-Za-z]{10}$/.test(bvid || '') ||
        !Number.isInteger(page) || page < 1 || page > 9999) return false;

    const url = new URL('https://player.bilibili.com/player.html');
    url.searchParams.set('bvid', bvid);
    url.searchParams.set('p', String(page));
    url.searchParams.set('autoplay', '1');

    const frame = document.createElement('iframe');
    frame.className = 'bili-embed__player';
    frame.title = 'B 站视频 ' + bvid;
    frame.allow = 'autoplay; fullscreen; picture-in-picture';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.addEventListener('load', () => emit('iframe_load', bvid, page, source), { once: true });
    frame.src = url.href;

    const fallback = document.createElement('a');
    fallback.className = 'bili-embed__external';
    fallback.href = 'https://www.bilibili.com/video/' + bvid + '/?p=' + page;
    fallback.target = '_blank';
    fallback.rel = 'noopener noreferrer';
    fallback.textContent = '在 B 站打开';

    emit('activate', bvid, page, source);
    container.replaceChildren(frame, fallback);
    frame.focus();
    return true;
  }

  window.blogBilibili = Object.freeze({ mount });

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest('.bili-embed__activate');
    if (!link) return;
    const embed = link.closest('.bili-embed');
    if (mount(embed, embed?.dataset.bvid, Number(embed?.dataset.page), 'article')) event.preventDefault();
  });
})();
