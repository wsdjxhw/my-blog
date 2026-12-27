'use strict';

// Fluid 固定使用 index 布局。只切换第一页，保留它生成的文章顺序和分页。
hexo.once('ready', () => {
  const generateIndex = hexo.extend.generator.get('index');
  hexo.extend.generator.register('index', async function (locals) {
    const pages = await generateIndex.call(this, locals);
    if (pages.length) pages[0].layout = 'home';
    return pages;
  });
});

const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { escapeHTML } = require('hexo-util');
const { parseDocument, DomUtils } = require('htmlparser2');

function imagePath(value, base) {
  if (typeof value !== 'string') return '';
  const src = value.trim();
  if (!src || /^[?#]/.test(src) || /[\\\x00-\x1f]/.test(src)) return '';
  let url;
  try { url = new URL(src, base); } catch { return ''; }
  if (!/^https?:$/.test(url.protocol) || url.username || url.password) return '';
  const root = hexo.config.root || '/';
  const path = url.pathname.startsWith(root) ? '/' + url.pathname.slice(root.length) : url.pathname;
  // 分类图标和 Fluid 加载图不属于文章插图。
  if (/^\/images\/covers\/[^/]+\.svg$|^\/img\/loading\.gif$/i.test(path)) return '';
  const remote = /^(?:https?:)?\/\//i.test(src);
  if (!/\.(?:avif|webp|jpe?g|png|gif|svg|bmp)$/i.test(path) &&
      !(remote && /\/[^/.]+$/.test(path))) return '';
  return remote ? url.href : path + url.search + url.hash;
}

function isExample(img) {
  for (let parent = img.parent; parent; parent = parent.parent) {
    if (['pre', 'code', 'template'].includes(parent.name)) return true;
  }
  return false;
}

hexo.extend.helper.register('post_card_image', post => {
  const site = new URL(hexo.config.url);
  const article = new URL(post.path || '/', site);
  for (const cover of [post.index_img, post.cover, post.image, post.photos?.[0]]) {
    const src = imagePath(cover, /^\.{1,2}\//.test(cover) ? article : site);
    if (src) return src;
  }
  if (post.encrypt || !post.content) return '';
  // Markdown 已由 Hexo 渲染，按文章地址还原正文里的相对路径。
  const doc = parseDocument(post.content);
  for (const img of DomUtils.getElementsByTagName('img', doc.children)) {
    if (isExample(img)) continue;
    const attrs = img.attribs;
    const src = imagePath(attrs['data-src'] || attrs['data-original'] || attrs.src, article);
    if (src) return src;
  }
  return '';
});

hexo.theme.setView('home.ejs',
  readFileSync(join(hexo.source_dir, '_partials/home.ejs'), 'utf8'));

// 把简介放在 Fluid 标题之外，避免打字动画将两行一起擦除。
hexo.extend.filter.register('after_render:html', (html, { page }) => {
  if (page?.path !== 'index.html') return html;
  const tagline = hexo.locals.get('data').home.tagline;
  return html.replace(/<span id="subtitle">[^<]*<\/span>/,
    title => `${title}<span class="home-tagline">${escapeHTML(tagline)}</span>`);
});
