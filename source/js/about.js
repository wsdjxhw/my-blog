(() => {
  const words = document.querySelector('.about-words');
  const knight = document.querySelector('.about-knight');
  const welcome = document.querySelector('.about-welcome');
  const nail = knight?.querySelector('.about-nail');
  const arc = knight?.querySelector('.about-arc');
  const impact = knight?.querySelector('.about-impact');
  if (!words || !knight || !welcome || !nail || !arc || !impact || !knight.animate) return;

  const greeting = words.textContent;
  const letters = Array.from(greeting, char => {
    const letter = document.createElement('span');
    letter.textContent = char;
    return letter;
  });
  words.replaceChildren(...letters);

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
    welcome.disabled = window.blogMotion.off;
    if (window.blogMotion.off) {
      welcome.removeAttribute('title');
      welcome.setAttribute('aria-label', greeting);
      return;
    }
    if (last < 1) return;
    const gentle = window.blogMotion.reduced;
    const duration = gentle ? 900 : 660;
    const strike = { duration, iterations: Infinity };
    const loop = { duration: duration * hops, iterations: Infinity };

    // 刀尖击中时停在字心，收刀后再向下一格移动。
    const path = [];
    for (let step = 0; step <= hops; step++) {
      const index = step <= last ? step : hops - step;
      const direction = step < last ? 1 : -1;
      const position = (time, facing) => ({
        offset: time / hops,
        transform: `translateX(${index * 100}%) scaleX(${facing})`
      });
      path.push(position(step, step === 0 || step > last ? -1 : 1));
      if (step === hops) break;
      if (step === 0 || step === last) path.push(position(step + .16, -direction));
      path.push(position(step + .16, direction));
    }
    knight.animate(path, loop);
    // 骨钉绕手心旋转 102 度后，尖端位于 (40, 94)，比脚底低约 .47em。
    const contact = '0 -.44em';
    knight.animate([
      { offset: 0, translate: contact },
      { offset: .065, translate: gentle ? contact : '0 -.34em', easing: 'cubic-bezier(.2,.65,.55,1)' },
      { offset: .5, translate: gentle ? '0 -.95em' : '0 -1.48em', easing: 'cubic-bezier(.45,0,.8,.35)' },
      { offset: 1, translate: contact }
    ], strike);
    nail.animate([
      { offset: 0, transform: 'rotate(102deg)' },
      { offset: .07, transform: 'rotate(102deg)' },
      { offset: .36, transform: 'rotate(-30deg)', easing: 'ease-out' },
      { offset: .74, transform: gentle ? 'rotate(-30deg)' : 'rotate(-58deg)', easing: 'ease-in' },
      { offset: 1, transform: 'rotate(102deg)' }
    ], strike);
    if (!gentle) {
      arc.animate([
        { offset: 0, opacity: 1, transform: 'rotate(0deg)' },
        { offset: .13, opacity: 0, transform: 'rotate(26deg)' },
        { offset: .86, opacity: 0, transform: 'rotate(-65deg)' },
        { offset: 1, opacity: 1, transform: 'rotate(0deg)' }
      ], strike);
      impact.animate([
        { offset: 0, opacity: 0, transform: 'scale(.3)' },
        { offset: .045, opacity: 1, transform: 'scale(1)' },
        { offset: .16, opacity: 0, transform: 'scale(1.4)' },
        { offset: 1, opacity: 0, transform: 'scale(.3)' }
      ], strike);
    }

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
  document.addEventListener('blog:motion-change', updateMotion);
  updateMotion();
})();
