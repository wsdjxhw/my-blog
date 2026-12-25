(() => {
  const links = document.querySelectorAll('a[data-summary]');
  let active;
  let timer;

  const icons = {
    category: 'M3 6h7l2 2h9v12H3z',
    date: 'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',
    words: 'M4 16 16 4l4 4L8 20l-5 1zM13 7l4 4',
    minutes: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
    tag: 'M3 3h9l10 10-9 9L3 12zM8 8h.1'
  };

  function item(icon, text) {
    const span = document.createElement('span');
    span.className = 'preview-' + icon;
    span.innerHTML = `<svg viewBox="0 0 24 24"><path d="${icons[icon]}"/></svg>`;
    span.append(text);
    return span;
  }

  function details(link) {
    const meta = JSON.parse(link.dataset.preview);
    const info = document.createElement('div');
    info.className = 'preview-info';
    info.innerHTML = `<div class="preview-meta"></div>
      <strong></strong><p></p>
      <div class="preview-tags"></div><span class="preview-more">阅读全文</span>`;
    const header = info.querySelector('.preview-meta');
    if (meta.category) header.append(item('category', meta.category));
    header.append(item('date', meta.date), item('words', meta.words + ' 字'),
      item('minutes', meta.minutes + ' 分钟'));
    info.querySelector('strong').textContent = link.querySelector('.list-group-item-title, .category-post').textContent;
    info.querySelector('p').textContent = link.dataset.summary;
    const tags = info.querySelector('.preview-tags');
    for (const tag of meta.tags) tags.append(item('tag', tag));
    return info;
  }

  function close() {
    clearTimeout(timer);
    timer = null;
    active?.classList.remove('preview-open');
    active = null;
  }

  function open(link) {
    if (active === link) return;
    close();
    active = link;
    const drawer = link.querySelector('.post-preview');
    if (!drawer.firstChild) {
      const sheet = document.createElement('div');
      const image = document.createElement('img');
      image.alt = '';
      image.onerror = () => image.remove();
      image.src = link.dataset.cover;
      sheet.append(image, details(link));
      drawer.append(sheet);
    }
    link.classList.add('preview-open');
  }

  for (const link of links) {
    const heading = document.createElement('div');
    heading.className = 'preview-heading';
    heading.append(...link.childNodes);
    const drawer = document.createElement('div');
    drawer.className = 'post-preview';
    drawer.setAttribute('aria-hidden', 'true');
    link.append(heading, drawer);

    // 列表收起时会有其他行经过光标。只响应鼠标主动移动，避免连续误触。
    link.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || active === link || timer) return;
      timer = setTimeout(() => open(link), 120);
    });
    link.addEventListener('pointerleave', () => {
      clearTimeout(timer);
      timer = null;
      if (active === link && !link.matches(':focus-visible')) close();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) open(link);
    });
    link.addEventListener('blur', () => {
      if (active === link) close();
    });
  }
  window.addEventListener('keydown', event => {
    if (event.key === 'Escape') close();
  });
})();
