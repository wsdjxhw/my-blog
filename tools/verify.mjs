import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const files = [
  'index.html', 'about/index.html', 'archives/index.html',
  'world/games/index.html', 'world/music/index.html',
  'message/index.html', 'recommendations/index.html',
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
if (!board.includes('utteranc.es/client.js') || !recommendations.includes('github.com/lucide-icons/lucide')) {
  throw new Error('Community page content is missing.');
}
if (!recommendations.includes('<a class="recommendation-card ') || recommendations.includes('<article class="recommendation-card"')) {
  throw new Error('Recommendation cards use outdated markup.');
}
if (!recommendations.includes('recommendation-card__tags') || !recommendations.includes('recommendation-card__meta')) {
  throw new Error('Recommendation card details are missing.');
}
execFileSync(process.execPath, ['--test', 'tools/test-game-bilibili.cjs'], { stdio: 'inherit' });
console.log('Static output checks passed.');
