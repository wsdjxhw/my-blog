'use strict';

const { readFileSync } = require('node:fs');
const { mkdir, rename, writeFile } = require('node:fs/promises');
const { dirname, join } = require('node:path');

const url = 'https://api.github.com/repos/wsdjxhw/my-blog/contents/source/_data/steam.json?ref=master';
const cacheFile = join(__dirname, '../.tools/steam-preview.json');
const count = n => Number.isSafeInteger(n) && n >= 0;

// 模板按 appid 查找明细。拒绝缺少明细的榜单，避免坏响应覆盖可用缓存。
function valid(data) {
  if (!Number.isFinite(Date.parse(data?.updatedAt)) || typeof data.name !== 'string' ||
      !count(data.gameCount) || !data.gameCount || !count(data.minutes) || !count(data.fortnight) ||
      !Array.isArray(data.games) || !Array.isArray(data.top) || !Array.isArray(data.recent)) return false;
  const ids = new Set();
  for (const game of data.games) {
    if (!count(game?.appid) || !game.appid || typeof game.name !== 'string' ||
        !count(game.minutes) || !count(game.fortnight) ||
        (game.total != null && (!count(game.total) || !count(game.unlocked) || game.unlocked > game.total))) return false;
    ids.add(game.appid);
  }
  return [...data.top, ...data.recent].every(id => ids.has(id));
}

function readCache(file) {
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'));
    if (valid(data)) return data;
  } catch {
    // 首次运行或缓存损坏时仍可使用项目里的摘要。
  }
}

function previewSteam(local, file = cacheFile) {
  const cached = readCache(file);
  return cached && (!local || Date.parse(cached.updatedAt) > Date.parse(local.updatedAt)) ? cached : local;
}

async function refreshSteam(file = cacheFile, send = fetch) {
  try {
    const response = await send(url, {
      headers: { Accept: 'application/vnd.github.raw+json' },
      redirect: 'error', signal: AbortSignal.timeout(4000)
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!valid(data)) throw new Error('摘要格式异常');
    const previous = readCache(file);
    if (!previous || Date.parse(data.updatedAt) > Date.parse(previous.updatedAt)) {
      await mkdir(dirname(file), { recursive: true });
      const temp = file + '.' + process.pid + '.tmp';
      await writeFile(temp, JSON.stringify(data), 'utf8');
      await rename(temp, file);
    }
    console.log('Steam 预览已检查线上摘要，页面会使用时间最新的版本。');
  } catch (error) {
    console.warn('Steam 摘要更新失败（%s），继续使用本地数据。', error.message);
  }
}

module.exports = { refreshSteam, previewSteam };
