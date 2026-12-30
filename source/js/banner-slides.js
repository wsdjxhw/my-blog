(() => {
  // 自定义封面和游戏影集继续使用各自的横幅。
  const banner = document.querySelector('#banner[style*="theme-hero.webp"], #banner[style*="theme-banner.webp"]');
  if (!banner || document.querySelector('.game-gallery')) return;

  const images = new URL('../images/', document.currentScript.src);
  const slides = [
    [new URL('theme-hero.webp', images).href, '38% 50%'],
    ...[
      ['mai.jpg', '40% 32%'], ['cats-ink.jpg', '50% 50%'], ['rooftop.webp', '73% 35%'],
      ['kosaki.jpg', '51% 28%'], ['neon.webp', '46% 25%'], ['lunch.jpg', '50% 6%'],
      ['meadow.webp', '74% 20%'], ['duo.jpg', '50% 6%'], ['violet.webp', '42% 18%'],
      ['cats-dinner.jpg', '50% 50%'], ['hydrangeas.webp', '34% 23%'],
      ['sakura.webp', '65% 26%'], ['seagulls.webp', '50% 8%'], ['rain.webp', '20% 25%'],
      ['lantern.webp', '55% 30%'], ['peninsula.webp', '84% 55%'], ['frost.webp', '70% 16%'],
      ['idv-fireworks.webp', '43% 23%'], ['naruto-beasts.webp', '70% 18%'],
      ['naruto-itachi.webp', '42% 42%'], ['endfield-squad.webp', '62% 28%'],
      ['endfield-grass.webp', '60% 35%']
    ].map(([name, position]) => [new URL('banner/' + name, images).href, position, true]),
    [new URL('theme-banner.webp', images).href, '50% 50%']
  ];

  const interval = 8000;
  const key = 'blog:banner:v3:' + slides.length;
  const lastKey = 'blog:banner:last';
  // 每次加载打乱一次，左右滑动仍能回到刚才那张。
  for (let i = slides.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [slides[i], slides[j]] = [slides[j], slides[i]];
  }
  let index, remaining, paused;
  let visible = false, loading = false;
  let timer, deadline, current;
  const home = !!document.querySelector('.home-digest');
  let playWhileOff = false;
  const controls = document.createElement('div');
  controls.className = 'banner-controls';
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'banner-toggle';
  if (home) addArrow(-1, '上一张封面');
  controls.append(toggle);
  if (home) addArrow(1, '下一张封面');
  banner.append(controls);

  function addArrow(direction, label) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = direction < 0 ? 'banner-prev' : 'banner-next';
    button.setAttribute('aria-label', label);
    button.title = label;
    button.addEventListener('click', () => step(direction));
    controls.append(button);
  }

  function step(direction) {
    if (loading) return;
    stop();
    remaining = interval;
    show((index + direction + slides.length) % slides.length, false, true, direction);
  }

  function stop() {
    if (!timer) return;
    clearTimeout(timer);
    remaining = Math.max(0, deadline - performance.now());
    timer = null;
  }

  function schedule() {
    stop();
    const nextOnly = !home && window.blogMotion.off;
    const stopped = isStopped();
    toggle.setAttribute('aria-label', nextOnly ? '下一张封面' : stopped ? '播放封面轮播' : '暂停封面轮播');
    toggle.classList.toggle('is-paused', stopped && !nextOnly);
    toggle.classList.toggle('is-next', nextOnly);
    if (stopped || document.hidden || !visible || loading) return;
    deadline = performance.now() + remaining;
    timer = setTimeout(() => {
      timer = null;
      remaining = interval;
      show((index + 1) % slides.length);
    }, remaining);
  }

  async function show(next, restoring = false, manual = false, direction = 1) {
    if (loading) return;
    loading = true;
    // 解码完成前保留当前画面。缺图时跳过，不清空横幅。
    for (let i = 0; i < slides.length; i++) {
      const candidate = (next + i * direction + slides.length) % slides.length;
      const [src, position, portrait = false] = slides[candidate];
      const image = new Image();
      image.className = 'banner-slide';
      image.alt = '';
      image.style.setProperty('--slide-position', position);
      image.src = src;
      try { await image.decode(); } catch { continue; }
      if (!restoring && ((!manual && isStopped()) || document.hidden || !visible)) break;
      if (candidate === index && current) break;
      let frame = image;
      if (portrait) {
        frame = document.createElement('div');
        frame.className = 'banner-slide banner-slide-preview';
        frame.style.setProperty('--slide-image', `url("${src}")`);
        image.className = 'banner-preview-image';
        frame.append(image);
      }
      const previous = current;
      if (previous) previous.after(frame);
      else banner.prepend(frame);
      current = frame;
      index = candidate;
      try { localStorage.setItem(lastKey, src); } catch {}
      banner.classList.toggle('has-portrait', portrait);
      if (previous && !restoring && !window.blogMotion.reduced && frame.animate) {
        frame.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 600, easing: 'ease-in-out'
        }).finished.then(() => previous.remove(), () => previous.remove());
      } else {
        previous?.remove();
      }
      break;
    }
    loading = false;
    schedule();
  }

  function restore() {
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(key)); } catch {}
    let last = saved?.src;
    try { last = localStorage.getItem(lastKey) || last; } catch {}
    index = current ? (index + 1) % slides.length : 0;
    if (slides[index][0] === last) index = (index + 1) % slides.length;
    remaining = interval;
    paused = !!saved?.paused;
    show(index, true);
    schedule();
  }

  function isStopped() {
    return window.blogMotion.off ? !playWhileOff : paused;
  }

  toggle.addEventListener('click', () => {
    if (window.blogMotion.off && !home) return step(1);
    if (window.blogMotion.off) playWhileOff = !playWhileOff;
    else paused = !paused;
    schedule();
  });
  let touch;
  banner.addEventListener('touchstart', event => {
    touch = null;
    if (event.touches.length !== 1 || controls.contains(event.target)) return;
    touch = [event.touches[0].clientX, event.touches[0].clientY];
  }, { passive: true });
  banner.addEventListener('touchcancel', () => { touch = null; }, { passive: true });
  banner.addEventListener('touchend', event => {
    if (!touch || !event.changedTouches.length) return;
    const dx = event.changedTouches[0].clientX - touch[0];
    const dy = event.changedTouches[0].clientY - touch[1];
    touch = null;
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    step(dx < 0 ? 1 : -1);
  }, { passive: true });
  document.addEventListener('blog:motion-change', () => {
    playWhileOff = false;
    schedule();
  });
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(banner);
  window.addEventListener('pagehide', () => {
    stop();
    try {
      sessionStorage.setItem(key, JSON.stringify({ src: slides[index][0], paused }));
    } catch {}
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  restore();
})();
