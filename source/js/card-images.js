// 卡面插画由 CSS 提供，正文或 README 图片解码成功后才盖在插画上。
(() => {
  for (const image of document.querySelectorAll('img[data-card-image]')) {
    function show() {
      if (image.naturalWidth > 1 && image.naturalHeight > 1) {
        image.classList.add('is-ready');
      }
    }
    if (image.complete) show();
    else image.addEventListener('load', show, { once: true });
  }
})();
