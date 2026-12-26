import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { hash } from 'node:crypto';

const files = [
  'index.html', 'about/index.html', 'archives/index.html',
  'images/theme-hero.webp', 'images/theme-banner.webp', 'js/banner-slides.js',
  ...['mai.jpg', 'cats-ink.jpg', 'kosaki.jpg', 'lunch.jpg', 'duo.jpg', 'cats-dinner.jpg']
    .map(name => `images/banner/${name}`),
  'world/games/index.html', 'world/music/index.html',
  'message/index.html', 'recommendations/index.html',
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
    if (!existsSync(join('public', route)) || !readFileSync(join('source', route)).equals(readFileSync(join('public', route)))) {
      throw new Error(`Generated asset is stale: ${route}`);
    }
  }
}
const home = readFileSync('public/index.html', 'utf8');
const about = readFileSync('public/about/index.html', 'utf8');
const themeVersion = hash('sha256', readFileSync('public/css/theme-pink-ink.css')).slice(0, 12);
for (const html of [home, about]) {
  if (!html.includes(`/css/theme-pink-ink.css?v=${themeVersion}"`) ||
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
if (!home.includes('/world/games/') || !home.includes('/world/music/')) {
  throw new Error('World navigation links are missing.');
}
if (!home.includes('/message/') || !home.includes('/recommendations/')) {
  throw new Error('Community navigation links are missing.');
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
console.log('Static output checks passed.');
