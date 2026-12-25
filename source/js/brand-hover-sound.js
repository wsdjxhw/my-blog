/* 字标悬停音效。浏览器首次交互后允许播放声音。 */
(() => {
  const script = document.currentScript;
  if (!script) return;
  const url = new URL('../audio/brand-hover.wav', script.src);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  const brands = document.querySelectorAll('#navbar .navbar-brand, #banner #subtitle.is-brand-typing');
  if (!AudioContextClass || !brands.length) return;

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

  document.addEventListener('pointerdown', onGesture, { passive: true });
  document.addEventListener('keydown', onGesture);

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
        playing = source;
        source.start();
      }).catch(() => {});
    });
    brand.addEventListener('pointerleave', () => {
      if (hovered === brand) hovered = null;
    });
  });
})();
