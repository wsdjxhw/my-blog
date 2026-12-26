'use strict';

hexo.extend.filter.register('theme_inject', injects => {
  injects.header.file('banner-sea', 'source/_partials/banner-sea.ejs');
});
