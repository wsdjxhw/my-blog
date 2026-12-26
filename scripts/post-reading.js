'use strict';

// 只在文章页加载。目录和进度条共用正文位置，不再加载 Fluid 的 Tocbot。
hexo.extend.filter.register('theme_inject', injects => {
  injects.head.raw('post-reading', `
    <% if (is_post()) { %>
      <%- css('/css/post-reading.css') %>
      <script defer src="<%= url_for('/js/post-reading.js') %>"></script>
    <% } %>
  `);
  injects.postLeft.file('post-reading', 'source/_partials/post-reading.ejs');
});
