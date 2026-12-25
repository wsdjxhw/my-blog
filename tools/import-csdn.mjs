import { readFile, writeFile, mkdir, access } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, extname } from 'node:path';

const input = process.argv[2];
if (!input) throw new Error('用法：node tools/import-csdn.mjs <文章数据 JSON>');
const articles = JSON.parse(await readFile(input, 'utf8'));
if (!Array.isArray(articles) || articles.some(a => !/^\d+$/.test(String(a.id)) || !a.title || !a.markdown || !a.date)) {
  throw new Error('文章数据不完整。');
}
const postDir = join('source', '_posts');
const imageDir = join('source', 'images', 'csdn');
await mkdir(postDir, { recursive: true });
await mkdir(imageDir, { recursive: true });
const exists = async path => { try { await access(path); return true; } catch { return false; } };
const urls = [...new Set(articles.flatMap(a => a.images || []))];
const replacements = new Map();
const failures = [];
const types = new Map([['image/png', '.png'], ['image/jpeg', '.jpg'], ['image/gif', '.gif'], ['image/webp', '.webp'], ['image/svg+xml', '.svg']]);
let next = 0;
async function downloadWorker() {
  while (next < urls.length) {
    const url = urls[next++];
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' || parsed.hostname !== 'i-blog.csdnimg.cn') throw new Error('不支持的图片地址');
      const name = createHash('sha256').update(url).digest('hex').slice(0, 24);
      let existing;
      for (const ext of types.values()) {
        if (await exists(join(imageDir, name + ext))) { existing = name + ext; break; }
      }
      if (existing) { replacements.set(url, '/images/csdn/' + existing); continue; }
      let lastError;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: 'error' });
          if (!response.ok) throw new Error('HTTP ' + response.status);
          const ext = types.get((response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase());
          if (!ext) throw new Error('响应不是支持的图片类型');
          if (Number(response.headers.get('content-length')) > 20 * 1024 * 1024) throw new Error('图片超过 20 MB');
          const bytes = Buffer.from(await response.arrayBuffer());
          if (!bytes.length || bytes.length > 20 * 1024 * 1024) throw new Error('图片大小异常');
          const filename = name + ext;
          await writeFile(join(imageDir, filename), bytes, { flag: 'wx' });
          replacements.set(url, '/images/csdn/' + filename);
          lastError = null;
          break;
        } catch (error) { lastError = error; }
      }
      if (lastError) throw lastError;
    } catch (error) { failures.push({ url, error: String(error.message || error) }); }
  }
}
await Promise.all(Array.from({ length: 6 }, downloadWorker));
let created = 0;
let skipped = 0;
let diagramCount = 0;
for (const article of articles) {
  const postPath = join(postDir, 'csdn-' + article.id + '.md');
  if (await exists(postPath)) { skipped++; continue; }
  const date = String(article.date).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2}:\d{2})/);
  if (!date) throw new Error('日期格式错误，文章 ' + article.id);
  let body = article.markdown;
  for (const [url, local] of replacements) body = body.split(url).join(local);
  for (const [index, originalSvg] of (article.diagrams || []).entries()) {
    let svg = originalSvg
      .replace(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi, '')
      .replace(/\s+on[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
      .replace(/\b(?:href|xlink:href)\s*=\s*(["'])javascript:[\s\S]*?\1/gi, '')
      .replace(/<(br|hr|img|input|wbr)(\b[^>]*?)(?<!\/)>/gi, '<$1$2/>');
    if (!/^<svg\b[^>]*\bxmlns=/.test(svg)) svg = svg.replace(/^<svg\b/, '<svg xmlns="http://www.w3.org/2000/svg"');
    const filename = article.id + '-diagram-' + index + '.svg';
    const svgPath = join(imageDir, filename);
    if (!(await exists(svgPath))) await writeFile(svgPath, svg, { flag: 'wx' });
    body = body.split('CSDN_DIAGRAM_' + index + '.svg').join('/images/csdn/' + filename);
    diagramCount++;
  }
  const tags = [...new Set((article.tags || '').split(',').map(s => s.trim()).filter(Boolean))];
  const front = ['---', 'title: ' + JSON.stringify(article.title), 'date: ' + date[1] + ' ' + date[2],
    'categories: ' + JSON.stringify(article.category ? [article.category] : []),
    'tags: ' + JSON.stringify(tags), '---'].join('\n');
  const source = 'https://blog.csdn.net/wsdjxhw/article/details/' + article.id;
  const attribution = '\n\n---\n\n原文：[CSDN 作者 ' + article.author + '](' + source + ')';
  const license = [173005599, 164053641].includes(article.id) ? '\n\n原文采用 [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) 许可。' : '';
  await writeFile(postPath, front + '\n\n' + body.trim() + attribution + license + '\n', { flag: 'wx' });
  created++;
}
console.log(JSON.stringify({ created, skipped, downloaded: replacements.size, diagrams: diagramCount, failedImages: failures }, null, 2));

