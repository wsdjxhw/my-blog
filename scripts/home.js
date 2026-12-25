'use strict';

// Fluid 固定使用 index 布局。只切换第一页，保留它生成的文章顺序和分页。
hexo.once('ready', () => {
  const generateIndex = hexo.extend.generator.get('index');
  hexo.extend.generator.register('index', async function (locals) {
    const pages = await generateIndex.call(this, locals);
    if (pages.length) pages[0].layout = 'home';
    return pages;
  });
});

hexo.theme.setView('home.ejs', `
<%
  if (theme.index.slogan.enable) page.subtitle = theme.index.slogan.text || config.subtitle || ''
  page.banner_img = theme.index.banner_img
  page.banner_img_height = theme.index.banner_img_height
  page.banner_mask_alpha = theme.index.banner_mask_alpha
  const photo = gallery_postcard()
  const games = url_for('/world/games/')
%>
<h1 class="sr-only"><%= config.title %></h1>
<div class="home-digest">
  <section>
    <div class="digest-heading">
      <h2>最近更新<svg aria-hidden="true" viewBox="0 0 24 24"><path stroke="var(--pink)" d="M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z"/></svg></h2>
      <a href="<%= url_for(config.archive_dir + '/') %>">全部文章<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 12h18m-7-7 7 7-7 7"/></svg></a>
    </div>
    <% page.posts.slice(0, 3).each(function(post) {
      const url = url_for(post.path)
      const category = post.categories.first()
    %>
      <article class="digest-post">
        <a href="<%= url %>" tabindex="-1" aria-hidden="true">
          <img src="<%= url_for(post.index_img || theme.post.default_index_img) %>" data-no-lazyload alt="">
        </a>
        <div>
          <h3><a href="<%= url %>"><%= post.title %></a></h3>
          <% if (category) { %><a href="<%= url_for(category.path) %>"><%= category.name %></a><% } %>
          <time datetime="<%= date(post.date, 'YYYY-MM-DD') %>"><%= date(post.date, 'YYYY.MM.DD') %></time>
        </div>
      </article>
    <% }) %>
  </section>
  <% if (photo) { %>
    <section>
      <h2 class="digest-heading">
        <a href="<%= games %>">
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M8 6h8q4 0 5 5l1 5q0 5-4 2l-3-3H9l-3 3q-4 3-4-2l1-5q1-5 5-5ZM6 11h4m-2-2v4m7-3h.1m2 2h.1"/></svg>
          精神世界<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 19 19 5H6m13 0v13"/></svg>
        </a>
      </h2>
      <a class="game-print photo-tape" href="<%= games %>">
        <img src="<%= photo.src %>" data-no-lazyload loading="lazy" alt="<%= photo.title %>">
        <span><%= photo.game %><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 21C10 19 2 14 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 6-8 11-10 13Z"/></svg></span>
      </a>
    </section>
  <% } %>
</div>
`);
