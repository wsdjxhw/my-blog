import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';

const base = new URL(process.argv[2] || 'http://localhost:4000/');
const failures = [];
for (const directory of ['css', 'js']) {
  const files = await readdir(join('source', directory), { withFileTypes: true });
  for (const file of files.filter(entry => entry.isFile() && /\.(css|js)$/.test(entry.name))) {
    const route = `${directory}/${file.name}`;
    try {
      const response = await fetch(new URL(route, base), { cache: 'no-store' });
      const actual = Buffer.from(await response.arrayBuffer());
      const expected = await readFile(join('source', directory, file.name));
      if (!response.ok || !actual.equals(expected)) failures.push(`${route} 内容不一致`);
      if (!response.headers.get('cache-control')?.includes('no-store')) failures.push(`${route} 未禁用预览缓存`);
    } catch (error) { failures.push(`${route} ${error.message}`); }
  }
}
try {
  const response = await fetch(base, { cache: 'no-store' });
  if (!response.ok || !(await response.text()).includes('__blog_live')) failures.push('页面未启用自动刷新');
} catch (error) { failures.push(error.message); }
try {
  const page = await fetch(new URL('world/music/', base));
  const html = await page.text();
  const track = html.match(/data-audio="([^"]*\/media\/music\/[^"]+)"/);
  if (!page.ok) failures.push('无法打开音乐页');
  if (track) {
    const url = new URL(track[1], base);
    if (url.origin === base.origin) {
      const response = await fetch(url, { headers: { Range: 'bytes=0-15' } });
      if (response.status !== 206 || !response.headers.get('content-range')?.startsWith('bytes 0-15/')) {
        failures.push('音乐预览不支持分段读取，拖动进度条可能失效');
      }
      await response.body?.cancel();
    }
  }
} catch (error) { failures.push(error.message); }
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`预览资源和源码一致，自动刷新已启用：${base}`);
}
