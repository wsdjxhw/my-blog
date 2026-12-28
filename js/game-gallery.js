(() => {
  const gallery = document.querySelector('.game-gallery');
  if (!gallery) return;
  const cards = [...gallery.querySelectorAll('.gallery-card')];
  const dialog = gallery.querySelector('.gallery-dialog');
  const view = dialog.querySelector('.gallery-view');
  const controls = dialog.querySelector('.gallery-controls');
  const banner = document.querySelector('#banner');
  let activeBanner;
  let pendingBanner;
  let activeCard;
  let modalVideo;

  gallery.querySelectorAll('[data-steam-image]').forEach(image => {
    const hide = () => { image.hidden = true; };
    image.addEventListener('error', hide, { once: true });
    if (image.complete && !image.naturalWidth) hide();
  });

  async function switchBanner(src) {
    if (!banner) return;
    const image = src ? new Image() : null;
    pendingBanner = image;
    if (image) {
      image.className = 'gallery-banner';
      image.alt = '';
      image.src = src;
      try {
        await image.decode();
      } catch {
        if (pendingBanner === image) switchBanner();
        return;
      }
      // 连续切换时，只显示最后一次选中的游戏。
      if (pendingBanner !== image) return;
      if (activeBanner) activeBanner.after(image);
      else banner.prepend(image);
    }

    const previous = activeBanner;
    activeBanner = image;
    const layer = image || previous;
    if (layer && !window.blogMotion.reduced) {
      const fade = image
        ? layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250, easing: 'ease-out' })
        : layer.animate([{ opacity: getComputedStyle(layer).opacity }, { opacity: 0 }], { duration: 200, easing: 'ease-in' });
      try { await fade.finished; } catch {}
    }
    previous?.remove();
  }

  function showImage(card) {
    activeCard = card;
    const thumbnail = card.querySelector('img');
    const image = document.createElement('img');
    image.src = thumbnail.dataset.original;
    image.alt = thumbnail.alt;
    view.replaceChildren(image);
    controls.hidden = cards.filter(item => !item.hidden && item.dataset.kind === 'images').length < 2;
  }

  function stepImage(direction) {
    const images = cards.filter(card => !card.hidden && card.dataset.kind === 'images');
    const index = images.indexOf(activeCard);
    if (index !== -1) showImage(images[(index + direction + images.length) % images.length]);
  }

  function openCard(card) {
    activeCard = card;
    controls.hidden = true;
    if (card.dataset.kind === 'images') {
      showImage(card);
    } else if (card.querySelector('[data-bvid]')) {
      gallery.querySelectorAll('video').forEach(video => video.pause());
      const remote = card.querySelector('[data-bvid]');
      const bvid = remote.dataset.bvid;
      const page = Number(remote.dataset.page);
      const player = document.createElement('div');
      player.className = 'bili-embed';
      view.replaceChildren(player);
      dialog.showModal();
      if (!window.blogBilibili?.mount(player, bvid, page, 'gallery')) {
        const link = document.createElement('a');
        link.href = 'https://www.bilibili.com/video/' + bvid + '/?p=' + page;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = '在 B 站打开';
        player.replaceChildren(link);
      }
      return;
    } else {
      const video = card.querySelector('video');
      video.pause();
      modalVideo = document.createElement('video');
      modalVideo.controls = true;
      modalVideo.playsInline = true;
      modalVideo.src = video.currentSrc || video.src;
      const position = video.currentTime;
      modalVideo.addEventListener('loadedmetadata', () => {
        if (position) modalVideo.currentTime = position;
      }, { once: true });
      view.replaceChildren(modalVideo);
    }
    dialog.showModal();
    if (modalVideo) modalVideo.play().catch(() => {});
  }

  gallery.addEventListener('click', event => {
    const album = event.target.closest('[data-album]')?.dataset.album;
    if (album && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      const button = [...gallery.querySelectorAll('[data-filter]')].find(item => item.dataset.filter === album);
      if (button) {
        event.preventDefault();
        button.click();
        button.focus({ preventScroll: true });
        gallery.querySelector('#game-albums').scrollIntoView();
        return;
      }
    }
    const filter = event.target.closest('[data-filter]');
    if (filter) {
      if (filter.getAttribute('aria-pressed') === 'true') return;
      const game = filter.dataset.filter;
      switchBanner(filter.dataset.banner);
      gallery.querySelectorAll('[data-album-detail]').forEach(item => {
        item.hidden = item.dataset.albumDetail !== game;
      });
      gallery.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button === filter)));
      cards.forEach(card => {
        card.hidden = !!game && card.dataset.game !== game;
        if (card.hidden) card.querySelector('video')?.pause();
      });
      gallery.querySelector('.gallery-empty').hidden = cards.some(card => !card.hidden);
      return;
    }
    const expand = event.target.closest('[data-expand]');
    if (expand) openCard(expand.closest('.gallery-card'));
    if (event.target.closest('.gallery-close')) dialog.close();
    const step = event.target.closest('[data-step]');
    if (step) stepImage(Number(step.dataset.step));
    if (event.target === dialog) dialog.close();
  });

  gallery.addEventListener('play', event => {
    if (event.target.tagName !== 'VIDEO') return;
    gallery.querySelectorAll('video').forEach(video => {
      if (video !== event.target) video.pause();
    });
  }, true);

  dialog.addEventListener('keydown', event => {
    if (activeCard?.dataset.kind !== 'images') return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      stepImage(event.key === 'ArrowLeft' ? -1 : 1);
    }
  });

  dialog.addEventListener('close', () => {
    if (modalVideo) {
      const video = activeCard?.querySelector('video');
      if (video && modalVideo.readyState >= 1) video.currentTime = modalVideo.currentTime;
      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modalVideo.load();
      modalVideo = undefined;
    }
    view.replaceChildren();
    activeCard = undefined;
  });
})();
