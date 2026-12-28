(() => {
  const board = document.querySelector('.community-board[data-repository]');
  if (!board) return;
  const status = board.querySelector('.community-board__status');
  const list = board.querySelector('.community-board__list');
  const more = board.querySelector('.community-board__more');
  const endpoint = `https://api.github.com/repos/${board.dataset.repository}/issues/${board.dataset.issue}/comments`;
  const cacheKey = `message-board:${board.dataset.repository}:${board.dataset.issue}`;
  let page = 1;
  let loading = false;
  let retryReset = false;
  let wasHidden = false;
  let rateLimitUntil = 0;
  let showingSnapshot = false;

  function renderComment(comment) {
    const card = document.createElement('article');
    card.className = 'community-board__entry';
    const header = document.createElement('header');
    const name = document.createElement('strong');
    name.textContent = comment.user?.login || 'GitHub 用户';
    const time = document.createElement('time');
    time.dateTime = comment.created_at;
    time.textContent = new Date(comment.created_at).toLocaleDateString('zh-CN');
    const body = document.createElement('p');
    body.textContent = comment.body || '';
    header.append(name, time);
    card.append(header, body);
    list.append(card);
  }

  async function loadComments(reset = false) {
    if (loading) return;
    loading = true;
    retryReset = reset;
    const requestedPage = reset ? 1 : page;
    more.disabled = true;
    status.hidden = false;
    status.textContent = '正在加载留言…';
    try {
      if (Date.now() < rateLimitUntil) throw new Error('rate-limit');
      const response = await fetch(`${endpoint}?per_page=30&page=${requestedPage}`, {
        headers: { Accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(10000)
      });
      if (response.status === 403 || response.status === 429) {
        rateLimitUntil = Number(response.headers.get('X-RateLimit-Reset')) * 1000 || Date.now() + 60000;
        throw new Error('rate-limit');
      }
      if (!response.ok) throw new Error('留言加载失败');
      const comments = await response.json();
      if (!Array.isArray(comments)) throw new Error('留言格式错误');
      if (requestedPage === 1) {
        try { localStorage.setItem(cacheKey, JSON.stringify(comments)); } catch { /* 存储可能不可用。 */ }
      }
      if (reset || showingSnapshot) list.replaceChildren();
      showingSnapshot = false;
      comments.forEach(renderComment);
      page = requestedPage + 1;
      retryReset = false;
      status.textContent = list.children.length ? '' : '还没有留言。';
      status.hidden = list.children.length > 0;
      more.hidden = !response.headers.get('Link')?.includes('rel="next"');
      more.textContent = '加载更多';
    } catch (error) {
      if (!list.children.length && requestedPage === 1) await loadSnapshot();
      status.textContent = showingSnapshot
        ? (error.message === 'rate-limit' ? 'GitHub 接口限流，当前显示缓存留言。' : '当前显示缓存留言。')
        : (error.message === 'rate-limit' ? 'GitHub 接口限流，请稍后重试。' : '留言加载失败，请稍后重试。');
      more.hidden = false;
      more.textContent = '重试';
      retryReset = true;
    } finally {
      loading = false;
      more.disabled = false;
    }
  }

  async function loadSnapshot() {
    try {
      let cached;
      try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch { /* 使用站点快照。 */ }
      if (Array.isArray(cached) && cached.length) {
        cached.forEach(renderComment);
        showingSnapshot = true;
        return;
      }
      const root = new URL('../', document.currentScript?.src || document.querySelector('script[src$="/js/message-board.js"]').src);
      const response = await fetch(new URL('message/comments.json', root));
      if (!response.ok) return;
      const snapshot = await response.json();
      if (snapshot.repository !== board.dataset.repository || String(snapshot.issue) !== board.dataset.issue ||
          !Array.isArray(snapshot.comments) || !snapshot.comments.length) return;
      snapshot.comments.forEach(renderComment);
      showingSnapshot = true;
    } catch { /* 缓存不可用时保留原错误提示。 */ }
  }

  more.addEventListener('click', () => loadComments(retryReset));
  window.addEventListener('pageshow', event => {
    if (event.persisted) loadComments(true);
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) wasHidden = true;
    else if (wasHidden) {
      wasHidden = false;
      loadComments(true);
    }
  });
  loadComments();
})();
