import assert from 'node:assert/strict';
import { test } from 'node:test';
import { discoverImages, readmeImage } from './sync-recommendation-images.mjs';

const project = { name: 'Example', url: 'https://github.com/example/tool' };
const raw = 'https://raw.githubusercontent.com/example/tool/';

test('README 中的引用式图片相对 README 所在目录解析，优先项目截图', () => {
  const md = [
    '[![CI](https://img.shields.io/test)](https://example.com)',
    '![Example logo](./logo.svg)',
    '![Screenshot][screen]',
    '',
    '[screen]: <../media/screen shot.png> "截图"'
  ].join('\n');
  assert.equal(readmeImage(md, project, raw + 'dev/docs/README.md'), raw + 'dev/media/screen%20shot.png');
});

test('HTML picture 使用默认 img，并将 GitHub blob 链接转为原始图片', () => {
  const md = '<picture><source srcset="dark.svg"><img alt="Example" ' +
    'src="https://github.com/example/tool/blob/v1.2/logo.svg?raw=true&amp;size=80"></picture>';
  assert.equal(readmeImage(md, project), raw + 'v1.2/logo.svg?raw=true&size=80');
  assert.equal(readmeImage('![Logo](/docs/icon.svg)', project), raw + 'HEAD/docs/icon.svg');
});

test('同属项目配图时保留 README 中靠前的分享横幅', () => {
  const md = '[![Example](.github/og-cover.png)](https://example.com)\n\n![Example preview](preview.png)';
  assert.equal(readmeImage(md, project), raw + 'HEAD/.github/og-cover.png');
});

test('忽略代码、徽章、统计、赞助商及嵌套级别中的非项目图', () => {
  const md = [
    '`![example](ignore.jpg)`',
    '<img src="https://static.scarf.sh/a.png">',
    '![CI](https://github.com/example/tool/actions/workflows/test.yml/badge.svg)',
    '<img width="1" src="events.png">',
    '## Sponsors',
    '![Partner](https://example.com/banner.png)',
    '### Gold',
    '![Ad](https://example.com/ads.jpg)'
  ].join('\n\n');
  assert.equal(readmeImage(md, project), null);
  assert.equal(readmeImage(md + '\n\n## Demo\n\n![Demo](hero.png)', project), raw + 'HEAD/hero.png');
});

test('已有项目 Logo 时跳过社区插件缩略图，赞助名单后的项目 Logo 也可识别', () => {
  const logo = '<img src="https://example.com/logo.svg" alt="Example">';
  const plugin = '![Example Cover](https://figma.com/community/plugin/123/thumbnail)';
  assert.equal(readmeImage(logo + '\n\n' + plugin, project), 'https://example.com/logo.svg');
  assert.equal(readmeImage('## Sponsors\n\n![Ad](ad.png)\n\n' + logo, project), 'https://example.com/logo.svg');
});

test('跳过非公开网络地址、非 HTTPS 及带凭证的地址', () => {
  for (const src of ['javascript:alert(1)', 'data:image/png;base64,123', 'file:///x.jpg',
    'http://example.com/img.png', 'https://x:y@example.com/img.png', 'https://localhost/x',
    'https://127.0.0.1/x', 'https://[::1]/x']) {
    assert.equal(readmeImage('<img src="' + src + '">', project), null, src);
  }
});

test('只读取公开 GitHub 仓库。无配图记 null，请求失败不覆盖原值', async () => {
  const requests = [], warnings = [];
  const urls = ['hero', 'no-image', 'not-found', 'limited', 'timeout'].map(id => 'https://github.com/team/' + id);
  const projects = [...urls, 'https://github.com.example.com/team/tool', project.url + '/issues'].map(url => ({ url }));
  const results = await discoverImages(projects, {
    warn: message => warnings.push(message),
    request: async url => {
      requests.push(url);
      if (url.includes('timeout')) throw new Error('timeout');
      if (url.includes('limited')) return new Response(null, { status: 429 });
      if (url.includes('not-found')) return new Response(null, { status: 404 });
      return Response.json({
        encoding: 'base64',
        content: Buffer.from(url.includes('hero') ? '![demo](demo.jpg)' : 'Just text').toString('base64'),
        download_url: 'https://raw.githubusercontent.com/team/hero/next/README.md'
      });
    }
  });
  assert.equal(requests.length, 5);
  assert.ok(requests.every(url => url.startsWith('https://api.github.com/repos/team/')));
  assert.equal(warnings.length, 2);
  assert.deepEqual(results, {
    [urls[0]]: 'https://raw.githubusercontent.com/team/hero/next/demo.jpg',
    [urls[1]]: null,
    [urls[2]]: null
  });
});

test('构建期限已过时，不启动任何网络请求', async () => {
  const result = await discoverImages([project], {
    signal: AbortSignal.abort(),
    request: () => assert.fail('不应访问网络'),
    warn: assert.fail
  });
  assert.deepEqual(result, {});
});
