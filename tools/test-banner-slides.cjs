const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const script = readFileSync('source/js/banner-slides.js', 'utf8');
const flush = () => new Promise(resolve => setImmediate(resolve));

function createCarousel(failed = '', storage = new Map(), random = () => 0.999, home = true, off = false) {
  class Element {
    constructor() {
      this.children = [];
      this.events = {};
      this.style = { setProperty() {}, backgroundImage: 'url(theme-hero.webp)' };
      this.classList = { toggle() {} };
    }
    append(child) { this.children.push(child); child.parent = this; }
    prepend(child) { this.children.unshift(child); child.parent = this; }
    after(child) {
      this.parent.children.splice(this.parent.children.indexOf(this) + 1, 0, child);
      child.parent = this.parent;
    }
    remove() { this.parent.children.splice(this.parent.children.indexOf(this), 1); }
    contains(element) { return element === this; }
    setAttribute() {}
    addEventListener(name, fn) { this.events[name] = fn; }
    async decode() { if (failed && this.src.includes(failed)) throw Error('Missing image'); }
  }
  const banner = new Element();
  const document = {
    currentScript: { src: 'https://example.test/js/banner-slides.js' },
    querySelector: selector => selector === '.game-gallery' || (selector === '.home-digest' && !home) ? null : banner,
    createElement: () => new Element(),
    addEventListener() {},
    hidden: false
  };
  const timers = new Map();
  let id = 0;
  const events = {};
  const context = {
    Math: Object.assign(Object.create(Math), { random }),
    localStorage: { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    document, URL, Image: Element, matchMedia: () => ({ matches: true }),
    performance: { now: () => 0 },
    sessionStorage: { getItem: () => null, setItem() {} },
    window: { blogMotion: { reduced: true, off }, addEventListener(name, fn) { events[name] = fn; } },
    IntersectionObserver: class { constructor(fn) { this.fn = fn; } observe() { this.fn([{ isIntersecting: true }]); } },
    setTimeout: fn => { timers.set(++id, fn); return id; },
    clearTimeout: timer => timers.delete(timer)
  };
  vm.runInNewContext(script, context);
  return {
    banner, timers, events,
    buttons: banner.children.find(child => child.className === 'banner-controls').children,
    image: () => {
      const slide = banner.children.find(child => child.className?.includes('banner-slide'));
      return (slide?.children[0] || slide)?.src?.split('/').at(-1);
    },
    tick: async () => {
      const [timer, fn] = timers.entries().next().value;
      timers.delete(timer);
      fn();
      await flush();
    },
    swipe: async (from, to) => {
      banner.events.touchstart({ target: banner, touches: [{ clientX: from, clientY: 20 }] });
      banner.events.touchend({ changedTouches: [{ clientX: to, clientY: 20 }] });
      await flush();
    }
  };
}

test('随机轮播一轮不重复，播完回到首图', async () => {
  const carousel = createCarousel('', new Map(), () => 0);
  await flush();
  const seen = [carousel.image()];
  for (let i = 0; i < 24; i++) {
    await carousel.tick();
    seen.push(carousel.image());
  }
  assert.equal(seen.pop(), seen[0]);
  assert.equal(seen[0], 'mai.jpg');
  assert.deepEqual(seen.sort(), [
    'theme-hero.webp', 'mai.jpg', 'cats-ink.jpg', 'rooftop.webp', 'kosaki.jpg',
    'neon.webp', 'lunch.jpg', 'meadow.webp', 'duo.jpg', 'violet.webp',
    'cats-dinner.jpg', 'hydrangeas.webp', 'sakura.webp', 'seagulls.webp', 'rain.webp',
    'lantern.webp', 'peninsula.webp', 'frost.webp', 'idv-fireworks.webp', 'naruto-beasts.webp',
    'naruto-itachi.webp', 'endfield-squad.webp', 'endfield-grass.webp', 'theme-banner.webp'
  ].sort());
});

test('即使随机顺序相同，再次进入和浏览器返回也避开上一张', async () => {
  const storage = new Map();
  const first = createCarousel('', storage);
  await flush();
  const second = createCarousel('', storage);
  await flush();
  assert.notEqual(first.image(), second.image());
  first.events.pagehide();
  first.events.pageshow({ persisted: true });
  await flush();
  assert.notEqual(first.image(), second.image());
  assert.equal(first.timers.size, 1);
});

test('暂停后仍可滑动，缺图时继续轮播', async () => {
  const carousel = createCarousel('mai.jpg');
  await flush();
  carousel.buttons[1].events.click();
  assert.equal(carousel.timers.size, 0);
  await carousel.swipe(200, 100);
  assert.equal(carousel.image(), 'cats-ink.jpg');
  await carousel.swipe(100, 200);
  assert.equal(carousel.image(), 'theme-hero.webp');
  assert.equal(carousel.timers.size, 0);
});

test('首页左右按钮可循环切图，暂停时手动换图不会恢复播放', async () => {
  const carousel = createCarousel();
  await flush();
  const [prev, toggle, next] = carousel.buttons;
  assert.deepEqual(carousel.buttons.map(b => b.className), ['banner-prev', 'banner-toggle', 'banner-next']);
  prev.events.click();
  await flush();
  assert.equal(carousel.image(), 'theme-banner.webp');
  assert.equal(carousel.timers.size, 1);
  toggle.events.click();
  next.events.click();
  await flush();
  assert.equal(carousel.image(), 'theme-hero.webp');
  assert.equal(carousel.timers.size, 0);
});

test('关闭动效时首页仍可独立播放和暂停，内页保留原按钮', async () => {
  const home = createCarousel('', undefined, undefined, true, true);
  const inner = createCarousel('', undefined, undefined, false, true);
  await flush();
  assert.ok(!home.buttons[1].hidden);
  assert.equal(inner.buttons.length, 1);
  assert.ok(!inner.buttons[0].hidden);
  assert.equal(home.timers.size, 0);
  home.buttons[1].events.click();
  assert.equal(home.timers.size, 1);
  await home.tick();
  assert.equal(home.image(), 'mai.jpg');
  home.buttons[1].events.click();
  assert.equal(home.timers.size, 0);
  home.buttons[2].events.click();
  await flush();
  assert.equal(home.image(), 'cats-ink.jpg');
  assert.equal(home.timers.size, 0);
});
