import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';
import { unescapeHTML } from 'hexo-util';

const files = [
  'index.html', 'about/index.html', 'archives/index.html',
  'origin/index.html', 'images/origin-icon.svg', 'js/origin/marked.min.js', 'js/origin/purify.min.js',
  'images/theme-hero.webp', 'images/theme-banner.webp', 'js/banner-slides.js',
  ...['mai.jpg', 'cats-ink.jpg', 'kosaki.jpg', 'lunch.jpg', 'duo.jpg', 'cats-dinner.jpg',
    'rooftop.webp', 'neon.webp', 'meadow.webp', 'violet.webp', 'hydrangeas.webp',
    'sakura.webp', 'seagulls.webp', 'rain.webp', 'lantern.webp', 'peninsula.webp', 'frost.webp',
    'idv-fireworks.webp', 'naruto-beasts.webp', 'naruto-itachi.webp', 'endfield-squad.webp', 'endfield-grass.webp']
    .map(name => `images/banner/${name}`),
  'world/games/index.html', 'world/music/index.html',
  'world/anime/index.html', 'world/books/index.html',
  'message/index.html', 'recommendations/index.html', 'projects/index.html',
  'css/home.css', 'css/recommendations.css', 'js/card-images.js',
  'images/cards/coast.webp', 'images/cards/comics.webp', 'images/cards/brush.svg', 'images/cards/spark.svg',
  'images/projects-icon.svg', 'images/project-ledger.svg', 'images/project-blog.svg',
  'message/write/index.html', 'message/comments.json', 'css/message-board.css', 'js/message-board.js',
  'categories/index.html', 'tags/index.html', 'css/custom.css',
  'js/bilibili-embed.js', 'css/bilibili-embed.css', 'js/game-gallery.js',
  'atom.xml', 'sitemap.xml', 'local-search.xml'
];
const missing = files.filter(file => !existsSync(join('public', file)));
if (missing.length) throw new Error(`Missing output: ${missing.join(', ')}`);
for (const directory of ['css', 'js']) {
  for (const entry of readdirSync(join('source', directory), { withFileTypes: true })) {
    if (!entry.isFile() || !/\.(css|js)$/.test(entry.name)) continue;
    const route = join(directory, entry.name);
    // Hexo 渲染文本时会把 Windows 换行转换为 LF。
    const source = readFileSync(join('source', route), 'utf8').replace(/\r\n/g, '\n');
    if (!existsSync(join('public', route)) || source !== readFileSync(join('public', route), 'utf8').replace(/\r\n/g, '\n')) {
      throw new Error(`Generated asset is stale: ${route}`);
    }
  }
}
const home = readFileSync('public/index.html', 'utf8');
const about = readFileSync('public/about/index.html', 'utf8');
const categories = readFileSync('public/categories/index.html', 'utf8');
const archive = readFileSync('public/archives/index.html', 'utf8');
const mapLinks = new Set([...categories.matchAll(/class="map-post" href="([^"]+)"/g)].map(match => unescapeHTML(match[1])));
const archiveLinks = [...archive.matchAll(/<a href="([^"]+)" class="[^"]*\barchive-entry\b/g)].map(match => unescapeHTML(match[1]));
if (!categories.includes('class="learning-map"') || !categories.includes('/css/learning-map.css') ||
    !categories.includes('class="category-list"') || mapLinks.size !== archiveLinks.length ||
    archiveLinks.some(link => !mapLinks.has(link))) {
  throw new Error('分类页缺少学习地图、原分类列表，或地图和归档的文章链接不一致。');
}
const themeVersion = hash('sha256', readFileSync('public/css/theme-pink-ink.css')).slice(0, 12);
const slidesVersion = hash('sha256', readFileSync('public/js/banner-slides.js', 'utf8').replace(/\r\n/g, '\n')).slice(0, 12);
for (const html of [home, about]) {
  if (!html.includes(`/css/theme-pink-ink.css?v=${themeVersion}"`) ||
      !html.includes(`/js/banner-slides.js?v=${slidesVersion}"`) ||
      !/<div class="banner-sea"[^>]*\shidden\b/.test(html)) {
    throw new Error('横幅样式版本不匹配，或缺少样式加载前的隐藏保护。');
  }
}
if (!home.includes('class="motion-settings"') || about.includes('class="motion-settings"') ||
    !home.includes('/js/motion-settings.js') || !about.includes('/js/motion-settings.js')) {
  throw new Error('动效设置入口或全站脚本缺失。');
}
if (existsSync('public/__banner-preview') || home.includes('id="banner-preview"') || home.includes('/__banner-preview/')) {
  throw new Error('正式构建包含本机预览横幅。');
}
if (!home.includes('/js/banner-slides.js') || !home.includes('theme-hero.webp') ||
    !readFileSync('public/world/games/index.html', 'utf8').includes('theme-banner.svg')) {
  throw new Error('首页轮播或游戏专属横幅配置异常。');
}
if (!home.includes('custom.css') || !home.includes('/about/')) {
  throw new Error('Homepage about link or custom stylesheet is missing.');
}
const sections = [...home.matchAll(/<section class="digest-(\w+)"/g)].map(match => match[1]);
if (sections.join(',') !== 'recent,now,world,works,note' || !home.includes('class="home-tagline"') ||
    (home.match(/class="digest-post"/g) || []).length !== 3 ||
    (home.match(/<img src="\/images\/project-/g) || []).length !== 3 ||
    !home.includes('class="digest-all" href="/archives/"') || !home.includes('>RSS</a>')) {
  throw new Error('首页分区、文章、作品或订阅入口异常。');
}
const [desktopNav, mobileNav] = home.split('id="mobile-grid-menu"');
if (!desktopNav.includes('href="/origin/"') || !mobileNav?.split('</header>')[0].includes('href="/origin/"')) {
  throw new Error('起源之地导航入口缺失。');
}
for (const section of ['games', 'music', 'anime', 'books']) {
  const link = `href="/world/${section}/"`;
  if (!desktopNav.includes(link) || !mobileNav?.split('</header>')[0].includes(link)) {
    throw new Error(`精神世界导航入口缺失 ${section}`);
  }
}
for (const section of ['anime', 'books']) {
  const html = readFileSync(`public/world/${section}/index.html`, 'utf8');
  if (!html.includes('class="collection-open"') || !html.includes('class="collection-detail"') ||
      !html.includes('class="collection-close"') || !html.includes('/js/collection.js') ||
      !html.includes('/css/collection.css')) {
    throw new Error(`精神世界页面内容缺失 ${section}`);
  }
  for (const [, path] of html.matchAll(/(?:src="|background-image:url\(')\/(images\/[^"']+)/g)) {
    if (!existsSync(join('public', path))) throw new Error(`图片缺失 ${path}`);
  }
}
if (!home.includes('/message/') || !home.includes('/recommendations/')) {
  throw new Error('Community navigation links are missing.');
}
const projects = readFileSync('public/projects/index.html', 'utf8');
if (!home.includes('class="nav-link" href="/projects/"') ||
    !home.split('id="mobile-grid-menu"')[1]?.includes('href="/projects/"') ||
    !projects.includes('/css/projects.css') || !projects.includes('github.com/wsdjxhw/QingLedger') ||
    !projects.includes('github.com/wsdjxhw/my-blog') || !projects.includes('/js/recommendations.js') ||
    !projects.includes('data-category="Skills"') || !projects.includes('github.com/wsdjxhw/daily-worklog') ||
    !projects.includes('github.com/wsdjxhw/oss-project-skill')) {
  throw new Error('个人项目导航或项目卡片缺失。');
}
for (const [, icon] of projects.matchAll(/<img src="\/(images\/project-[^"]+)"/g)) {
  if (!existsSync(join('public', icon))) throw new Error(`项目图标缺失 ${icon}`);
}
const board = readFileSync('public/message/index.html', 'utf8');
const recommendations = readFileSync('public/recommendations/index.html', 'utf8');
const compose = readFileSync('public/message/write/index.html', 'utf8');
const snapshot = JSON.parse(readFileSync('public/message/comments.json', 'utf8'));
if (!Array.isArray(snapshot.comments) || !board.includes(`data-repository="${snapshot.repository}"`) ||
    !board.includes(`data-issue="${snapshot.issue}"`)) {
  throw new Error('留言快照与页面配置不一致。');
}
if (!board.includes('community-board__list') || !compose.includes('utteranc.es/client.js') ||
    !compose.includes('issue-number="1"') || compose.includes('community-board__composer') || !recommendations.includes('github.com/lucide-icons/lucide')) {
  throw new Error('Community page content is missing.');
}
if (!recommendations.includes('<a class="recommendation-card ') || recommendations.includes('<article class="recommendation-card"')) {
  throw new Error('Recommendation cards use outdated markup.');
}
if (!recommendations.includes('recommendation-card__tags') || !recommendations.includes('recommendation-card__meta')) {
  throw new Error('Recommendation card details are missing.');
}
execFileSync(process.execPath, ['--test', 'tools/test-game-bilibili.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--test', 'tools/test-banner-slides.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--test', 'tools/test-motion-settings.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--test', 'tools/test-music-player.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--test', 'tools/test-origin.cjs'], { stdio: 'inherit' });
execFileSync(process.execPath, ['--test', 'tools/test-home-images.cjs', 'tools/test-recommendation-images.mjs'], { stdio: 'inherit' });
console.log('Static output checks passed.');
