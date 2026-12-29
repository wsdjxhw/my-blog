(() => {
  const music = window.blogMusic;
  if (!music) return;
  const bottle = document.querySelector('.music-bottle');
  const settings = document.querySelector('.music-settings');
  const toggle = settings.querySelector('button');
  const panel = settings.querySelector('#music-modes');
  const picker = panel.querySelector('.music-wheel');
  const choices = [...picker.querySelectorAll('[role="option"]')];
  const options = [...panel.querySelectorAll('button')];
  // 和海浪、唱片共用站内档位，避免系统设置覆盖用户选的“正常”。
  const quiet = () => window.blogMotion.reduced;
  const controller = new AbortController();
  let effect, statusTimer;
  const rowHeight = 36;
  const count = choices.length;
  const wrap = value => ((value % count) + count) % count;
  let position = 0, target = 0, selectedId, spin, drag, wheelTimer;

  // 只绘制圆柱正面的三行。中间一行保持原尺寸，上下两行向后倾斜。
  function offset(i) {
    if (count < 3) return i - position;
    const distance = wrap(i - position);
    return distance > count / 2 ? distance - count : distance;
  }
  function drawWheel() {
    const center = wrap(Math.round(position));
    choices.forEach((item, i) => {
      const d = offset(i);
      const depth = Math.abs(d);
      const visible = depth < 1.5;
      item.style.visibility = visible ? 'visible' : 'hidden';
      item.setAttribute('aria-selected', String(i === center));
      if (!visible) return;
      const opacity = item.getAttribute('aria-disabled') === 'true' ? .5 : 1;
      item.style.opacity = String(opacity * Math.min(1, (1.5 - depth) * 2));
      item.style.transform = `translateY(${d * rowHeight}px) perspective(200px) rotateX(${-d * 23}deg) scale(${1 - depth * .04})`;
    });
    picker.setAttribute('aria-activedescendant', choices[center].id);
  }
  function settle() {
    cancelAnimationFrame(spin);
    drag = null;
    position = target = wrap(target);
    drawWheel();
    const id = choices[target].dataset.playlist;
    if (id !== selectedId) {
      music.choosePlaylist(id, { fromHome: true });
      document.querySelector('.bottle-status').textContent = '';
    }
  }
  function roll(next) {
    cancelAnimationFrame(spin);
    target = next;
    const from = position;
    if (window.blogMotion.off || from === next) return settle();
    const start = performance.now();
    function frame(now) {
      const t = Math.max(0, (now - start) / (quiet() ? 120 : 240));
      if (t >= 1) return settle();
      position = from + (next - from) * (1 - (1 - t) ** 3);
      drawWheel();
      spin = requestAnimationFrame(frame);
    }
    spin = requestAnimationFrame(frame);
  }
  function advance(direction) {
    for (let n = 1; n < count; n++) {
      const next = target + n * direction;
      if (count < 3 && (next < 0 || next >= count)) break;
      if (choices[wrap(next)].getAttribute('aria-disabled') !== 'true') return roll(next);
    }
    roll(target);
  }
  picker.addEventListener('wheel', event => {
    if (event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    if (drag) return;
    // 触控板一次滑动会连续送出惯性事件，避免在两个歌单间来回切换。
    if (!wheelTimer || Math.abs(event.deltaY) >= 80) advance(Math.sign(event.deltaY));
    clearTimeout(wheelTimer);
    wheelTimer = setTimeout(() => { wheelTimer = null; }, 110);
  }, { passive: false });
  picker.addEventListener('keydown', event => {
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    advance(event.key === 'ArrowUp' ? -1 : 1);
  });
  picker.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    picker.focus({ preventScroll: true });
    picker.setPointerCapture(event.pointerId);
    cancelAnimationFrame(spin);
    drag = { y: event.clientY, from: position, item: event.target.closest('[role="option"]') };
  });
  picker.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    const delta = (drag.y - event.clientY) / rowHeight;
    position = drag.from + Math.max(-1, Math.min(1, delta));
    drawWheel();
  });
  picker.addEventListener('pointerup', event => {
    if (!drag || !event.isPrimary) return;
    const delta = drag.y - event.clientY;
    const item = drag.item;
    drag = null;
    if (Math.abs(delta) > 10) advance(Math.sign(delta));
    else if (item && item.getAttribute('aria-disabled') !== 'true') roll(Math.round(position + offset(choices.indexOf(item))));
    else roll(target);
  });
  picker.addEventListener('pointercancel', () => { drag = null; roll(target); });
  picker.addEventListener('click', event => {
    // 辅助技术可以直接激活选项，不会先触发指针事件。
    if (event.detail !== 0) return;
    const item = event.target.closest('[role="option"]');
    if (item?.getAttribute('aria-disabled') === 'false') roll(choices.indexOf(item));
  });

  function sync() {
    const active = Number(music.random);
    options.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    const selected = options[active];
    if (selectedId !== music.playlist.id) {
      selectedId = music.playlist.id;
      position = target = choices.findIndex(item => item.dataset.playlist === selectedId);
      drawWheel();
    }
    toggle.setAttribute('aria-label', '音乐设置，' + music.playlist.title + '，' + selected.textContent);
    toggle.querySelector('.mode-mark path').setAttribute('d', selected.querySelector('path').getAttribute('d'));
    bottle.setAttribute('aria-label', '从' + music.playlist.title + '随机播放一首');
  }

  function splash() {
    const box = bottle.getBoundingClientRect();
    const glass = bottle.querySelector('.glass');
    glass.animate([
      { transform: 'none' }, { transform: 'translateY(6px) rotate(12deg)', offset: .22 },
      { transform: 'translateY(-8px) rotate(-12deg)', offset: .56 }, { transform: 'none' }
    ], { duration: 580, easing: 'ease-out' });
    for (let i = 0; i < 5; i++) {
      const note = document.createElement('span');
      note.className = 'bottle-note';
      note.setAttribute('aria-hidden', 'true');
      note.textContent = i % 2 ? '♫' : '♪';
      note.style.left = box.left + box.width * .54 + 'px';
      note.style.top = box.top + 16 + 'px';
      document.body.append(note);
      const x = (i - 2) * 23, y = -56 - 29 * Math.sin(i * .81);
      const animation = note.animate([
        { opacity: 0, transform: 'scale(.25)' }, { opacity: 1, offset: .24 }, { opacity: .9, offset: .62 },
        { opacity: 0, transform: `translate(${x}px,${y}px) rotate(${x * .7}deg) scale(1.15)` }
      ], { duration: 790, delay: 50 * i, easing: 'ease-out', fill: 'both' });
      animation.onfinish = animation.oncancel = () => note.remove();
    }
  }
  bottle.addEventListener('click', () => {
    if (!music.available) {
      const status = document.querySelector('.bottle-status');
      status.textContent = '这个歌单暂无可播放的歌曲';
      clearTimeout(statusTimer);
      statusTimer = setTimeout(() => { status.textContent = ''; }, 2200);
      return;
    }
    music.step(1, true);
    if (!quiet()) splash();
  });

  function close() {
    if (!panel.hidden) settle();
    panel.hidden = true;
    toggle.setAttribute('aria-expanded', 'false');
  }
  function cancelEffect() {
    effect?.();
    effect = null;
    panel.getAnimations().forEach(animation => animation.cancel());
  }
  function open() {
    cancelEffect();
    panel.hidden = false;
    toggle.setAttribute('aria-expanded', 'true');
    if (!window.blogMotion.off) {
      panel.animate([{ opacity: 0, transform: quiet() ? 'none' : 'translate(6px,4px) scale(.95)' },
        { opacity: 1, transform: 'none' }], { duration: quiet() ? 130 : 250, easing: 'ease-out' });
    }
    picker.focus({ preventScroll: true });
  }
  toggle.addEventListener('click', () => panel.hidden ? open() : close());
  settings.addEventListener('keydown', event => {
    if (event.target === picker && event.key !== 'Escape') return;
    if (event.key === 'Escape') {
      close();
      toggle.focus();
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault();
      if (panel.hidden) open();
      else options[event.target === options[0] ? 1 : 0].focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!settings.contains(event.target)) {
      close();
      if (event.target.closest('.motion-settings')) cancelEffect();
    }
  });
  settings.addEventListener('focusout', event => {
    if (event.relatedTarget && !settings.contains(event.relatedTarget)) close();
  });
  options.forEach((button, i) => button.addEventListener('click', () => {
    cancelEffect();
    music.setMode(i === 1);
    settle();
    toggle.focus({ preventScroll: true });
    if (window.blogMotion.off) return close();
    if (!quiet() && window.CanvasRenderingContext2D?.prototype.roundRect) {
      try {
        effect = dissolve(i === 1);
        return close();
      } catch {
        // 浏览器可能限制画布像素读取。此时直接对菜单做动画。
      }
    }
    const end = i === 1
      ? (quiet() ? 'rotate(14deg) scale(.86)' : 'rotate(420deg) scale(.02)')
      : (quiet() ? 'translateY(10px) scaleY(1.06)' : 'translateY(78px) scale(.56, 1.5)');
    const exit = panel.animate([
      { transform: 'none', opacity: 1 },
      { opacity: .92, offset: .4 },
      { transform: end, opacity: 0 }
    ], { duration: quiet() ? 380 : 760, easing: 'ease-in', fill: 'forwards' });
    exit.onfinish = () => { close(); exit.cancel(); };
  }));
  music.events.addEventListener('change', sync, { signal: controller.signal });
  document.addEventListener('blog:motion-change', () => { cancelEffect(); close(); });
  window.addEventListener('pagehide', event => {
    cancelEffect();
    if (!event.persisted) controller.abort();
  });
  sync();
  settings.hidden = bottle.hidden = false;

  // 只在选择时绘制一次菜单。使用当前字体和主题色，动画结束后移除画布。
  function texture(scale) {
    const canvas = document.createElement('canvas');
    canvas.width = 170 * scale;
    const height = panel.offsetHeight;
    canvas.height = (height + 12) * scale;
    const ctx = canvas.getContext('2d');
    const css = getComputedStyle(panel);
    ctx.scale(scale, scale);
    ctx.translate(4, 4);
    function rect(x, y, w, h, radius, color) {
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, radius);
      ctx.fillStyle = color;
      ctx.fill();
    }
    rect(2, 3, 160, height, 16, css.boxShadow.match(/rgba?\([^)]+\)/)?.[0] || css.borderColor);
    rect(.5, .5, 159, height - 1, 15.5, css.backgroundColor);
    ctx.strokeStyle = css.borderColor;
    ctx.stroke();
    const wheelTop = picker.offsetTop + panel.clientTop;
    rect(7, wheelTop + rowHeight, 146, rowHeight, 10, getComputedStyle(picker, '::before').backgroundColor);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    choices.forEach((item, i) => {
      const d = offset(i);
      if (Math.abs(d) > 1) return;
      const style = getComputedStyle(item);
      ctx.save();
      ctx.translate(80, wheelTop + (1.5 + d) * rowHeight);
      if (d) ctx.scale(.96, .88);
      ctx.globalAlpha = Number(style.opacity);
      ctx.fillStyle = style.color;
      ctx.font = style.fontWeight + ' 14px ' + style.fontFamily;
      ctx.fillText(item.textContent, 0, 1, 134);
      ctx.restore();
    });
    ctx.fillStyle = css.borderColor;
    ctx.fillRect(17, wheelTop + 3 * rowHeight + 3, 126, 1);
    ctx.textAlign = 'left';
    options.forEach((button, i) => {
      const style = getComputedStyle(button), y = button.offsetTop + panel.clientTop;
      const selected = i === Number(music.random);
      if (selected) rect(7, y, 146, 44, 10, style.backgroundColor);
      ctx.save();
      ctx.translate(17, y + 12);
      ctx.scale(20 / 24, 20 / 24);
      ctx.lineJoin = ctx.lineCap = 'round';
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = style.color;
      ctx.stroke(new Path2D(button.querySelector('path').getAttribute('d')));
      ctx.restore();
      ctx.font = style.fontWeight + ' 14px ' + style.fontFamily;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = style.color;
      ctx.fillText(button.textContent, 47, y + 23);
      if (selected) ctx.fillText('✓', 131, y + 22);
    });
    return canvas;
  }

  function dissolve(swirl) {
    const box = panel.getBoundingClientRect();
    const scale = devicePixelRatio > 1 ? 2 : 1;
    const src = texture(scale);
    const ink = getComputedStyle(options[Number(swirl)]).color;
    const foam = getComputedStyle(panel).backgroundColor;
    const water = document.documentElement.dataset.userColorScheme === 'dark' ? '#649dba' : '#73cdeb';
    const canvas = document.createElement('canvas');
    canvas.className = 'music-effect';
    canvas.setAttribute('aria-hidden', 'true');
    const size = 320;
    canvas.width = canvas.height = size * scale;
    Object.assign(canvas.style, { width: size + 'px', height: size + 'px',
      left: box.left - (size - box.width) / 2 + 'px',
      top: box.top - (swirl ? (size - box.height) / 2 : 8) + 'px' });
    const ctx = canvas.getContext('2d');
    const render = swirl ? vortex(ctx, src, scale, ink, foam) : flow(ctx, src, scale, foam, water);
    // 首帧画好再替换菜单。低帧率下限制单帧进度，防止卡顿跳过整个退场。
    render(0, 0);
    document.body.append(canvas);
    let id, last = performance.now(), elapsed = 0;
    function frame(now) {
      elapsed += Math.min(64, Math.max(0, now - last));
      last = now;
      const t = elapsed / 900;
      if (t >= 1) return canvas.remove();
      canvas.style.opacity = String(Math.min(1, (1 - t) / .16));
      render(t, Math.sin(Math.PI * t));
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => { cancelAnimationFrame(id); canvas.remove(); };
  }

  // 按半径计算旋转角。中心比外圈转得快，整个菜单逐渐缩小。
  function vortex(ctx, src, scale, ink, foam) {
    const pixels = new Uint32Array(src.getContext('2d').getImageData(0, 0, src.width, src.height).data.buffer);
    const size = ctx.canvas.width, mid = size / 2;
    const image = ctx.createImageData(size, size);
    const out = new Uint32Array(image.data.buffer);
    const cos = new Float32Array(mid), sin = new Float32Array(mid);
    ctx.scale(scale, scale);
    const centerX = src.width / 2 - scale, centerY = src.height / 2 - 2 * scale;
    ctx.translate(mid / scale, mid / scale);
    ctx.lineCap = 'round';
    return (t, wave) => {
      const k = t * t * (3 - 2 * t), shrink = 1 - .995 * k * k;
      const radius = Math.ceil(Math.hypot(src.width, src.height) / 2 * shrink);
      out.fill(0);
      for (let r = 0; r <= radius + 1; r++) {
        const angle = -4.8 * k - 5.3 * wave * Math.pow(1 - r / (radius + 1), 1.55);
        cos[r] = Math.cos(angle) / shrink;
        sin[r] = Math.sin(angle) / shrink;
      }
      for (let y = -radius; y <= radius; y++) {
        const edge = Math.floor(Math.sqrt(radius * radius - y * y));
        let dest = (mid + y) * size + mid - edge;
        for (let x = -edge; x <= edge; x++, dest++) {
          const distance = Math.sqrt(x * x + y * y), r = Math.floor(distance), f = distance - r;
          const c = cos[r] + (cos[r + 1] - cos[r]) * f;
          const s = sin[r] + (sin[r + 1] - sin[r]) * f;
          const u = Math.floor(centerX + x * c - y * s);
          const v = Math.floor(centerY + x * s + y * c);
          if (u >= 0 && u < src.width && v >= 0 && v < src.height) out[dest] = pixels[v * src.width + u];
        }
      }
      ctx.putImageData(image, 0, 0);
      ctx.globalAlpha = wave * .93;
      for (let j = 0; j < 5; j++) {
        const a = 8 * k + j * 1.257, r = (111 + j * 3) * (1 - k * k);
        ctx.strokeStyle = j % 2 ? ink : foam;
        ctx.lineWidth = 1.8 + j % 3;
        ctx.beginPath();
        ctx.arc(0, 0, r, a, a + wave * .72);
        ctx.stroke();
      }
    };
  }

  // 把菜单切成竖条。每条的上下沿以不同速度下落，形成水流和水滴。
  function flow(ctx, src, scale, foam, water) {
    ctx.scale(scale, scale);
    const size = ctx.canvas.width / scale, height = src.height / scale;
    const left = size / 2 - 84;
    return (t, wave) => {
      ctx.clearRect(0, 0, size, size);
      ctx.save();
      for (let i = 0; i < 170; i++) {
        const x = i - 84;
        const lobe = .5 + .33 * Math.sin(x * .159 + .6) + .14 * Math.sin(x * .276);
        const top = 4 + (height + 52) * t ** 2.15 + wave * (6 * Math.sin(x * .091 - 4 * t) + 13 * (1 - lobe));
        const bottom = height + 4 + 60 * t * t + wave * (64 * lobe ** 2 - 31 * (1 - lobe));
        ctx.drawImage(src, i * scale, 0, scale, src.height, left + i, top, 1, Math.max(1, bottom - top));
      }
      ctx.globalCompositeOperation = 'source-atop';
      const gradient = ctx.createLinearGradient(0, height - 220 * t, 0, height + 111 - 220 * t);
      gradient.addColorStop(0, foam);
      gradient.addColorStop(.56, water);
      gradient.addColorStop(1, foam);
      ctx.fillStyle = gradient;
      ctx.globalAlpha = Math.min(1, Math.max(0, (t - .12) * 2.1)) * .94;
      ctx.fillRect(0, 0, size, size);
      ctx.restore();
      for (let j = 0; j < 11; j++) {
        const x = left + 8 + j * 14.5 + Math.sin(11 * j) * 4;
        const d = Math.min(1, Math.max(0, (t - .11 - (j % 4) * .065) * 1.52));
        ctx.globalAlpha = Math.sin(d * Math.PI) * .9;
        ctx.fillStyle = j % 3 ? water : foam;
        ctx.beginPath();
        ctx.ellipse(x, height - 8 + 90 * d * d, 2 + j % 3, 3 + j % 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
  }
})();
