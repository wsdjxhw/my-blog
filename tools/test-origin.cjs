const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { JSDOM } = require('jsdom');

function openEditor(t, storage = {}, quota = 5000000) {
  const { window } = new JSDOM(readFileSync('public/origin/index.html', 'utf8'), {
    url: 'https://example.org/origin/', runScripts: 'outside-only', storageQuota: quota
  });
  t.after(() => window.close());
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.requestAnimationFrame = fn => fn();
  window.cancelAnimationFrame = () => {};
  Object.assign(window.localStorage, storage);
  const scripts = window.document.querySelectorAll('script[src^="/js/origin"]');
  for (const script of scripts) window.eval(readFileSync('public' + script.getAttribute('src'), 'utf8'));
  const get = id => window.document.getElementById('origin-' + id);
  function edit(id, value) {
    get(id).value = value;
    get(id).dispatchEvent(new window.Event('input'));
  }
  return { get, edit, storage: window.localStorage, window };
}

test('输入后立即保存，恢复上次选择的文档，切换和删除不影响其他草稿', t => {
  const { get, edit, storage, window } = openEditor(t);
  edit('title', '第一篇');
  edit('text', '# 原文');
  const first = get('drafts').value;
  get('new').click();
  edit('text', '第二篇');
  get('drafts').value = first;
  get('drafts').dispatchEvent(new window.Event('change'));
  const reopened = openEditor(t, storage);
  assert.equal(reopened.get('title').value, '第一篇');
  assert.equal(reopened.get('text').value, '# 原文');
  reopened.window.confirm = () => true;
  reopened.get('delete').click();
  assert.equal(reopened.get('text').value, '第二篇');
  assert.equal(reopened.get('drafts').length, 1);
});

test('预览保留 Markdown 排版，过滤脚本、事件属性和危险链接', t => {
  const { get, edit } = openEditor(t);
  edit('text', '# 标题\n\n**重点** [链接](javascript:alert)\n\n<img src="x" onerror="bad()">\n\n<script>bad()</script>');
  assert.equal(get('render').querySelector('h1').textContent, '标题');
  assert.equal(get('render').querySelector('strong').textContent, '重点');
  assert.equal(get('render').querySelector('script,[onerror],a[href]'), null);
});

test('其他标签页的修改保留，当前修改另存为副本', t => {
  const { get, edit, storage } = openEditor(t);
  edit('text', '原文');
  const key = get('drafts').value;
  storage.setItem(key, JSON.stringify({ title: '', text: '另一个标签页', time: Date.now() }));
  edit('text', '当前标签页');
  assert.equal(JSON.parse(storage.getItem(key)).text, '另一个标签页');
  assert.equal(JSON.parse(storage.getItem(get('drafts').value)).text, '当前标签页');
  assert.equal(get('drafts').length, 2);
});

test('空间不足时提示备份，取消放弃操作保留正文', t => {
  const { get, edit, window } = openEditor(t, {}, 256);
  const text = '重要内容'.repeat(100);
  edit('text', text);
  assert.match(get('status').textContent, /无法保存/);
  window.confirm = () => false;
  get('new').click();
  assert.equal(get('text').value, text);
});
