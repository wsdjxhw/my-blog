'use strict';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

hexo.extend.tag.register('message_board', () => `
<section class="community-board" aria-label="访客留言">
  <script src="https://utteranc.es/client.js"
    repo="wsdjxhw/my-blog" issue-term="pathname" label="留言板"
    theme="preferred-color-scheme" crossorigin="anonymous" async></script>
  <noscript>请启用 JavaScript 后查看和发表留言。</noscript>
</section>`);

hexo.extend.helper.register('component_recommendations', () => {
  const items = hexo.locals.get('data').recommendations || [];
  const projects = items.filter(item => {
    try { return new URL(item.url).protocol === 'https:'; } catch { return false; }
  });
  const categories = [...new Set(projects.map(item => item.category || '开源项目'))];
  const filters = ['全部', ...categories].map((category, index) =>
    `<button type="button" data-category="${escapeHtml(category)}" aria-pressed="${index === 0}">${escapeHtml(category)}</button>`
  ).join('');
  const cards = projects.map(item => {
    const tone = ['violet', 'teal', 'rose', 'blue'].includes(item.tone) ? item.tone : 'violet';
    const tags = Array.isArray(item.tags) ? item.tags.slice(0, 4) : [];
    return `
    <a class="recommendation-card recommendation-card--${tone}" data-category="${escapeHtml(item.category || '开源项目')}" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">
      <div class="recommendation-card__meta">
        <span class="recommendation-card__mark" aria-hidden="true">${escapeHtml(item.mark || item.name.slice(0, 1))}</span>
        <span>${escapeHtml(item.category || '开源项目')}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M7 17 17 7M8 7h9v9"/></svg>
      </div>
      <h2>${escapeHtml(item.name)}</h2>
      <p>${escapeHtml(item.description)}</p>
      ${tags.length ? `<div class="recommendation-card__tags">${tags.map(tag => `<span>${escapeHtml(tag)}</span>`).join('')}</div>` : ''}
      <span class="recommendation-card__link">查看项目 <span aria-hidden="true">↗</span></span>
    </a>`;
  }).join('');
  return `<div class="recommendation-browser">
    <div class="recommendation-filters" role="group" aria-label="项目分类" hidden>${filters}</div>
    <section class="recommendation-grid" aria-label="推荐项目">${cards}</section>
  </div>`;
});

hexo.theme.setView('recommendations.ejs', `
<%
  page.subtitle = page.subtitle || page.title
  page.banner_img = page.banner_img || theme.page.banner_img
  page.banner_img_height = page.banner_img_height || theme.page.banner_img_height
  page.banner_mask_alpha = theme.page.banner_mask_alpha
%>
<link rel="stylesheet" href="<%= url_for('/css/recommendations.css') %>">
<script defer src="<%= url_for('/js/recommendations.js') %>"></script>
<article class="page-content"><%- component_recommendations() %></article>
`);
