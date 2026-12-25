'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('游戏影集混合显示图片、本地视频和 B 站视频', () => {
  const base = path.join('fixture', 'media', 'games');
  const game = path.join(base, '游戏');
  const dirs = new Map([
    [base, [['游戏', true], ['自定义', true]]],
    [path.join(base, '自定义'), [['banner.webp', false]]],
    [path.join(base, '自定义', 'images'), [['图片.jpg', false]]],
    [game, []],
    [path.join(game, 'images'), [['截图.png', false]]],
    [path.join(game, 'videos'), [['本地.mp4', false], ['远程.bilibili', false], ['错误.bilibili', false]]],
    [path.join(game, 'covers'), [['远程.jpg', false]]]
  ]);
  const values = new Map([
    [path.join(game, 'videos', '远程.bilibili'), 'https://www.bilibili.com/video/BV1B7411m7LV/?p=2'],
    [path.join(game, 'videos', '错误.bilibili'), 'https://example.com/video/BV1B7411m7LV/']
  ]);
  const fakeFs = {
    existsSync: dir => dirs.has(dir),
    readdirSync: dir => dirs.get(dir).map(([name, isDir]) => ({
      name, isDirectory: () => isDir, isFile: () => !isDir
    })),
    statSync: file => ({ size: Buffer.byteLength(values.get(file)) }),
    readFileSync: file => values.get(file)
  };
  let render;
  const warnings = [];
  const hexo = {
    source_dir: 'fixture', config: { root: '/' },
    log: { warn: (...args) => warnings.push(args) },
    locals: { get: () => ({}) },
    extend: {
      helper: { register() {} },
      filter: { register: (name, fn) => { if (name === 'template_locals') render = fn; } }
    }
  };
  vm.runInNewContext(fs.readFileSync('scripts/game-gallery.js', 'utf8'), {
    hexo, URL, require: name => name === 'node:fs' ? fakeFs : require(name)
  });
  const locals = render({ page: { game_gallery: true } });
  const html = locals.page.content;
  const decoded = decodeURIComponent(html);
  assert.ok(decoded.includes('data-banner="/media/games/游戏/images/截图.png"'));
  assert.ok(decoded.includes('data-banner="/media/games/自定义/banner.webp"'));
  assert.match(html, /data-kind="images"/);
  assert.match(html, /<video controls preload="none"/);
  assert.match(html, /data-bvid="BV1B7411m7LV" data-page="2"/);
  assert.match(html, /gallery-bili/);
  assert.doesNotMatch(html, /data-bvid="[^"]*错误/);
  assert.equal(warnings.length, 1);
});

test('游戏弹窗复用 B 站播放器并清理播放内容', () => {
  const events = [];
  const listeners = {};
  const view = { replaceChildren(...children) { this.children = children; } };
  const controls = {};
  const dialog = {
    querySelector: selector => selector === '.gallery-view' ? view : controls,
    showModal() { this.open = true; },
    addEventListener: (type, fn) => { listeners['dialog:' + type] = fn; }
  };
  const remote = { dataset: { bvid: 'BV1B7411m7LV', page: '2' } };
  const card = { dataset: { kind: 'videos' }, querySelector: () => remote };
  const gallery = {
    querySelector: () => dialog,
    querySelectorAll: selector => selector === '.gallery-card' ? [card] : [],
    addEventListener: (type, fn) => { listeners['gallery:' + type] = fn; }
  };
  const document = {
    querySelector: () => gallery,
    addEventListener() {},
    createElement: tag => ({
      tag, addEventListener(type, fn) { this[type] = fn; }, focus() {},
      replaceChildren(...children) { this.children = children; }
    })
  };
  const window = { location: { pathname: '/world/games/' }, dispatchEvent: event => events.push(event) };
  class CustomEvent { constructor(type, options) { this.type = type; this.detail = options.detail; } }
  const context = { document, window, URL, CustomEvent };
  vm.runInNewContext(fs.readFileSync('source/js/bilibili-embed.js', 'utf8'), context);
  vm.runInNewContext(fs.readFileSync('source/js/game-gallery.js', 'utf8'), context);
  const expand = { closest: () => card };
  const target = { closest: selector => selector === '[data-expand]' ? expand : null };
  listeners['gallery:click']({ target });
  const player = view.children[0];
  const frame = player.children[0];
  assert.ok(dialog.open);
  assert.equal(frame.tag, 'iframe');
  assert.equal(new URL(frame.src).searchParams.get('p'), '2');
  assert.equal(events[0].detail.source, 'gallery');
  assert.equal(events[0].detail.action, 'activate');
  frame.load();
  assert.equal(events[1].detail.action, 'iframe_load');
  listeners['dialog:close']();
  assert.equal(view.children.length, 0);
});
