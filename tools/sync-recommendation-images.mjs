import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { Parser } from 'htmlparser2';
import { load } from 'js-yaml';
import { marked } from 'marked';

const repository = /^https:\/\/github\.com\/([\w-]+\/[\w-][\w.-]*)\/?$/i;
const unrelated = /sponsor|partner|backer|contributor|support development|credits|thanks|downloads|browser support|赞助|贡献者|合作伙伴/i;
const decoration = /badge|shields\.io|badgen\.net|codecov|travis-ci|\/actions\/|status|license|contributors?|opencollective|contrib\.rocks|sponsors?|backers?|star[- ]?history|star us|browser-logos|framework-logos|codesandbox|stackblitz|gitpod|figma\.com\/community\/plugin|avatar|scarf\.sh|pixel|analytics|tracking|visitor|counter|github-readme-stats|download[s.-]|赞助|徽章/i;
const illustration = /screenshot|screen-shot|preview|cover|hero|banner|opengraph|\/og[-_.]|演示|截图|封面/i;

// GitHub 返回的 download_url 含默认分支和 README 所在目录，不假设 main/master。
function imageUrl(src, base, root) {
  if (!src || !URL.canParse(src, base)) return null;
  const image = /^\/(?!\/)/.test(src) ? new URL(src.slice(1), root) : new URL(src, base);
  if (image.protocol !== 'https:' || image.username || image.password || image.port ||
      !image.hostname.includes('.') || /(?:\.local(?:host)?|\.internal|\.\d+)$/.test(image.hostname)) return null;
  if (image.hostname === 'github.com' && /^\/[^/]+\/[^/]+\/(blob|raw)\//.test(image.pathname)) {
    image.hostname = 'raw.githubusercontent.com';
    image.pathname = image.pathname.replace(/^\/([^/]+\/[^/]+)\/(?:blob|raw)\//, '/$1/');
  }
  return image.href;
}

// 只解析文本。不要在构建端请求 README 中任意第三方图片。
export function readmeImage(markdown, { name, url }, file) {
  const repo = repository.exec(url)?.[1];
  if (!repo) return null;
  const root = 'https://raw.githubusercontent.com/' + repo + '/HEAD/';
  const base = file || new URL('README.md', root).href;
  let title = '', level = 0, skipSection = 0, link = '';
  let best = null, bestScore = -1;
  const parser = new Parser({
    onopentag(tag, attrs) {
      if (/^h[1-6]$/.test(tag)) {
        title = '';
        level = Number(tag[1]);
        if (level <= skipSection) skipSection = 0;
      }
      if (tag === 'a') link = attrs.href || '';
      if (tag !== 'img') return;
      const { src, alt = '', width, height } = attrs;
      // 有些仓库先列赞助商，再以未分级标题的项目 Logo 开始正文。
      if (skipSection && alt.trim().toLowerCase() !== name?.toLowerCase()) return;
      if ([width, height].some(value => /^\d+(px)?$/.test(value) && parseInt(value, 10) < 32)) return;
      const image = imageUrl(src, base, root);
      if (!image || decoration.test(image + ' ' + alt) || /utm_|sponsors?|\/graphs\/|\/actions\//i.test(link)) return;
      // 项目截图优先。链接到第三方的推广图不应排在项目自带的标识前。
      const project = name && alt.toLowerCase().includes(name.toLowerCase());
      const external = /^https?:\/\//i.test(link) && !link.startsWith(url);
      let score = project ? 3 : 0;
      if (illustration.test(alt + ' ' + image) && (!external || project)) score += 6;
      else if (/logo/i.test(alt + ' ' + image)) score += 1;
      if (score > bestScore) {
        best = image;
        bestScore = score;
      }
    },
    ontext(text) {
      if (level) title += text;
    },
    onclosetag(tag) {
      if (tag === 'a') link = '';
      if (/^h[1-6]$/.test(tag)) {
        if (!skipSection && unrelated.test(title)) skipSection = level;
        level = 0;
      }
    }
  });
  parser.end(marked.parse(markdown));
  return best;
}

// null 代表已检查但没有配图。失败的键缺席，调用方可以保留旧值并在下次重试。
export async function discoverImages(projects, {
  signal = AbortSignal.timeout(20000), request = fetch, warn = console.warn
} = {}) {
  const found = {};
  const queue = projects.values();
  async function worker() {
    for (const project of queue) {
      if (signal.aborted) return;
      const repo = repository.exec(project.url)?.[1];
      if (!repo) continue;
      try {
        const response = await request('https://api.github.com/repos/' + repo + '/readme', {
          headers: { Accept: 'application/vnd.github+json' },
          signal: AbortSignal.any([signal, AbortSignal.timeout(8000)])
        });
        if (response.status === 404) {
          found[project.url] = null;
          continue;
        }
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const data = await response.json();
        if (data.encoding !== 'base64' || typeof data.content !== 'string') {
          throw new Error('README 格式异常');
        }
        const text = Buffer.from(data.content, 'base64').toString('utf8');
        found[project.url] = readmeImage(text, project, data.download_url);
      } catch (error) {
        if (!signal.aborted) warn('读取 ' + repo + ' 的 README 失败，' + error.message);
      }
    }
  }
  await Promise.all(Array.from({ length: 4 }, worker));
  return found;
}

async function sync() {
  const file = new URL('../source/_data/recommendation_images.json', import.meta.url);
  const input = new URL('./recommendations.yml', file);
  const projects = load(await readFile(input, 'utf8'));
  let previous = {};
  try {
    previous = JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const updates = await discoverImages(projects);
  const result = {};
  for (const { url } of projects) {
    if (Object.hasOwn(updates, url)) result[url] = updates[url];
    else if (Object.hasOwn(previous, url)) result[url] = previous[url];
  }
  const count = Object.keys(updates).length;
  if (!count && projects.length) throw new Error('没有成功读取任何 README，原快照未更改。');
  await writeFile(file, JSON.stringify(result, null, 2) + '\n');
  console.log('已检查 ' + count + '/' + projects.length + ' 个 README，快照含 ' +
    Object.values(result).filter(Boolean).length + ' 张配图。');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  sync().catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
