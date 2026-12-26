'use strict';

// 动漫图只在本机预览时提供，不注册为 Hexo 的静态资源。
if (hexo.env.cmd === 'server' && process.env.BLOG_LIVE_RELOAD === '1') {
  const { existsSync, createReadStream } = require('node:fs');
  const { join } = require('node:path');
  const files = new Map();
  const slides = [];
  for (const [name, position] of [
    ['mai', '40% 32%'], ['cats-ink', '50% 50%'], ['kosaki', '51% 28%'],
    ['lunch', '50% 6%'], ['duo', '50% 6%'], ['cats-dinner', '50% 50%']
  ]) {
    const file = join(hexo.base_dir, '.tools', 'banner-preview', name + '.jpg');
    if (!existsSync(file)) continue;
    const url = hexo.config.root + '__banner-preview/' + name + '.jpg';
    files.set(url, file);
    slides.push([url, position]);
  }

  if (slides.length) {
    hexo.extend.injector.register('head_end',
      `<script type="application/json" id="banner-preview">${JSON.stringify(slides)}</script>`);
    hexo.extend.filter.register('server_middleware', app => {
      app.use((req, res, next) => {
        const file = files.get(req.url.split('?')[0]);
        if (!file || !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) return next();
        res.setHeader('Content-Type', 'image/jpeg');
        res.setHeader('Cache-Control', 'private, max-age=300');
        createReadStream(file).on('error', next).pipe(res);
      });
      return app;
    });
  }
}
