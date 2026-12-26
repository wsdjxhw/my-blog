(() => {
  const panel = document.querySelector('.reading');
  const article = document.querySelector('.post-content > .markdown-body');
  if (!panel || !article) return;
  const bath = panel.querySelector('.reading-bath');
  const nav = panel.querySelector('nav');
  const toggle = panel.querySelector('button');
  const list = nav?.querySelector('ol');
  const tree = nav?.querySelector('.reading-tree');
  const scroller = nav?.querySelector('.reading-scroll');
  const course = nav?.querySelector('#water-course');
  const levelButton = nav?.querySelector('.reading-level');
  const drop = nav?.querySelector('.reading-drop');
  const compact = matchMedia('(max-width: 991px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function buildContents() {
    if (!list) return [];
    const title = document.querySelector('#seo-header')?.textContent.trim();
    const headings = Array.from(article.querySelectorAll('h1,h2,h3,h4,h5,h6'), node => ({
      node, level: Number(node.tagName[1]), text: node.textContent.trim()
    })).filter(h => h.text && h.text !== '目录' && h.text !== title && h.node.id);
    if (!headings.length) return [];

    // 迁移文章常用唯一的 h2 当全文标题，实际章节从 h3 开始。
    const rest = headings.slice(1);
    const nextLevel = Math.min(...rest.map(h => h.level));
    if (headings[0].level < nextLevel && rest.filter(h => h.level === nextLevel).length > 1) {
      headings.shift();
    }
    const level = Math.min(...headings.map(h => h.level));

    let section;
    let numbers = [];
    for (const h of headings) {
      const item = document.createElement('li');
      h.link = document.createElement('a');
      h.link.href = '#' + encodeURIComponent(h.node.id);
      item.append(h.link);
      if (h.level === level || !section) {
        list.append(item);
        section = item;
        numbers = [list.children.length];
      } else {
        if (section.children.length === 1) section.append(document.createElement('ol'));
        section.lastElementChild.append(item);
        const depth = Math.min(h.level - level, numbers.length, 2);
        numbers = numbers.slice(0, depth + 1);
        numbers[depth] = (numbers[depth] || 0) + 1;
        if (depth > 1) item.className = 'reading-deeper';
      }
      const index = document.createElement('small');
      index.textContent = numbers.join('.').padStart(2, '0');
      const label = document.createElement('span');
      // 仅处理目录文案，保留正文锚点和「409 冲突」等有含义的数字。
      label.textContent = h.text.replace(/^(?:[一二三四五六七八九十百]+[、.．]|[（(]\d+[）)]|\d+(?:\.\d+)+\s*|\d{1,2}[.、．)]|\d\s+)\s*/, '') || h.text;
      h.link.append(index, label);
      h.section = section;
    }
    return headings;
  }

  const headings = buildContents();
  let current;
  let routeLength = 0;

  // 只在目录展开、换行或尺寸变化时重画。每个拐弯由两段四分之一圆组成。
  function drawRoute() {
    if (!headings.length || nav.hidden) return;
    const outlet = 31;
    let x = 34;
    let path = `M${x} ${outlet}`;
    let extra = 0;
    function turn(next, y) {
      if (next === x) return;
      const sign = Math.sign(next - x);
      const r = Math.min(10, Math.abs(next - x) / 2);
      const arc = sign > 0 ? 0 : 1;
      path += `V${y - r}a${r} ${r} 0 0 ${arc} ${sign * r} ${r}H${next - sign * r}a${r} ${r} 0 0 ${1 - arc} ${sign * r} ${r}`;
      extra += Math.abs(next - x) + (Math.PI - 4) * r;
      x = next;
    }
    for (const h of headings) {
      if (!h.link.offsetHeight) continue;
      turn(h.link.offsetLeft - 12, h.link.offsetTop);
      h.distance = h.link.offsetTop + 17 - outlet + extra;
    }
    const end = tree.offsetHeight - 56;
    turn(34, end - 13);
    path += 'V' + end;
    routeLength = end - outlet + extra;
    course.setAttribute('d', path);
    drop.style.offsetPath = `path("${path}")`;
  }

  function moveWater(y, end) {
    if (!headings.length || nav.hidden) return;
    const next = headings.find(h => h.start > y && (h.section === current?.section || h.link.parentNode === h.section));
    const from = current?.distance ?? 9;
    const to = next?.distance ?? routeLength;
    const start = current?.start ?? 0;
    const finish = Math.min(end, next?.start ?? end);
    const fraction = Math.min(1, Math.max(0, (y - start) / Math.max(1, finish - start)));
    const distance = y >= end ? routeLength : from + (to - from) * fraction;
    course.parentNode.style.setProperty('--stream', distance + ' ' + routeLength);
    // 反光随正文滚动向下移动，停下阅读时不循环播放。
    if (!reduced.matches) course.parentNode.style.setProperty('--ripple', -y / 4);
    drop.style.offsetDistance = distance + 'px';
    if (y >= end && lastPercent !== 100) scroller.scrollTop = scroller.scrollHeight;
  }

  function followHeading() {
    if (nav.hidden) return;
    if (lastPercent === 100 && current === headings.at(-1)) {
      scroller.scrollTop = scroller.scrollHeight;
      return;
    }
    if (!current) {
      scroller.scrollTop = 0;
      return;
    }
    const box = scroller.getBoundingClientRect();
    const link = current.link.getBoundingClientRect();
    if (link.top < box.top || link.bottom > box.bottom) {
      scroller.scrollTop += link.top - box.top - box.height / 3;
    }
  }

  function setMenu(open) {
    toggle.hidden = !compact.matches;
    toggle.setAttribute('aria-expanded', String(open));
    nav.hidden = compact.matches && !open;
    if (nav.hidden) panel.insertBefore(bath, nav);
    else tree.prepend(bath);
    refresh();
    followHeading();
  }

  let frame = 0;
  let finishTimer = 0;
  let lastPercent = -1;
  let measure = true;
  panel.hidden = false;
  if (headings.length) {
    setMenu(false);
    compact.addEventListener('change', () => setMenu(false));
    toggle.addEventListener('click', () => setMenu(nav.hidden));
    levelButton.addEventListener('click', followHeading);
    new ResizeObserver(refresh).observe(tree);
    document.addEventListener('click', event => {
      if (compact.matches && !nav.hidden && !toggle.contains(event.target) &&
          (!nav.contains(event.target) || event.target.closest('a'))) setMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && compact.matches && !nav.hidden) {
        setMenu(false);
        toggle.focus();
      }
    });
  }

  let washed = false;

  function update() {
    frame = 0;
    const y = Math.max(0, window.scrollY);
    const height = window.visualViewport?.height || window.innerHeight;
    if (measure) {
      // Fluid 的标题盒子比实际文字高出 5rem。
      for (const h of headings) h.start = h.node.getBoundingClientRect().top + y - Math.min(56, height * .15);
    }
    const bottom = article.getBoundingClientRect().bottom + y;
    const root = document.scrollingElement;
    const limit = root.scrollHeight - root.clientHeight;
    // 手机上正文末尾完整露出就算读完。滚动高度取整时，页底可能相差一两个像素。
    const target = compact.matches
      ? bottom - height + 24
      : Math.max(bottom - height * .82, (headings.at(-1)?.start ?? 0) + 80);
    const end = Math.max(1, Math.min(limit - 2, Math.max(height * .24, target)));
    const progress = Math.min(1, y / end);
    const percent = Math.floor(progress * 100);
    const active = headings.findLast(h => h.start <= y || y >= limit - 2);
    if (active !== current) {
      current?.link.removeAttribute('aria-current');
      if (current?.section !== active?.section) {
        current?.section.classList.remove('reading-current');
        active?.section.classList.add('reading-current');
        measure = true;
      }
      active?.link.setAttribute('aria-current', 'location');
      for (const h of headings) h.link.classList.toggle('is-read', h.start < (active?.start ?? 0));
      current = active;
      followHeading();
    }
    if (measure) drawRoute();
    measure = false;
    if (nav && !nav.hidden) moveWater(y, end);
    else bath.style.setProperty('--read', progress);
    if (lastPercent !== percent) {
      bath.setAttribute('aria-valuenow', percent);
      if (levelButton) {
        levelButton.querySelector('span').textContent = percent + '%';
        // 水面位于 48 × 56 的 SVG 内第 4 行，圆形视窗高 48。
        levelButton.style.setProperty('--level', (44 - 48 * progress) / 56 * 100 + '%');
      }
      lastPercent = percent;
    }
    // 图片懒加载会推后文末，等正文高度稳定后再冲洗。
    if (progress < 1 || document.hidden) {
      clearTimeout(finishTimer);
      finishTimer = 0;
    } else if (!washed && !finishTimer) {
      finishTimer = setTimeout(() => {
        washed = true;
        bath.classList.add('is-washed');
        document.dispatchEvent(new CustomEvent('blog:reading-complete', {
          detail: { delay: reduced.matches ? 0 : .42 }
        }));
      }, 240);
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function refresh() {
    clearTimeout(finishTimer);
    finishTimer = 0;
    measure = true;
    schedule();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', refresh);
  window.visualViewport?.addEventListener('resize', refresh);
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', refresh);
  new ResizeObserver(refresh).observe(article);
  update();
})();
