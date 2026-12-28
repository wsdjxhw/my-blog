/* 横幅标题循环打字。屏幕阅读器始终读取完整标题。 */
(() => {
  const title = document.querySelector('#banner #subtitle');
  const text = title?.textContent.trim();
  if (!title || !text) return;

  const characters = Array.from(text);
  const brand = text === 'wsdjxhw' && !!title.closest('#banner[style*="theme-hero."]');
  // 字标 SVG 中各字母的右边界。
  const brandStops = [0, 42, 71, 104, 128, 161, 194, 228];
  const accessible = document.createElement('span');
  accessible.className = 'sr-only';
  accessible.textContent = text;
  const visible = document.createElement('span');
  visible.className = 'banner-typing-text';
  visible.setAttribute('aria-hidden', 'true');
  const cursor = document.createElement('span');
  cursor.className = 'banner-typing-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  title.replaceChildren(accessible, visible, cursor);
  if (brand) title.classList.add('is-brand-typing');

  let count = 0;
  let deleting = false;
  let timer;

  function render() {
    visible.textContent = characters.slice(0, count).join('');
    if (brand) {
      title.style.setProperty('--title-progress', `${brandStops[count] / 228 * 100}%`);
    }
  }

  function schedule(delay) {
    clearTimeout(timer);
    if (!document.hidden && !window.blogMotion.off) {
      timer = setTimeout(step, delay);
    }
  }

  function step() {
    if (deleting) {
      count--;
      render();
      if (count === 0) {
        deleting = false;
        schedule(500);
      } else {
        schedule(window.blogMotion.reduced ? 90 : 45);
      }
    } else {
      count++;
      render();
      if (count === characters.length) {
        deleting = true;
        schedule(window.blogMotion.reduced ? 3000 : 2200);
      } else {
        schedule(window.blogMotion.reduced ? 140 : 85);
      }
    }
  }

  function updateMotion() {
    clearTimeout(timer);
    count = window.blogMotion.off ? characters.length : 0;
    deleting = false;
    render();
    schedule(450);
  }

  document.addEventListener('visibilitychange', () => {
    clearTimeout(timer);
    if (!document.hidden) schedule(450);
  });
  document.addEventListener('blog:motion-change', updateMotion);
  updateMotion();
})();
