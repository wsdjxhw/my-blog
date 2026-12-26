'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

hexo.theme.setView('collection.ejs',
  readFileSync(join(hexo.source_dir, '_partials/collection.ejs'), 'utf8'));
