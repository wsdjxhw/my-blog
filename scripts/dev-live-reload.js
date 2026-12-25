'use strict';

// 只在本地预览中启用。静态构建不包含刷新脚本。
if (process.env.BLOG_LIVE_RELOAD === '1' && hexo.env.cmd === 'server') {
  const { randomUUID } = require('node:crypto');
  const clients = new Set();
  const session = randomUUID();
  let revision = 0;
  const endpoint = `${hexo.config.root.replace(/\/$/, '')}/__blog_live`;
  const version = () => `${session}:${revision}`;

  hexo.extend.injector.register('body_end', `<script>
    (() => {
      const events = new EventSource(${JSON.stringify(endpoint).replace(/</g, '\\u003c')});
      let current;
      const update = event => {
        if (current && current !== event.data) {
          events.close();
          location.reload();
        }
        current = event.data;
      };
      events.addEventListener('ready', update);
      events.addEventListener('reload', update);
    })();
  </script>`);

  hexo.extend.filter.register('server_middleware', app => {
    app.use((req, res, next) => {
      if (req.url.split('?')[0] !== endpoint) return next();
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive'
      });
      res.write(`event: ready\ndata: ${version()}\n\n`);
      clients.add(res);
      res.on('close', () => clients.delete(res));
    });
    return app;
  });

  hexo.extend.filter.register('after_generate', () => {
    revision++;
    for (const client of clients) client.write(`event: reload\ndata: ${version()}\n\n`);
  });

  const heartbeat = setInterval(() => {
    for (const client of clients) client.write(': heartbeat\n\n');
  }, 15000);
  heartbeat.unref();
}
