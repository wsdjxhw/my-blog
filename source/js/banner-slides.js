(() => {
  // 自定义封面和游戏影集继续使用各自的横幅。
  const banner = document.querySelector('#banner[style*="theme-hero.webp"], #banner[style*="theme-banner.webp"]');
  if (!banner || document.querySelector('.game-gallery')) return;

  const images = new URL('../images/', document.currentScript.src);
  const slides = [
    [new URL('theme-hero.webp', images).href, '38% 50%'],
    [new URL('theme-banner.webp', images).href, '50% 50%']
  ];
  const preview = document.getElementById('banner-preview');
  if (preview && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) {
    slides.splice(1, 0, ...JSON.parse(preview.textContent).map(([src, position]) => [src, position, true]));
  }

  const interval = 8000;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const key = 'blog:banner:' + slides.length;
  let index, remaining, paused;
  let visible = false, loading = false;
  let timer, deadline, current;
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'banner-toggle';
  banner.append(toggle);

  function stop() {
    if (!timer) return;
    clearTimeout(timer);
    remaining = Math.max(0, deadline - performance.now());
    timer = null;
  }

  function schedule() {
    stop();
    toggle.setAttribute('aria-label', paused ? '播放封面轮播' : '暂停封面轮播');
    toggle.classList.toggle('is-paused', paused);
    if (paused || document.hidden || !visible || loading) return;
    deadline = performance.now() + remaining;
    timer = setTimeout(() => {
      timer = null;
      remaining = interval;
      show((index + 1) % slides.length);
    }, remaining);
  }

  async function show(next, restoring = false) {
    loading = true;
    // 解码完成前保留当前画面。缺图时跳过，不清空横幅。
    for (let i = 0; i < slides.length; i++) {
      const candidate = (next + i) % slides.length;
      const [src, position, portrait = false] = slides[candidate];
      const image = new Image();
      image.className = 'banner-slide';
      image.alt = '';
      image.style.objectPosition = position;
      image.src = src;
      try { await image.decode(); } catch { continue; }
      if (!restoring && (paused || document.hidden || !visible)) break;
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
      banner.classList.toggle('has-portrait', portrait);
      if (previous && !restoring && !motion.matches) {
        frame.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 600, easing: 'ease-in-out'
        }).finished.then(() => previous.remove());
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
    index = slides.findIndex(([src]) => src === saved?.src);
    if (index < 0) index = banner.style.backgroundImage.includes('theme-hero.webp') ? 0 : slides.length - 1;
    remaining = saved?.remaining > 0 ? Math.min(saved.remaining, interval) : interval;
    paused = !!saved?.paused;
    show(index, true);
    schedule();
  }

  toggle.addEventListener('click', () => {
    paused = !paused;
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
      sessionStorage.setItem(key, JSON.stringify({ src: slides[index][0], remaining, paused }));
    } catch {}
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) restore();
  });
  restore();
})();
