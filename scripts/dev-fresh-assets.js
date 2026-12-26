'use strict';

// 预览直接读取源资源。此逻辑仅在本地预览启用。
if (process.env.BLOG_LIVE_RELOAD === '1' && hexo.env.cmd === 'server') {
  const fs = require('node:fs/promises');
  const path = require('node:path');
  const source = path.resolve(hexo.base_dir, hexo.config.source_dir);
  const root = hexo.config.root.replace(/\/$/, '');
  const types = {
    '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.gif': 'image/gif',
    '.woff': 'font/woff', '.woff2': 'font/woff2'
  };

  hexo.extend.filter.register('server_middleware', app => {
    // Hexo 的动态路由不处理 Range。复用预览服务器的静态中间件，让音频可以拖动。
    const serverRequire = require('node:module').createRequire(require.resolve('hexo-server'));
    app.use(`${root}/media/music`, serverRequire('serve-static')(path.join(source, 'media/music'), {
      index: false, redirect: false, setHeaders: res => res.setHeader('Cache-Control', 'no-store')
    }));
    app.use(async (req, res, next) => {
      res.setHeader('Cache-Control', 'no-store');
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      let pathname;
      try { pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname); }
      catch { return next(); }
      if (root && !pathname.startsWith(`${root}/`)) return next();
      const relative = pathname.slice(root.length + 1);
      if (!/^(css|js|images|media)\//.test(relative) || relative.split(/[\\/]/).some(part => part === '..' || part.startsWith('.'))) return next();
      const type = types[path.extname(relative).toLowerCase()];
      if (!type) return next();
      try {
        const file = await fs.realpath(path.join(source, relative));
        if (!file.startsWith(source + path.sep)) return next();
        const content = await fs.readFile(file);
        res.setHeader('Content-Type', type);
        res.setHeader('Content-Length', content.length);
        res.end(req.method === 'HEAD' ? undefined : content);
      } catch (error) {
        if (error.code !== 'ENOENT' && error.code !== 'EISDIR') hexo.log.warn('读取预览资源失败：%s', error.message);
        next();
      }
    });
    return app;
  }, -100);
}
