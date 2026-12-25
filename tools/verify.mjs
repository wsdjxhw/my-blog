import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const files = [
  'index.html', 'about/index.html', 'archives/index.html',
  'world/games/index.html', 'world/music/index.html',
  'categories/index.html', 'tags/index.html', 'css/custom.css',
  'js/bilibili-embed.js', 'css/bilibili-embed.css', 'js/game-gallery.js',
  'atom.xml', 'sitemap.xml', 'local-search.xml'
];
const missing = files.filter(file => !existsSync(join('public', file)));
if (missing.length) throw new Error(`Missing output: ${missing.join(', ')}`);
const home = readFileSync('public/index.html', 'utf8');
if (!home.includes('custom.css') || !home.includes('/about/')) {
  throw new Error('Homepage about link or custom stylesheet is missing.');
}
if (!home.includes('/world/games/') || !home.includes('/world/music/')) {
  throw new Error('World navigation links are missing.');
}
execFileSync(process.execPath, ['--test', 'tools/test-game-bilibili.cjs'], { stdio: 'inherit' });
console.log('Static output checks passed.');
