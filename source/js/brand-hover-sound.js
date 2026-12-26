/* 字标悬停和阅读完成共用一份音效。 */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const url = new URL('../audio/brand-hover.wav', script.src);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const brands = document.querySelectorAll('#navbar .navbar-brand');
  if (!AudioContextClass) return;

  let context;
  let bufferPromise;
  let playing;
  let hovered;
  let lastPlayed = -Infinity;

  function unlock() {
    if (!context) context = new AudioContextClass();
    return context.state === 'suspended' ? context.resume() : Promise.resolve();
  }

  function loadBuffer() {
    if (!bufferPromise) {
      bufferPromise = fetch(url)
        .then(response => response.ok ? response.arrayBuffer() : null)
        .then(bytes => bytes ? context.decodeAudioData(bytes) : null)
        .catch(() => null);
    }
    return bufferPromise;
  }

  function onGesture() {
    unlock().catch(() => {});
  }

  function play(buffer, when = 0) {
    const source = context.createBufferSource();
    const gain = context.createGain();
    gain.gain.value = 0.45;
    source.buffer = buffer;
    source.connect(gain).connect(context.destination);
    source.onended = () => {
      source.disconnect();
      gain.disconnect();
      if (playing === source) playing = null;
    };
    source.start(when);
    return source;
  }

  document.addEventListener('pointerdown', onGesture, { passive: true });
  document.addEventListener('touchend', onGesture, { passive: true });
  document.addEventListener('keydown', onGesture);

  document.addEventListener('blog:reading-complete', event => {
    if (document.hidden) return;
    onGesture();
    const when = context.currentTime + event.detail.delay;
    loadBuffer().then(buffer => {
      // 若浏览器仍禁止播放，跳过本次音效，不在下次点击时补播。
      if (buffer && context.state === 'running' && !document.hidden) play(buffer, when);
    });
  }, { once: true });

  brands.forEach(brand => {
    brand.addEventListener('pointerenter', event => {
      if (event.pointerType !== 'mouse' && event.pointerType !== 'pen') return;
      hovered = brand;
      if (!context && !navigator.userActivation?.hasBeenActive) return;
      if (performance.now() - lastPlayed < 300) return;

      Promise.all([unlock(), loadBuffer()]).then(([, buffer]) => {
        if (!buffer || hovered !== brand || context.state !== 'running' || document.hidden) return;
        const now = performance.now();
        if (now - lastPlayed < 300) return;
        lastPlayed = now;
        if (playing) {
          playing.stop();
        }
        playing = play(buffer);
      }).catch(() => {});
    });
    brand.addEventListener('pointerleave', () => {
      if (hovered === brand) hovered = null;
    });
  });
})();
