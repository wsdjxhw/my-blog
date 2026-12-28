(() => {
  const nav = document.querySelector('#navbar');
  const banner = document.querySelector('#banner');
  if (!nav || !banner) return;

  let lastY = Math.max(0, window.scrollY);
  let frame = 0;

  function update() {
    frame = 0;
    const y = Math.max(0, window.scrollY);
    // 滑出动画会改变可视位置，用布局位置判断横幅边界。
    const edge = nav.offsetTop + nav.offsetHeight;
    const outside = banner.getBoundingClientRect().bottom < edge;
    const crossed = outside !== nav.classList.contains('nav-outside');
    if (!outside || crossed || Math.abs(y - lastY) >= 4) {
      nav.classList.toggle('nav-outside', outside);
      nav.classList.toggle('nav-hidden', outside && y > lastY);
      lastY = y;
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  update();
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', schedule);
})();
