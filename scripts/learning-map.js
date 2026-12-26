'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

// 只包装分类首页。原始 categories 模板继续负责分类列表和 Fluid 的页面配置。
hexo.once('ready', () => {
  const categories = hexo.extend.generator.get('_categories');
  hexo.extend.generator.register('_categories', async function (locals) {
    const page = await categories.call(this, locals);
    if (page) page.layout = 'learning-map';
    return page;
  });
});

hexo.theme.setView('learning-map.ejs',
  readFileSync(join(hexo.source_dir, '_partials/learning-map.ejs'), 'utf8'));

hexo.extend.helper.register('learning_map', function () {
  const { branches, labels = {} } = this.site.data['learning-map'];
  const posts = new Map();
  this.site.posts.each(post => posts.set(post.source.replace(/^_posts\/|\.md$/g, ''), post));
  const mapped = new Set();
  let lit = 0;
  const paths = branches.map(branch => {
    const topics = branch.topics.map(topic => {
      const articles = [];
      for (const id of topic.posts || []) {
        const post = posts.get(id);
        if (!post) {
          hexo.log.warn('学习地图找不到已发布文章 %s', id);
          continue;
        }
        mapped.add(id);
        articles.push({ post, label: labels[id] || post.title });
      }
      if (articles.length) lit++;
      else if (!['learning', 'planned'].includes(topic.status)) return null;
      return { ...topic, articles, status: articles.length ? 'published' : topic.status };
    }).filter(Boolean);
    return { ...branch, topics, count: topics.reduce((sum, topic) => sum + topic.articles.length, 0) };
  }).filter(branch => branch.topics.length);
  const others = [...posts].filter(([id]) => !mapped.has(id)).map(([, post]) => post);
  return { paths, lit, count: mapped.size, others };
});
