(() => {
  const key = 'blog:motion:v1';
  const levels = ['normal', 'reduced', 'off'];
  const root = document.documentElement;
  let level = 'normal';

  function read() {
    try {
      const saved = localStorage.getItem(key);
      return levels.includes(saved) ? saved : 'normal';
    } catch { return 'normal'; }
  }

  function apply(next, persist = false) {
    if (!levels.includes(next)) return;
    const changed = level !== next;
    level = next;
    root.dataset.motion = level;
    if (persist) {
      try { localStorage.setItem(key, level); } catch {}
    }
    if (changed) document.dispatchEvent(new CustomEvent('blog:motion-change', { detail: { level } }));
  }

  // 站内选择独立于操作系统的动效设置。
  window.blogMotion = {
    get level() { return level; },
    get reduced() { return level !== 'normal'; },
    get off() { return level === 'off'; }
  };
  apply(read());
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) apply(read());
  });

  function bindControls() {
    if (window.jQuery?.fx) window.jQuery.fx.off = level !== 'normal';
    document.addEventListener('blog:motion-change', () => {
      if (window.jQuery?.fx) window.jQuery.fx.off = level !== 'normal';
    });
    const settings = document.querySelector('.motion-settings');
    if (!settings) return;
    settings.hidden = false;
    const toggle = settings.querySelector('.motion-settings-toggle');
    const panel = settings.querySelector('.motion-settings-panel');
    const radios = [...panel.querySelectorAll('input[name="motion-level"]')];
    function sync() {
      for (const radio of radios) radio.checked = radio.value === level;
    }
    function close(returnFocus = false) {
      panel.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      if (returnFocus) toggle.focus();
    }
    toggle.addEventListener('click', () => {
      if (!panel.hidden) return close();
      panel.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      radios.find(radio => radio.checked)?.focus();
    });
    panel.addEventListener('change', event => {
      if (event.target.name === 'motion-level') apply(event.target.value, true);
    });
    document.addEventListener('blog:motion-change', sync);
    document.addEventListener('pointerdown', event => {
      if (!settings.contains(event.target)) close();
    });
    settings.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) {
        event.preventDefault();
        close(true);
      }
    });
    settings.addEventListener('focusout', event => {
      if (event.relatedTarget && !settings.contains(event.relatedTarget)) close();
    });
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindControls, { once: true });
  else bindControls();
})();
