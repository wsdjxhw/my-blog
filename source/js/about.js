(() => {
  const words = document.querySelector('.about-words');
  const knight = document.querySelector('.about-knight');
  const welcome = document.querySelector('.about-welcome');
  if (!words || !knight || !welcome || !knight.animate) return;

  const greeting = words.textContent;
  const letters = Array.from(greeting, char => {
    const letter = document.createElement('span');
    letter.textContent = char;
    return letter;
  });
  words.replaceChildren(...letters);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const last = letters.length - 1;
  const hops = last * 2;
  let paused = false;

  function setPlayback() {
    const action = paused ? '继续动画' : '暂停动画';
    welcome.title = action;
    welcome.setAttribute('aria-label', greeting + '，' + action);
    for (const animation of welcome.getAnimations({ subtree: true })) {
      if (paused) animation.pause();
      else animation.play();
    }
  }

  function updateMotion() {
    welcome.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
    if (last < 1) return;
    const gentle = reduced.matches;
    const duration = gentle ? 840 : 620;
    const loop = { duration: duration * hops, iterations: Infinity };

    // 每格和骑士等宽。用百分比定位，窗口缩放后仍能踩准字心。
    const path = [];
    for (let step = 0; step <= hops; step++) {
      const index = step <= last ? step : hops - step;
      const direction = step < last ? 1 : -1;
      const position = (time, facing) => ({
        offset: time / hops,
        transform: `translateX(${index * 100}%) scaleX(${facing})`
      });
      // 落地时转身，避免左右翻转的过渡把骑士压成一条线。
      if (step === last) path.push(position(step, 1));
      path.push(position(step, direction));
      if (step < hops) path.push(position(step + .16, direction));
    }
    knight.animate(path, loop);
    knight.animate([
      { offset: 0, translate: '0 0', scale: '1 1' },
      { offset: .09, translate: gentle ? '0 0' : '0 .12em', scale: gentle ? '1 1' : '1 .92' },
      { offset: .16, translate: '0 0', scale: '1 1', easing: 'ease-out' },
      { offset: .58, translate: gentle ? '0 -.55em' : '0 -1em', scale: '1 1', easing: 'ease-in' },
      { offset: 1, translate: '0 0', scale: '1 1' }
    ], { duration, iterations: Infinity });

    letters.forEach((letter, index) => {
      const landings = index === 0 || index === last ? [index] : [index, hops - index];
      const frames = landings.flatMap(step => [
        { offset: step / hops, transform: 'none', color: 'inherit' },
        { offset: (step + .09) / hops, transform: gentle ? 'none' : 'translateY(.12em)', color: 'var(--accent)' },
        { offset: (step + .28) / hops, transform: gentle ? 'none' : 'translateY(-.05em)', color: 'var(--accent)' },
        { offset: (step + .56) / hops, transform: 'none', color: 'inherit' }
      ]);
      letter.animate(frames, loop);
    });
    setPlayback();
  }

  welcome.addEventListener('click', () => {
    paused = !paused;
    setPlayback();
  });
  reduced.addEventListener('change', updateMotion);
  updateMotion();
})();
