(() => {
  'use strict';

  const root = document.querySelector('.origin');
  if (!root) return;
  const get = id => document.getElementById('origin-' + id);
  const title = get('title');
  const editor = get('text');
  const preview = get('render');
  const pane = preview.parentElement;
  const drafts = get('drafts');
  const status = get('status');
  const prefix = 'blog:origin:v1:draft:';
  const activeKey = 'blog:origin:v1:active';
  const narrow = matchMedia('(max-width: 760px)');
  let currentKey;
  let saved;
  let dirty = false;
  let frame;

  function message(text, error = false) {
    status.classList.toggle('is-error', error);
    if (status.textContent !== text) status.textContent = text;
  }

  function name(doc) {
    return doc.title.trim() || doc.text.match(/^#\s+(.+)$/m)?.[1].trim().slice(0, 80) || '未命名文档';
  }

  function listDrafts() {
    const items = [];
    for (const key of Object.keys(localStorage)) {
      if (!key.startsWith(prefix)) continue;
      try {
        const doc = JSON.parse(localStorage.getItem(key));
        if (typeof doc?.title === 'string' && typeof doc.text === 'string') {
          items.push({ ...doc, key });
        }
      } catch { /* 单篇损坏时仍可打开其他草稿。 */ }
    }
    return items.sort((a, b) => b.time - a.time);
  }

  function label(doc) {
    return name(doc) + ' · ' + new Date(doc.time).toLocaleString();
  }

  function refreshList(items = listDrafts()) {
    const options = items.map(doc => new Option(label(doc), doc.key));
    if (!items.some(doc => doc.key === currentKey)) {
      options.unshift(new Option(name({ title: title.value, text: editor.value }), currentKey));
    }
    drafts.replaceChildren(...options);
    drafts.value = currentKey;
  }

  function remember() {
    try { localStorage.setItem(activeKey, currentKey); } catch { /* 下次默认选择最近编辑的草稿。 */ }
  }

  function save() {
    dirty = true;
    try {
      // 另一标签页改写或删除过这篇时，为当前内容另存一份。
      const conflict = localStorage.getItem(currentKey) !== saved;
      if (conflict) {
        currentKey = newKey();
        saved = null;
        title.value = name({ title: title.value, text: editor.value }) + '（副本）';
      }
      const doc = { title: title.value, text: editor.value, time: Date.now() };
      const data = JSON.stringify(doc);
      localStorage.setItem(currentKey, data);
      saved = data;
      dirty = false;
      remember();
      message(conflict ? '其他标签页已更改，已保存为副本' : '已自动保存到当前浏览器');
      const option = drafts.selectedOptions[0];
      if (option?.value === currentKey) option.text = label(doc);
      else refreshList();
    } catch {
      message('无法保存到浏览器，请下载 .md 备份', true);
    }
  }

  function newKey() {
    return prefix + crypto.getRandomValues(new Uint32Array(4)).join('-');
  }

  function load(key, items) {
    currentKey = key || newKey();
    saved = null;
    dirty = false;
    title.value = editor.value = '';
    try {
      saved = localStorage.getItem(currentKey);
      const doc = JSON.parse(saved);
      if (doc) {
        title.value = doc.title;
        editor.value = doc.text;
        remember();
      }
      refreshList(items);
      message(doc ? '已保存到当前浏览器' : '草稿仅保存在当前浏览器');
    } catch {
      message('无法读取本地草稿，请下载 .md 备份', true);
    }
    editor.scrollTop = pane.scrollTop = 0;
    if (root.dataset.view === 'preview') setView(narrow.matches ? 'edit' : 'split');
    else render();
  }

  function restore() {
    try {
      const items = listDrafts();
      const active = localStorage.getItem(activeKey);
      load(items.find(doc => doc.key === active)?.key || items[0]?.key, items);
    } catch {
      load();
    }
  }

  function canLeave() {
    return !dirty || confirm('当前修改尚未保存，确定要放弃吗？');
  }

  get('new').onclick = () => {
    if (!canLeave()) return;
    load();
    title.focus();
  };

  drafts.onchange = () => {
    if (canLeave()) load(drafts.value);
    else drafts.value = currentKey;
  };

  get('delete').onclick = () => {
    if (!confirm('确定删除《' + name({ title: title.value, text: editor.value }) + '》吗？删除后无法恢复。')) return;
    try {
      if (localStorage.getItem(currentKey) === saved) localStorage.removeItem(currentKey);
      restore();
    } catch {
      message('无法删除本地草稿', true);
    }
  };

  window.addEventListener('storage', event => {
    if (event.key && !event.key.startsWith(prefix)) return;
    refreshList();
    if (!dirty && (!event.key || event.key === currentKey)) {
      message('其他标签页已更改此草稿，继续编辑将保存为副本', true);
    }
  });
  window.addEventListener('beforeunload', event => {
    if (dirty) {
      event.preventDefault();
      event.returnValue = true;
    }
  });

  const fileInput = get('file');
  get('import').onclick = () => fileInput.click();
  fileInput.onchange = async () => {
    const file = fileInput.files[0];
    fileInput.value = '';
    if (!file) return;
    let text;
    try { text = await file.text(); }
    catch { message('文件读取失败，请重新选择', true); return; }
    if (!canLeave()) return;
    load();
    title.value = file.name.replace(/\.(md|markdown|txt)$/i, '');
    editor.value = text;
    save();
    render();
  };

  function download() {
    const link = document.createElement('a');
    const doc = { title: title.value, text: editor.value };
    link.download = name(doc).replace(/\.(md|markdown)$/i, '').replace(/[\\/:*?"<>|]/g, '_') + '.md';
    link.href = URL.createObjectURL(new Blob([doc.text], { type: 'text/markdown;charset=utf-8' }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  get('export').onclick = download;

  function syncScroll() {
    if (root.dataset.view !== 'split') return;
    const range = editor.scrollHeight - editor.clientHeight;
    if (range > 0) pane.scrollTop = editor.scrollTop / range * (pane.scrollHeight - pane.clientHeight);
  }
  editor.addEventListener('scroll', syncScroll);

  function render() {
    const text = editor.value;
    get('count').textContent = text.replace(/\s/g, '').length + ' 字符';
    const empty = !text.trim();
    root.querySelector('.origin-empty').hidden = !empty;
    preview.replaceChildren();
    if (empty || root.dataset.view === 'edit') return;
    try {
      const html = window.marked.parse(text);
      const fragment = window.DOMPurify.sanitize(html, {
        RETURN_DOM_FRAGMENT: true,
        ALLOWED_TAGS: ['p', 'br', 'hr', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'strong', 'em',
          'del', 'a', 'img', 'pre', 'code', 'blockquote', 'ul', 'ol', 'li', 'table', 'thead',
          'tbody', 'tr', 'th', 'td', 'input', 'sup', 'sub', 'kbd'],
        ALLOWED_ATTR: ['href', 'src', 'alt', 'title', 'align', 'start', 'type', 'checked'],
        ALLOW_DATA_ATTR: false
      });
      for (const link of fragment.querySelectorAll('a')) {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      for (const input of fragment.querySelectorAll('input')) {
        if (input.type !== 'checkbox') input.remove();
        else input.disabled = true;
      }
      preview.append(fragment);
      syncScroll();
    } catch {
      preview.textContent = '暂时无法预览，请检查 Markdown 内容或刷新页面。';
    }
  }

  function setView(view) {
    root.dataset.view = view;
    for (const button of root.querySelectorAll('[data-mode]')) {
      button.setAttribute('aria-pressed', button.dataset.mode === view);
    }
    render();
  }
  for (const button of root.querySelectorAll('[data-mode]')) {
    button.onclick = () => setView(button.dataset.mode);
  }
  narrow.addEventListener('change', () => {
    if (root.dataset.view !== 'preview') setView(narrow.matches ? 'edit' : 'split');
  });

  title.oninput = save;
  editor.oninput = () => {
    save();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(render);
  };

  function format(type) {
    if (root.dataset.view === 'preview') setView(narrow.matches ? 'edit' : 'split');
    let start = editor.selectionStart;
    const end = editor.selectionEnd;
    const collapsed = start === end;
    const wrappers = {
      bold: ['**', '粗体', '**'], italic: ['*', '斜体', '*'],
      link: ['[', '链接文字', '](https://)'], code: ['```\n', '代码', '\n```']
    };
    const prefixes = { heading: '## ', quote: '> ', list: '- ' };
    let [before, placeholder, after] = wrappers[type] || [prefixes[type], '', ''];
    if (prefixes[type]) start = editor.value.slice(0, start).lastIndexOf('\n') + 1;
    let selection = editor.value.slice(start, end) || placeholder;
    if (prefixes[type]) selection = selection.replace(/\n(?=.)/g, '\n' + before);
    if (type === 'code') {
      if (start && editor.value[start - 1] !== '\n') before = '\n' + before;
      if (editor.value[end] && editor.value[end] !== '\n') after += '\n';
    }
    editor.focus();
    editor.setSelectionRange(start, end);
    const replacement = before + selection + after;
    // 优先让浏览器把工具栏操作记入原生撤销历史。
    if (!document.execCommand?.('insertText', false, replacement)) {
      editor.setRangeText(replacement, start, end);
      editor.dispatchEvent(new Event('input'));
    }
    const finish = start + before.length + selection.length;
    editor.setSelectionRange(prefixes[type] && collapsed ? finish : start + before.length, finish);
  }
  for (const button of root.querySelectorAll('[data-format]')) {
    button.onclick = () => format(button.dataset.format);
  }
  document.addEventListener('keydown', event => {
    if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.isComposing) return;
    const key = event.key.toLowerCase();
    const type = { b: 'bold', i: 'italic', k: 'link' }[key];
    if (key === 's') {
      event.preventDefault();
      download();
    } else if (type && event.target === editor) {
      event.preventDefault();
      format(type);
    }
  });

  setView(narrow.matches ? 'edit' : 'split');
  restore();
})();
