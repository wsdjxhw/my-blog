'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

hexo.theme.setView('origin.ejs',
  readFileSync(join(hexo.source_dir, '_partials/origin.ejs'), 'utf8'));

// 编辑器用本地依赖，其他页面无需加载 Markdown 解析器。
hexo.extend.generator.register('origin-assets', () => [
  { path: 'js/origin/marked.min.js', data: readFileSync(require.resolve('marked/marked.min.js')) },
  { path: 'js/origin/purify.min.js', data: readFileSync(require.resolve('dompurify/purify.min.js')) }
]);
