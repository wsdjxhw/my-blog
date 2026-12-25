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
if (failures.length) {
  console.error(failures.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`预览资源和源码一致，自动刷新已启用：${base}`);
}
