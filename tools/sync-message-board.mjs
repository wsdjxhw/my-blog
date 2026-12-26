import { readFile, writeFile } from 'node:fs/promises';

const file = new URL('../source/message/comments.json', import.meta.url);
const { repository, issue } = JSON.parse(await readFile(file, 'utf8'));
if (!/^[\w.-]+\/[\w.-]+$/.test(repository) || !Number.isSafeInteger(issue) || issue < 1) {
  throw new Error('留言快照配置无效。');
}
const headers = { Accept: 'application/vnd.github+json' };
if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
const comments = [];
for (let page = 1; ; page++) {
  const response = await fetch(`https://api.github.com/repos/${repository}/issues/${issue}/comments?per_page=100&page=${page}`, {
    headers, signal: AbortSignal.timeout(15000)
  });
  if (!response.ok) throw new Error(`GitHub 返回 HTTP ${response.status}，快照未更新。`);
  const batch = await response.json();
  if (!Array.isArray(batch)) throw new Error('留言格式错误，快照未更新。');
  comments.push(...batch.map(({ id, body, user, created_at, html_url }) => ({
    id, body, user: { login: user?.login || 'GitHub 用户' }, created_at, html_url
  })));
  if (!response.headers.get('link')?.includes('rel="next"')) break;
}
await writeFile(file, JSON.stringify({ repository, issue, comments }, null, 2) + '\n');
console.log(`已同步 ${comments.length} 条留言。`);
