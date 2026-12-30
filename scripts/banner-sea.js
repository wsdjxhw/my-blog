'use strict';

const { hash } = require('node:crypto');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

hexo.extend.filter.register('theme_inject', injects => {
  injects.header.file('banner-sea', 'source/_partials/banner-sea.ejs');
});

// 轮播脚本生成按钮结构，脚本和样式都按内容更新缓存地址。
const assets = ['css/theme-pink-ink.css', 'js/banner-slides.js'];
const versions = new Map();
hexo.extend.filter.register('before_generate', () => {
  for (const path of assets) {
    const content = readFileSync(join(hexo.source_dir, path), 'utf8').replace(/\r\n/g, '\n');
    versions.set(path, hash('sha256', content).slice(0, 12));
  }
});

// Hexo 的 css() 会给带查询参数的地址再补一次 .css，因此在渲染后加版本号。
hexo.extend.filter.register('after_render:html', html => {
  for (const [path, version] of versions) {
    html = html.replace(`/${path}"`, `/${path}?v=${version}"`);
  }
  return html;
});
