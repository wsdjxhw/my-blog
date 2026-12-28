(() => {
  const root = document.documentElement;
  const buttons = document.querySelectorAll('#color-toggle-btn, #mobile-color-toggle-btn');
  const icon = document.getElementById('color-toggle-icon');
  if (!icon) return;

  const themeButton = document.getElementById('color-toggle-btn');
  const menuButton = document.getElementById('navbar-toggler-btn');
  if (themeButton && menuButton) {
    const home = document.createComment('主题按钮原位置');
    themeButton.before(home);
    const compact = window.matchMedia('(max-width: 991.98px)');
    function placeThemeButton() {
      if (compact.matches) {
        menuButton.before(themeButton);
      } else {
        home.after(themeButton);
      }
      root.classList.toggle('nav-theme-inline', compact.matches);
    }
    compact.addEventListener('change', placeThemeButton);
    placeThemeButton();
  }

  function syncLabels() {
    const dark = icon.getAttribute('data') === 'dark';
    for (const button of buttons) {
      button.querySelector('a').setAttribute('aria-label', dark ? '切换到暗色主题' : '切换到亮色主题');
    }
  }

  // Fluid 在页面初始化和切换时把下一种主题写入图标的 data 属性。
  new MutationObserver(syncLabels).observe(icon, { attributes: true, attributeFilter: ['data'] });
  syncLabels();

  function waveFrames(x, y) {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const radius = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
    const angles = Array.from({ length: 180 }, (_, i) => i * Math.PI / 90);
    // 加入四角方向，避免多边形的弦在最后一帧切掉窗口边角。
    for (const dx of [-x, width - x]) {
      for (const dy of [-y, height - y]) {
        angles.push(Math.atan2(dy, dx) + (dy < 0 ? 2 * Math.PI : 0));
      }
    }
    angles.sort((a, b) => a - b);

    const reveal = [];
    const crest = [];
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const amplitude = Math.min(48, radius * 0.05) * Math.sin(Math.PI * t);
      const inner = [];
      const outer = [];
      for (const angle of angles) {
        const phase = 12 * angle - t * 2 * Math.PI;
        const wave = Math.sin(phase) + 0.3 * Math.sin(2 * phase + t * Math.PI);
        const r = radius * t + amplitude * wave;
        const point = distance => (x + distance * Math.cos(angle)).toFixed(2) + 'px ' +
          (y + distance * Math.sin(angle)).toFixed(2) + 'px';
        inner.push(point(r));
        outer.push(point(r + (6 + 2 * wave) * Math.sin(Math.PI * t)));
      }
      reveal.push({ clipPath: 'polygon(' + inner.join(',') + ')' });
      // 旧快照保留外侧。两条轮廓之间露出浪尖，让同色的横幅上也能看见波浪。
      crest.push({ clipPath: 'polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ' +
        outer.join(',') + ',' + outer[0] + ')' });
    }
    return { reveal, crest };
  }

  let busy = false;
  let fluidClick;

  async function toggle(event) {
    if (event === fluidClick) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (busy) return;

    const button = event.currentTarget;
    const rect = button.querySelector('a').getBoundingClientRect();
    const x = event.detail ? event.clientX : rect.left + rect.width / 2;
    const y = event.detail ? event.clientY : rect.top + rect.height / 2;
    let applied = false;
    function applyTheme() {
      if (applied) return;
      applied = true;
      // 只触发容器上的 Fluid 监听器，沿用其存储、图标和评论区同步逻辑。
      fluidClick = new MouseEvent('click');
      button.dispatchEvent(fluidClick);
      fluidClick = null;
      // 在恢复 CSS 过渡前提交目标样式，直接切换时也不会渐变。
      void root.offsetWidth;
    }

    busy = true;
    root.classList.add('theme-switching');
    let transition;
    const animations = [];
    try {
      if (window.blogMotion.reduced || !document.startViewTransition || !window.KeyframeEffect ||
          !('pseudoElement' in KeyframeEffect.prototype)) {
        applyTheme();
        return;
      }
      transition = document.startViewTransition(applyTheme);
      await transition.ready;
      const { reveal, crest } = waveFrames(x, y);
      const timing = { duration: 400, easing: 'ease-out', fill: 'both' };
      animations.push(root.animate(reveal, { ...timing, pseudoElement: '::view-transition-new(root)' }));
      animations.push(root.animate(crest, { ...timing, pseudoElement: '::view-transition-old(root)' }));
      // 任一层被取消时立即结束另一层，避免只剩半幅快照。
      for (const animation of animations) animation.oncancel = () => transition.skipTransition();
      await transition.finished;
    } catch {
      applyTheme();
      transition?.skipTransition();
    } finally {
      for (const animation of animations) {
        animation.oncancel = null;
        animation.cancel();
      }
      root.classList.remove('theme-switching');
      busy = false;
    }
  }

  for (const button of buttons) {
    const link = button.querySelector('a');
    link.setAttribute('role', 'button');
    link.addEventListener('keydown', event => {
      if (event.key === ' ') {
        event.preventDefault();
        if (!event.repeat) link.click();
      }
    });
    button.addEventListener('click', toggle, true);
  }
})();
