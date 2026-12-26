'use strict';

// 在页面内容绘制前恢复设置。首页提供设置入口，其他页面沿用设置。
hexo.extend.filter.register('theme_inject', injects => {
  injects.head.raw('motion-settings', `
    <script src="<%= url_for('/js/motion-settings.js') %>"></script>
    <%- css('/css/motion-settings.css') %>
  `);
  injects.bodyBegin.raw('motion-settings', `
    <% if (page.path === 'index.html') { %>
      <aside class="motion-settings" aria-label="动效设置" hidden>
        <button class="motion-settings-toggle" type="button" aria-label="动效设置" aria-expanded="false" aria-controls="motion-settings-panel">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5"/><path d="M18.9 9.1 21.8 10v4l-2.9.9 1.4 2.7-2.7 2.7-2.7-1.4-.9 2.9h-4l-.9-2.9-2.7 1.4-2.7-2.7 1.4-2.7L2.2 14v-4l2.9-.9-1.4-2.7 2.7-2.7 2.7 1.4.9-2.9h4l.9 2.9 2.7-1.4 2.7 2.7Z"/></svg>
        </button>
        <fieldset id="motion-settings-panel" class="motion-settings-panel" hidden>
          <legend>动效强度</legend>
          <label><input type="radio" name="motion-level" value="normal">正常</label>
          <label><input type="radio" name="motion-level" value="reduced">减弱</label>
          <label><input type="radio" name="motion-level" value="off">关闭</label>
        </fieldset>
      </aside>
    <% } %>
  `);
});
