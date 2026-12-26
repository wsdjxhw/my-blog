(() => {
  const collection = document.querySelector('.world-collection');
  if (!collection) return;
  const items = [...collection.querySelectorAll('.collection-item')];
  const covers = items.map(item => item.querySelector('.collection-open'));
  const animations = new Set();
  let active;

  function play(cover, frames, timing) {
    const animation = cover.animate(frames, timing);
    animations.add(animation);
    animation.onfinish = () => animations.delete(animation);
  }

  // 用底边中点对齐前后两次布局，让封面从点击处倒下，邻居平移让位。
  function moveCovers(before, previous) {
    const after = covers.map(cover => cover.getBoundingClientRect());
    covers.forEach((cover, i) => {
      const from = before[i], to = after[i];
      if (!to.width) return;
      const dx = from.left + from.width / 2 - to.left - to.width / 2;
      const dy = from.bottom - to.bottom;
      const start = `translate(${dx}px,${dy}px) scale(${from.width / to.width},${from.height / to.height})`;
      const flat = 'perspective(850px) rotateX(89deg)';
      if (items[i] === active) {
        play(cover, [
          { transform: start + ' perspective(850px) rotateX(0deg)', opacity: 1 },
          { opacity: 1, offset: .88 },
          { transform: flat, opacity: 0 }
        ], { duration: 300, easing: 'cubic-bezier(.5,0,.84,.55)' });
      } else if (items[i] === previous) {
        play(cover, { transform: [flat, 'none'] }, { duration: 320, easing: 'cubic-bezier(.18,.8,.24,1.18)' });
      } else if (dx || dy || from.width !== to.width || from.height !== to.height) {
        play(cover, { transform: [start, 'none'] }, { duration: 280, easing: 'ease-out' });
      }
    });
  }

  function stopMotion() {
    for (const animation of animations) animation.cancel();
    animations.clear();
  }
  document.addEventListener('blog:motion-change', stopMotion);

  function select(next, focus = true, animate = true) {
    if (next === active) return;
    const previous = active;
    const motion = animate && window.blogMotion?.level === 'normal' && Element.prototype.animate;
    const before = motion && covers.map(cover => cover.getBoundingClientRect());
    stopMotion();
    active = next;
    for (const item of [previous, next]) {
      if (!item) continue;
      const open = item === next;
      const cover = item.querySelector('.collection-open');
      item.classList.toggle('is-open', open);
      item.querySelector('.collection-detail').hidden = !open;
      cover.setAttribute('aria-expanded', String(open));
      cover.inert = open;
    }
    if (motion) moveCovers(before, previous);
    if (focus) {
      const target = next ? next.querySelector('.collection-close') : previous.querySelector('.collection-open');
      target.focus({ preventScroll: true });
    }
  }

  items.forEach((item, i) => {
    covers[i].addEventListener('click', () => select(item));
    item.querySelector('.collection-close').addEventListener('click', () => select(null));
  });

  collection.addEventListener('keydown', event => {
    if (event.key === 'Escape' && active) {
      select(null, active.contains(document.activeElement));
    }
  });

  const filters = collection.querySelector('.collection-filters');
  if (!filters) return;
  filters.hidden = false;
  const buttons = filters.querySelectorAll('button');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      if (active) select(null, false, false);
      else stopMotion();
      for (const other of buttons) other.setAttribute('aria-pressed', String(other === button));
      const filter = button.dataset.filter;
      for (const item of items) {
        item.hidden = filter !== '全部' && item.dataset.category !== filter;
      }
      collection.querySelector('h1 small span').textContent = items.filter(item => !item.hidden).length;
    });
  }
})();
