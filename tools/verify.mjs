import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const files = [
  'index.html', 'about/index.html', 'archives/index.html',
  'world/games/index.html', 'world/music/index.html',
  'categories/index.html', 'tags/index.html', 'css/custom.css',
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
console.log('Static output checks passed.');
