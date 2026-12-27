'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const { marked } = require('marked');

const helpers = {};
const hexo = {
  source_dir: 'source',
  config: { url: 'https://blog.example/', root: '/' },
  once() {},
  theme: { setView() {} },
  extend: {
    filter: { register() {} },
    helper: { register(name, fn) { helpers[name] = fn; } }
  }
};
vm.runInNewContext(readFileSync('scripts/home.js', 'utf8'), { hexo, require, URL });
const image = helpers.post_card_image;

test('首页优先使用专用封面，跳过通用分类图', () => {
  const post = {
    path: 'posts/demo/', index_img: 'images/post.webp', cover: 'https://cdn.example/cover.jpg',
    content: '<img src="/images/article.png">'
  };
  assert.equal(image(post), '/images/post.webp');
  post.index_img = '/images/covers/frontend.svg?v=2';
  assert.equal(image(post), post.cover);
  delete post.cover;
  assert.equal(image(post), '/images/article.png');
});

test('Markdown 正文按文章地址解析首图，略过代码示例、链接和注释', () => {
  const content = marked.parse([
    '[说明](readme.png)', '`![代码](code.png)`', '<!-- <img src="comment.png"> -->',
    '<pre><img src="example.jpg"></pre>', '![第一张](./assets/chart.png "图表")',
    '![第二张](/other.jpg)'
  ].join('\n\n'));
  assert.equal(image({ path: 'posts/demo/', content }), '/posts/demo/assets/chart.png');
});

test('兼容 Fluid 和 data-src 懒加载，保留远程图片参数', () => {
  assert.equal(image({ content: '<img src="/fig.svg" srcset="/img/loading.gif" lazyload>' }), '/fig.svg');
  assert.equal(image({ content: '<img src="/img/loading.gif" data-src="//cdn.example/pic?a=1&amp;b=2">' }),
    'https://cdn.example/pic?a=1&b=2');
});

test('无图、无效链接和加密正文不提供配图', () => {
  const content = ['data:image/png;base64,AA', 'javascript:alert(1)', 'file:///file.png', '/img/loading.gif',
    'https://example.com/file.pdf', '#title'].map(src => '<img src="' + src + '">').join('');
  assert.equal(image({ index_img: '/images/covers/default.svg', content }), '');
  assert.equal(image({ encrypt: true, content: '<img src="/private.jpg">' }), '');
  assert.equal(image({}), '');
});
