'use strict';

const { escapeHTML, url_for } = require('hexo-util');

hexo.extend.helper.register('archive_timeline', function (posts) {
  const url = path => escapeHTML(url_for.call(this, path));
  const groups = new Map();
  posts.each(post => {
    const year = post.date.format('YYYY');
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(post);
  });
  if (!groups.size) return '';

  const years = [...groups.keys()];
  const range = years.length === 1 ? years[0] : years[years.length - 1] + '–' + years[0];
  const peak = Math.max(1, ...years.flatMap(year => {
    const counts = Array(12).fill(0);
    groups.get(year).forEach(post => counts[Number(post.date.format('MM')) - 1]++);
    return counts;
  }));
  const calendar = years.map(year => {
    const counts = Array(12).fill(0);
    groups.get(year).forEach(post => counts[Number(post.date.format('MM')) - 1]++);
    return `<div class="archive-calendar-column"><span class="archive-calendar-year">${year}</span>${counts.map((count, month) => {
      const label = `${year} 年 ${month + 1} 月，${count} 篇文章`;
      const level = count ? Math.ceil(count / peak * 4) : 0;
      return count
        ? `<a class="archive-cell level-${level}" href="#archive-${year}-${month + 1}" aria-label="${label}" title="${label}"></a>`
        : `<span class="archive-cell" title="${label}"></span>`;
    }).join('')}</div>`;
  }).join('');
  const sections = years.map(year => {
    const entries = groups.get(year);
    const seen = new Set();
    const rows = entries.map(post => {
      const month = Number(post.date.format('MM'));
      const id = seen.has(month) ? '' : ` id="archive-${year}-${month}"`;
      seen.add(month);
      const category = post.categories.first()?.name || '';
      return `<a href="${url(post.path)}" class="list-group-item list-group-item-action archive-entry">
        <time${id} datetime="${post.date.format('YYYY-MM-DD')}">${post.date.format('MM-DD')}</time>
        <div class="list-group-item-title">${escapeHTML(post.title)}</div>
        <span class="archive-category">${escapeHTML(category)}</span>
      </a>`;
    }).join('');
    return `<section class="archive-year"><div class="archive-year-heading">
      <h2>${year}</h2><span>${entries.length} 篇</span></div>${rows}</section>`;
  }).join('');
  return `<div class="archive-timeline">
    <div class="archive-layout">
    <div class="archive-sections">
      <div class="archive-overview"><strong>${posts.length}</strong> 篇文章 <span>${range}</span></div>
      ${sections}
    </div>
    <section class="archive-calendar" aria-label="写作日历">
      <div class="archive-calendar-heading"><h2>写作日历</h2><div class="archive-legend" aria-label="颜色越深，文章越多">少 <i></i><i class="level-1"></i><i class="level-2"></i><i class="level-3"></i><i class="level-4"></i> 多</div></div>
      <div class="archive-calendar-grid">
        <div class="archive-calendar-labels"><span></span>${Array.from({ length: 12 }, (_, i) => `<span>${i + 1} 月</span>`).join('')}</div>
        ${calendar}
      </div>
    </section>
    </div>
  </div>`;
});

hexo.extend.filter.register('after_render:html', (html, { page }) => {
  if (page?.layout !== 'archive') return html;
  const timeline = hexo.extend.helper.get('archive_timeline').call(hexo, page.posts);
  const list = /<div class="list-group">[\s\S]*?<\/a>\s*<\/div>/;
  if (!list.test(html)) return html;
  const css = url_for.call(hexo, 'css/archive-timeline.css');
  return html.replace(list, timeline)
    .replace('</head>', `<link rel="stylesheet" href="${escapeHTML(css)}"></head>`);
});
