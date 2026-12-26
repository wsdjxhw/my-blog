const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

const script = readFileSync('source/js/motion-settings.js', 'utf8');

function setup(saved) {
  class Target {
    constructor() { this.listeners = {}; this.attrs = {}; }
    addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
    dispatchEvent(event) { for (const fn of this.listeners[event.type] || []) fn(event); }
    setAttribute(name, value) { this.attrs[name] = value; }
    focus() { this.focused = true; }
  }
  const toggle = new Target();
  const panel = new Target();
  const radios = ['normal', 'reduced', 'off'].map(value => ({ value, focus() {} }));
  panel.hidden = true;
  panel.querySelectorAll = () => radios;
  const settings = new Target();
  settings.querySelector = selector => selector.includes('toggle') ? toggle : panel;
  settings.contains = target => [settings, toggle, panel, ...radios].includes(target);
  const document = new Target();
  document.documentElement = { dataset: {} };
  document.readyState = 'complete';
  document.querySelector = () => settings;
  const window = new Target();
  const storage = new Map(saved === undefined ? [] : [['blog:motion:v1', saved]]);
  const localStorage = {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value)
  };
  class CustomEvent {
    constructor(type, options) { this.type = type; this.detail = options.detail; }
  }
  // 不提供 matchMedia。站内设置不读取系统动效偏好。
  vm.runInNewContext(script, { window, document, localStorage, CustomEvent });
  return { window, document, storage, toggle, panel, radios };
}

test('默认正常，恢复有效设置，忽略无效值', () => {
  assert.equal(setup().window.blogMotion.level, 'normal');
  assert.equal(setup('reduced').window.blogMotion.reduced, true);
  assert.equal(setup('off').window.blogMotion.off, true);
  assert.equal(setup('unknown').window.blogMotion.level, 'normal');
});

test('选择后立即生效并保存，支持跨标签页更新', () => {
  const { window, document, storage, toggle, panel, radios } = setup();
  toggle.dispatchEvent({ type: 'click' });
  assert.equal(panel.hidden, false);
  assert.equal(toggle.attrs['aria-expanded'], 'true');
  let changes = 0;
  document.addEventListener('blog:motion-change', () => changes++);
  panel.dispatchEvent({ type: 'change', target: { name: 'motion-level', value: 'off' } });
  assert.equal(window.blogMotion.off, true);
  assert.equal(document.documentElement.dataset.motion, 'off');
  assert.equal(storage.get('blog:motion:v1'), 'off');
  assert.equal(radios[2].checked, true);
  storage.set('blog:motion:v1', 'normal');
  window.dispatchEvent({ type: 'storage', key: 'blog:motion:v1' });
  assert.equal(window.blogMotion.reduced, false);
  assert.equal(radios[0].checked, true);
  assert.equal(changes, 2);
  let prevented = false;
  // 模拟键盘关闭并把焦点还给齿轮。
  const settings = document.querySelector('.motion-settings');
  settings.dispatchEvent({ type: 'keydown', key: 'Escape', preventDefault() { prevented = true; } });
  assert.equal(panel.hidden, true);
  assert.equal(toggle.focused, true);
  assert.equal(prevented, true);
});
