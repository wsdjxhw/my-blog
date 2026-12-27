'use strict';

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function messageSettings() {
  const { repository, issue_number: number } = hexo.config.message_board || {};
  if (!/^[\w.-]+\/[\w.-]+$/.test(repository || '') || !Number.isSafeInteger(number) || number < 1) {
    throw new Error('请配置留言仓库和 Issue 编号');
  }
  return { repository, number, root: hexo.config.root.replace(/\/$/, '') };
}

hexo.extend.helper.register('message_board', () => {
  const { repository, number, root } = messageSettings();
  return `<section class="community-board" aria-label="访客留言"
    data-repository="${escapeHtml(repository)}" data-issue="${number}">
    <link rel="stylesheet" href="${escapeHtml(root + '/css/message-board.css')}">
    <div class="community-board__actions"><a href="${escapeHtml(root + '/message/write/')}">发表留言 ↗</a></div>
    <p class="community-board__status" role="status">正在加载留言…</p>
    <div class="community-board__list"></div>
    <button class="community-board__more" type="button" hidden>加载更多</button>
    <noscript>请启用 JavaScript 后查看留言。</noscript>
    <script defer src="${escapeHtml(root + '/js/message-board.js')}"></script>
  </section>`;
});

hexo.theme.setView('message-board.ejs', `
<%
  page.subtitle = page.subtitle || page.title
  page.banner_img = page.banner_img || theme.page.banner_img
  page.banner_img_height = page.banner_img_height || theme.page.banner_img_height
  page.banner_mask_alpha = theme.page.banner_mask_alpha
%>
<article class="page-content"><%- message_board() %></article>
`);

hexo.extend.tag.register('message_utterances_embed', () => {
  const { repository, number } = messageSettings();
  return `<section class="community-board" aria-label="发表留言">
    <script src="https://utteranc.es/client.js" repo="${escapeHtml(repository)}"
      issue-number="${number}" theme="preferred-color-scheme" crossorigin="anonymous" async></script>
    <noscript>请启用 JavaScript 后发表留言。</noscript>
  </section>`;
});

// 已登记的项目直接使用快照。新增条目只查一次，断网时照常生成漫画卡面。
const artwork = {};
hexo.extend.filter.register('before_generate', async () => {
  const data = hexo.locals.get('data');
  Object.assign(artwork, data.recommendation_images);
  const missing = (data.recommendations || []).filter(item => !Object.hasOwn(artwork, item.url));
  if (!missing.length) return;
  const { discoverImages } = require('../tools/sync-recommendation-images.mjs');
  const updates = await discoverImages(missing, { signal: AbortSignal.timeout(5000) });
  Object.assign(artwork, updates);
});

hexo.extend.helper.register('recommendation_items', () => {
  const items = hexo.locals.get('data').recommendations || [];
  return items.filter(item => URL.canParse(item.url) && new URL(item.url).protocol === 'https:')
    .map(item => ({
      ...item,
      category: item.category || '开源项目',
      tone: ['violet', 'teal', 'rose', 'blue'].includes(item.tone) ? item.tone : 'violet',
      image: /^https:\/\//i.test(artwork[item.url]) ? artwork[item.url] : ''
    }));
});

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
hexo.theme.setView('recommendations.ejs',
  readFileSync(join(hexo.source_dir, '_partials/recommendations.ejs'), 'utf8'));
