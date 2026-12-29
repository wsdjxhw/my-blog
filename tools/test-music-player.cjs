const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');

function createPlayer(home = true, saved = {}) {
  const page = home ? 'index' : 'world/music/index';
  const html = readFileSync('public/' + page + '.html', 'utf8');
  const { window } = new JSDOM(html, { url: 'https://blog.test/', runScripts: 'outside-only', pretendToBeVisual: true });
  const { document, localStorage } = window;
  const catalog = document.querySelector('#music-catalog');
  assert.equal(!!document.querySelector('.music-bottle'), home);
  assert.equal(!!document.querySelector('#music-modes'), home);
  catalog.textContent = JSON.stringify({
    playlists: [{ id: 'a' }, { id: 'b' }, { id: 'empty' }],
    tracks: ['a', 'a', 'a', 'a', 'b'].map((playlist, i) => ({
      playlist, audio: i === 2 ? '' : '/' + i + '.mp3'
    }))
  });
  const audio = document.querySelector('.home-audio, .music audio');
  let paused = true;
  Object.defineProperty(audio, 'paused', { get: () => paused });
  audio.play = async () => { paused = false; audio.dispatchEvent(new window.Event('play')); };
  audio.pause = () => { paused = true; };
  audio.load = () => {};
  for (const [key, value] of Object.entries(saved)) localStorage.setItem('blog:music:' + key, value);
  window.eval(readFileSync('source/js/music-player.js', 'utf8'));
  return { player: window.blogMusic, localStorage };
}

test('首页不预载音频。漂流瓶只抽一次，上一首按播放历史回退', () => {
  const { player: p } = createPlayer();
  assert.equal(p.audio.hasAttribute('src'), false);
  p.step(1, true);
  const first = p.index;
  p.step(1, true);
  const second = p.index;
  assert.notEqual(first, second);
  assert.equal(p.random, false);
  p.step(-1);
  assert.equal(p.index, first);
  p.step(1);
  assert.equal(p.index, second);
  p.step(1);
  assert.equal(p.index, ({ 0: 1, 1: 3, 3: 0 })[second]);
});

test('首页切换歌单时保留播放状态，第一次选歌单不会提前加载音频', () => {
  const { player: p, localStorage } = createPlayer();
  const change = id => p.choosePlaylist(id, { fromHome: true });
  change('b');
  assert.equal(p.audio.hasAttribute('src'), false);
  assert.equal(localStorage.getItem('blog:music:playlist'), 'b');
  p.step(1, true);
  assert.equal(p.index, 4);
  change('a');
  assert.equal(p.index, 0);
  assert.equal(p.audio.paused, false);
  p.setMode(true);
  change('b');
  assert.equal(p.random, true);
  assert.equal(p.index, 4);
  assert.equal(p.audio.paused, false);
  p.toggle();
  change('a');
  assert.equal(p.audio.paused, true);
  p.step(-1);
  assert.equal(p.current.playlist, 'a');
});

test('首页歌单滚轮跳过没有音频的歌单，支持滚动和键盘切换', () => {
  const { player: p } = createPlayer();
  const window = p.audio.ownerDocument.defaultView;
  const doc = window.document;
  const wheel = doc.querySelector('.music-wheel');
  const items = ['a', 'b', 'empty'].map(id => {
    const item = wheel.querySelector('[role="option"]').cloneNode();
    item.id = 'test-' + id;
    item.dataset.playlist = id;
    item.setAttribute('aria-disabled', String(id === 'empty'));
    return item;
  });
  wheel.replaceChildren(...items);
  window.blogMotion = { off: true, reduced: true };
  window.HTMLElement.prototype.getAnimations = () => [];
  window.eval(readFileSync('source/js/music-home.js', 'utf8'));
  doc.querySelector('.music-settings > button').click();
  assert.equal(doc.activeElement, wheel);
  wheel.dispatchEvent(new window.WheelEvent('wheel', { deltaY: 100, bubbles: true }));
  assert.equal(p.playlist.id, 'b');
  wheel.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
  assert.equal(p.playlist.id, 'a');
  assert.equal(wheel.getAttribute('aria-activedescendant'), items[0].id);
  items[2].click();
  assert.equal(p.playlist.id, 'a');
  items[1].click();
  assert.equal(p.playlist.id, 'b');
  window.close();
});

test('随机播放只在本歌单内抽取有音频的歌曲。每轮不重复，跨轮不连播同一首', () => {
  const { player: p } = createPlayer(false, { mode: 'random' });
  p.chooseTrack(1);
  let last;
  for (let round = 0; round < 8; round++) {
    const ids = new Set();
    for (let i = 0; i < 3; i++) {
      assert.notEqual(last, p.index);
      last = p.index;
      ids.add(last);
      if (i === 0) p.audio.dispatchEvent(new p.audio.ownerDocument.defaultView.Event('ended'));
      else p.step(1, i === 1);
    }
    assert.deepEqual(ids, new Set([0, 1, 3]));
  }
});

test('切换模式保留进度。换歌单清空历史。单曲可循环，空歌单不跨分类', () => {
  const { player: p, localStorage } = createPlayer(false);
  p.toggle();
  p.audio.currentTime = 17;
  p.setMode(true);
  assert.equal(p.audio.currentTime, 17);
  assert.equal(p.audio.paused, false);
  assert.equal(localStorage.getItem('blog:music:mode'), 'random');
  p.step(1);
  p.choosePlaylist('b');
  assert.equal(p.audio.paused, true);
  assert.equal(localStorage.getItem('blog:music:playlist'), 'b');
  p.step(-1);
  p.step(1, true);
  assert.equal(p.index, 4);
  p.choosePlaylist('empty');
  p.step(1, true);
  assert.equal(p.audio.paused, true);
  assert.equal(p.index, -1);
  assert.equal(p.audio.hasAttribute('src'), false);
  const restored = createPlayer(true, { playlist: 'b' }).player;
  restored.step(1, true);
  assert.equal(restored.index, 4);
});
