'use strict';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function mediaUrl(value) {
  if (typeof value !== 'string' || value.includes('\\')) return '';
  if (value.startsWith('/') && !value.startsWith('//')) {
    return `${hexo.config.root.replace(/\/$/, '')}${value}`;
  }
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? value : '';
  } catch {
    return '';
  }
}

hexo.extend.tag.register('game_videos', () => {
  const entries = hexo.locals.get('data')?.['game-videos'];
  const cards = (Array.isArray(entries) ? entries : []).flatMap(entry => {
    if (!entry || !entry.title) return [];
    const video = mediaUrl(entry.video);
    const link = mediaUrl(entry.url);
    const cover = mediaUrl(entry.cover);
    if (!video && !link) return [];
    const title = escapeHtml(entry.title);
    const poster = cover ? ` poster="${escapeHtml(cover)}"` : '';
    const image = cover ? `<img src="${escapeHtml(cover)}" alt="" loading="lazy">` : '';
    const media = video
      ? `<video controls preload="none" playsinline src="${escapeHtml(video)}"${poster}></video>`
      : `<a class="game-video-link" href="${escapeHtml(link)}">${image}<span>观看视频</span></a>`;
    return [`<section class="game-video-card">${media}<h2>${title}</h2></section>`];
  });
  return cards.length
    ? `<div class="game-video-grid">${cards.join('')}</div>`
    : '<p>暂无游戏视频。</p>';
});
