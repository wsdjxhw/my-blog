// 卡面插画由 CSS 提供，正文或 README 图片加载成功后才盖在插画上。
(() => {
  for (const image of document.querySelectorAll('img[data-card-image]')) {
    function show() {
      const { naturalWidth: width, naturalHeight: height } = image;
      if (width <= 1 || height <= 1) return;
      image.classList.toggle('is-wide', width >= 2 * height);
      image.classList.add('is-ready');
    }
    if (image.complete) show();
    else image.addEventListener('load', show, { once: true });
  }
})();
