'use strict';

const { stripHTML, unescapeHTML, escapeHTML, url_for } = require('hexo-util');

function summary(post) {
  const html = post.description || post.excerpt || (!post.encrypt && post.content) || '';
  const text = stripHTML(html.replace(/<(pre|figure|script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<\/(p|li|h[1-6])>|<br\s*\/?>/gi, ' '));
  const clean = unescapeHTML(text).replace(/\s+/g, ' ').trim();
  return clean.length > 130 ? clean.slice(0, 130) + '…' : clean;
}

hexo.extend.helper.register('post_summary', summary);

let posts;
hexo.extend.filter.register('before_generate', () => { posts = null; });

hexo.extend.filter.register('after_render:html', (html, { page }) => {
  if (!['archive', 'category', 'categories'].includes(page?.layout)) return html;
  const url = path => url_for.call(hexo, path);
  if (!posts) {
    posts = new Map();
    hexo.locals.get('posts').each(post => posts.set(url(post.path), post));
  }

  // 只处理 Fluid 的文章链接，跳过分类标题和“更多”。
  html = html.replace(/<a href="([^"]+)"(?: title="[^"]*")?\s+(class="list-group-item list-group-item-action[^"]*")>/g,
    (link, href, classes) => {
      const post = posts.get(unescapeHTML(href));
      if (!post) return link;
      const cover = post.index_img || hexo.theme.config.post.default_index_img;
      const meta = {
        date: post.date.format('YYYY-MM-DD'),
        category: post.categories.first()?.name,
        tags: post.tags.map(tag => tag.name).slice(0, 4),
        words: hexo.extend.helper.get('wordcount')(post),
        minutes: hexo.extend.helper.get('min2read')(post, hexo.theme.config.post.meta.min2read)
      };
      return `<a href="${href}" ${classes} data-cover="${escapeHTML(url(cover))}" data-summary="${escapeHTML(summary(post))}" data-preview="${escapeHTML(JSON.stringify(meta))}">`;
    });
  return html
    .replace('</head>', `<link rel="stylesheet" href="${url('css/post-preview.css')}"></head>`)
    .replace('</body>', `<script src="${url('js/post-preview.js')}"></script></body>`);
});
