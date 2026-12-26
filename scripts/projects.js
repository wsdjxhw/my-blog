'use strict';

const { readFileSync } = require('node:fs');
const { join } = require('node:path');

hexo.theme.setView('projects.ejs',
  readFileSync(join(hexo.source_dir, '_partials/projects.ejs'), 'utf8'));
