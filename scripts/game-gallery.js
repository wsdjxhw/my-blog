'use strict';

const fs = require('node:fs');
const path = require('node:path');

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function directories(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isDirectory() && !entry.name.startsWith('.'))
    .map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
}

function files(directory, extensions) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true })
    .filter(entry => entry.isFile() && !entry.name.startsWith('.') && extensions.includes(path.extname(entry.name).toLowerCase()))
    .map(entry => entry.name).sort((a, b) => a.localeCompare(b, 'zh-CN', { numeric: true }));
}

function assetUrl(...parts) {
  const root = hexo.config.root.replace(/\/$/, '');
  return `${root}/media/games/${parts.map(encodeURIComponent).join('/')}`;
}

function readBilibili(filePath) {
  try {
    if (fs.statSync(filePath).size > 2048) throw new Error('文件过大');
    const value = fs.readFileSync(filePath, 'utf8').trim();
    if (/^BV[0-9A-Za-z]{10}$/.test(value)) return { bvid: value, page: 1 };
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) ||
        !['bilibili.com', 'www.bilibili.com', 'm.bilibili.com'].includes(url.hostname) ||
        url.username || url.password) throw new Error('网址无效');
    const match = /^\/video\/(BV[0-9A-Za-z]{10})\/?$/.exec(url.pathname);
    const part = url.searchParams.get('p') || '1';
    if (!match || !/^[1-9]\d{0,3}$/.test(part)) throw new Error('编号或分 P 无效');
    return { bvid: match[1], page: Number(part) };
  } catch (error) {
    hexo.log.warn('跳过 B 站视频文件 %s：%s', path.basename(filePath), error.message);
    return null;
  }
}

const imageTypes = ['.jpg', '.jpeg', '.png', '.webp', '.gif', '.avif'];

// 首页取影集中的第一张图片，优先加载缩略图。
hexo.extend.helper.register('gallery_postcard', () => {
  const base = path.join(hexo.source_dir, 'media', 'games');
  for (const game of directories(base)) {
    const [file] = files(path.join(base, game, 'images'), imageTypes);
    if (!file) continue;
    const info = hexo.locals.get('data')?.['game-gallery']?.[`${game}/images/${file}`];
    const folder = fs.existsSync(path.join(base, game, 'thumbs', file)) ? 'thumbs' : 'images';
    return { game, title: info?.title || path.parse(file).name, src: assetUrl(game, folder, file) };
  }
});

function renderGallery() {
  const base = path.join(hexo.source_dir, 'media', 'games');
  const metadata = hexo.locals.get('data')?.['game-gallery'] || {};
  const cards = [];
  const games = [];
  for (const game of directories(base)) {
    const folder = path.join(base, game);
    const thumbs = files(path.join(folder, 'thumbs'), imageTypes);
    const covers = files(path.join(folder, 'covers'), imageTypes);
    const artwork = files(folder, [...imageTypes, '.svg']);
    const icon = artwork.find(file => path.parse(file).name === 'icon');
    const banner = artwork.find(file => path.parse(file).name === 'banner');
    const images = files(path.join(folder, 'images'), imageTypes);
    const background = banner ? assetUrl(game, banner) : images[0] && assetUrl(game, 'images', images[0]);
    games.push({ game, icon, background });
    for (const kind of ['images', 'videos']) {
      const items = kind === 'images' ? images : files(path.join(folder, kind), ['.mp4', '.webm', '.bilibili']);
      for (const file of items) {
        const key = `${game}/${kind}/${file}`;
        const info = metadata[key] || {};
        const stem = path.parse(file).name;
        const title = escapeHtml(info.title || stem);
        const description = info.description ? `<p>${escapeHtml(info.description)}</p>` : '';
        const src = escapeHtml(assetUrl(game, kind, file));
        let media;
        if (kind === 'images') {
          const thumb = thumbs.includes(file) ? assetUrl(game, 'thumbs', file) : assetUrl(game, kind, file);
          media = `<button type="button" class="gallery-image" data-expand aria-label="查看图片 ${title}"><img src="${escapeHtml(thumb)}" data-original="${src}" alt="${title}" loading="lazy"></button>`;
        } else if (path.extname(file).toLowerCase() === '.bilibili') {
          const video = readBilibili(path.join(folder, kind, file));
          if (!video) continue;
          const cover = covers.find(name => path.parse(name).name === stem);
          const preview = cover
            ? '<img src="' + escapeHtml(assetUrl(game, 'covers', cover)) + '" data-no-lazyload loading="lazy" alt="">'
            : '';
          media = '<button type="button" class="gallery-bili" data-expand data-bvid="' + video.bvid +
            '" data-page="' + video.page + '" aria-label="播放 ' + title + '">' + preview +
            '<span class="gallery-bili__play"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="m8 5 12 7-12 7z"/></svg></span></button>';
        } else {
          const cover = covers.find(name => path.parse(name).name === stem);
          const poster = cover ? ` poster="${escapeHtml(assetUrl(game, 'covers', cover))}"` : '';
          media = `<video controls preload="none" playsinline src="${src}"${poster}></video><button type="button" class="gallery-expand" data-expand aria-label="放大播放 ${title}">⛶</button>`;
        }
        const badge = kind === 'images' && icon
          ? `<img src="${escapeHtml(assetUrl(game, icon))}" data-no-lazyload alt="">` : '';
        const caption = kind === 'images'
          ? `<span>${badge}${escapeHtml(game)}</span><h2>${title}</h2>${description}
             <button type="button" class="gallery-original" data-expand><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M10 4H4v16h16v-6M11 13 21 3h-7m7 0v7"/></svg>查看原图</button>`
          : `<h2>${title}</h2>${description}<span>${escapeHtml(game)}</span>`;
        cards.push(`<article class="gallery-card" data-game="${escapeHtml(game)}" data-kind="${kind}"><div class="gallery-media${kind === 'images' ? ' photo-tape' : ''}">${media}</div><div class="gallery-caption">${caption}</div></article>`);
      }
    }
  }
  const data = hexo.locals.get('data');
  const steam = hexo.env?.cmd === 'server' && process.env.BLOG_LIVE_RELOAD === '1'
    ? require('../tools/steam-preview.cjs').previewSteam(data?.steam)
    : data?.steam;
  const dashboard = steam ? hexo.render.renderSync({
    path: path.join(hexo.source_dir, '_partials/steam.ejs')
  }, {
    steam, albums: games, names: data['steam-games'] || {}, root: hexo.config.root
  }) : '';
  if (!games.length) return dashboard + '<p>暂无游戏图片或视频。</p>';
  const filters = games.map(({ game, icon, background }) => {
    const decoration = icon
      ? `<span class="gallery-filter-icon"><img src="${escapeHtml(assetUrl(game, icon))}" data-no-lazyload alt=""></span>`
      : '';
    const bannerAttr = background ? ` data-banner="${escapeHtml(background)}"` : '';
    return `<button type="button" data-filter="${escapeHtml(game)}"${bannerAttr} aria-pressed="false">${decoration}${escapeHtml(game)}</button>`;
  }).join('');
  const script = `${hexo.config.root.replace(/\/$/, '')}/js/game-gallery.js`;
  return `<div class="game-gallery">${dashboard}
    <div class="gallery-filters" aria-label="按游戏筛选"><button type="button" data-filter="" aria-pressed="true">全部</button>${filters}</div>
    <div class="gallery-grid">${cards.join('')}</div><p class="gallery-empty"${cards.length ? ' hidden' : ''}>暂无游戏图片或视频。</p><dialog class="gallery-dialog" aria-label="放大查看"><button type="button" class="gallery-close" aria-label="关闭">×</button><div class="gallery-view"></div><div class="gallery-controls"><button type="button" data-step="-1">上一张</button><button type="button" data-step="1">下一张</button></div></dialog></div><script defer src="${escapeHtml(script)}"></script>`;
}

hexo.extend.filter.register('template_locals', locals => {
  if (locals.page?.game_gallery) locals.page.content = renderGallery();
  return locals;
});
