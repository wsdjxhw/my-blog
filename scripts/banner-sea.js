'use strict';

const { hash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

hexo.extend.filter.register('theme_inject', injects => {
  injects.header.file('banner-sea', 'source/_partials/banner-sea.ejs');
});

// 横幅结构和样式必须配套。只在样式内容变化时更新缓存地址。
const stylesheet = 'css/theme-pink-ink.css';
let version;
hexo.extend.filter.register('before_generate', () => {
  const css = readFileSync(join(hexo.source_dir, stylesheet), 'utf8').replace(/\r\n/g, '\n');
  version = hash('sha256', css).slice(0, 12);
});

// Hexo 的 css() 会给带查询参数的地址再补一次 .css，因此在渲染后加版本号。
hexo.extend.filter.register('after_render:html', html =>
  html.replace(`/${stylesheet}"`, `/${stylesheet}?v=${version}"`)
);
