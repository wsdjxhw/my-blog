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

hexo.theme.setView('home.ejs',
  readFileSync(join(hexo.source_dir, '_partials/home.ejs'), 'utf8'));

// 把简介放在 Fluid 标题之外，避免打字动画将两行一起擦除。
hexo.extend.filter.register('after_render:html', (html, { page }) => {
  if (page?.path !== 'index.html') return html;
  const tagline = hexo.locals.get('data').home.tagline;
  return html.replace(/<span id="subtitle">[^<]*<\/span>/,
    title => `${title}<span class="home-tagline">${escapeHTML(tagline)}</span>`);
});
