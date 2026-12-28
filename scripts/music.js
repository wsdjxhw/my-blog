'use strict';

hexo.theme.setView('music.ejs', `
<%
  page.subtitle = page.title
  page.banner_img = theme.page.banner_img
  page.banner_img_height = theme.page.banner_img_height
  page.banner_mask_alpha = theme.page.banner_mask_alpha
  const tracks = site.data.music || []
  const playlists = site.data['music-playlists'] || []
  const first = tracks[0]
%>
<% if (first) { %>
<link rel="stylesheet" href="<%= url_for('/css/music.css') %>">
<script defer src="<%= url_for('/js/music.js') %>"></script>
<script defer src="<%= url_for('/js/music-navigation.js') %>"></script>
<article class="music" aria-label="音乐播放器">
  <section class="music-list" aria-label="歌单">
    <h2>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h13M2 10h10M2 15h6m10 2V6l4 1.5"/><ellipse cx="14.5" cy="18" rx="3.5" ry="2.5"/></svg>
      歌单
    </h2>
    <div class="music-playlists" aria-label="选择歌单">
      <% playlists.forEach((playlist, i) => { %>
        <button type="button" data-playlist="<%= playlist.id %>" aria-pressed="<%= i === 0 %>"><%= playlist.title %></button>
      <% }) %>
    </div>
    <div class="music-tracks">
      <% tracks.forEach((track, i) => { %>
        <button type="button" class="music-track" aria-current="<%= i === 0 %>"
          data-playlist="<%= track.playlist || 'test' %>"
          data-link="<%= track.link || '' %>"
          data-audio="<%= track.audio ? url_for(track.audio) : '' %>" data-album="<%= track.album || '' %>"
          <%- i === 0 || (track.playlist || 'test') === (playlists[0] || {}).id ? '' : 'hidden' %>
          data-artist="<%= track.artist %>">
          <img src="<%= url_for(track.cover || '/media/music/catalog.svg') %>" alt="" loading="lazy" width="48" height="48">
          <span><strong><%= track.title %></strong><small><%= track.artist %></small></span>
          <span class="music-bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        </button>
      <% }) %>
    </div>
    <p class="music-empty" hidden>这个歌单还没有歌曲。</p>
  </section>
  <section class="music-player" aria-label="当前歌曲">
    <div class="music-stage">
      <button type="button" class="music-sleeve" aria-expanded="false" aria-label="歌曲信息" aria-describedby="music-info">
        <span class="music-info" id="music-info" aria-live="polite" aria-atomic="true">
          <strong><%= first.title %></strong>
          <span><%= first.artist %><%= first.album ? '《' + first.album + '》' : '' %></span>
        </span>
        <img src="<%= url_for(first.cover) %>" alt="">
      </button>
      <button type="button" class="music-record" aria-label="播放唱片">
        <span class="music-vinyl"><img src="<%= url_for(first.cover) %>" alt=""></span>
      </button>
    </div>
    <div class="music-timeline">
      <span class="music-elapsed">0:00</span>
      <input type="range" aria-label="播放进度" min="0" max="0" value="0" step="0.1" disabled>
      <span class="music-duration">–:––</span>
    </div>
    <div class="music-controls">
      <button type="button" class="music-prev" aria-label="上一首">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5h2v14H5zm14 0L8 12l11 7z"/></svg>
      </button>
      <button type="button" class="music-play" aria-label="播放">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4l13 8-13 8z"/><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>
      </button>
      <button type="button" class="music-next" aria-label="下一首">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 5h2v14h-2zM5 5l11 7-11 7z"/></svg>
      </button>
    </div>
    <audio preload="metadata" src="<%= url_for(first.audio) %>"></audio>
    <a class="music-external" hidden target="_blank" rel="noopener noreferrer">在 Apple Music 收听</a>
    <div class="music-error" role="status"></div>
  </section>
</article>
<aside class="music-dock" aria-label="音乐" hidden>
  <a href="<%= url_for('/world/music/') %>" aria-label="返回音乐页"><img alt="" width="36" height="36"></a>
  <button type="button" aria-label="暂停"></button>
</aside>
<% } else { %>
  <p>暂无音乐记录。</p>
<% } %>
`);
