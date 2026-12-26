import { readFile, writeFile, rename } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const snapshot = new URL('../source/_data/steam.json', import.meta.url);
const mapping = new URL('../source/_data/steam-games.json', import.meta.url);
const count = n => Number.isSafeInteger(n) && n >= 0;
const byTime = (a, b) => b.playtime_forever - a.playtime_forever || a.appid - b.appid;

class SyncError extends Error {}

async function request(method, params, key, send) {
  const url = new URL('https://api.steampowered.com/' + method + '/');
  url.search = new URLSearchParams(params);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await send(url, {
        headers: { 'x-webapi-key': key },
        redirect: 'error', signal: AbortSignal.timeout(12000)
      });
      if (response.ok) return await response.json();
      if (response.status < 500 && response.status !== 429) {
        throw new SyncError(method + ' 返回 HTTP ' + response.status);
      }
    } catch (error) {
      // 不输出底层异常、请求参数或响应体。
      if (error instanceof SyncError) throw error;
    }
    if (!attempt) await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new SyncError(method + ' 请求失败');
}

function validGame(game) {
  return count(game?.appid) && game.appid > 0 && typeof game.name === 'string' &&
    game.name.trim() && count(game.playtime_forever) && count(game.playtime_2weeks ?? 0);
}

function avatar(url) {
  return typeof url === 'string' &&
    /^https:\/\/avatars\.(?:steamstatic\.com|akamai\.steamstatic\.com|fastly\.steamstatic\.com|cloudflare\.steamstatic\.com)\/[a-f0-9]{40}_full\.jpg$/i.test(url)
    ? url : null;
}

export async function collect({ key, id, galleries, previous, send = fetch }) {
  if (!/^[a-f0-9]{32}$/i.test(key || '') || !/^\d{17}$/.test(id || '')) {
    throw new SyncError('请检查 STEAM_API_KEY 和 STEAM_ID 的配置');
  }
  const get = (method, params) => request(method, params, key, send);
  const [profile, library, level] = await Promise.all([
    get('ISteamUser/GetPlayerSummaries/v2', { steamids: id }),
    get('IPlayerService/GetOwnedGames/v1', {
      steamid: id, include_appinfo: 1, include_played_free_games: 1
    }),
    get('IPlayerService/GetSteamLevel/v1', { steamid: id }).catch(() => null)
  ]);
  const player = profile?.response?.players?.[0];
  const games = library?.response?.games;
  if (player?.steamid !== id || typeof player.personaname !== 'string' || !player.personaname.trim()) {
    throw new SyncError('未取得 Steam 个人资料，请检查 STEAM_ID');
  }
  if (!Array.isArray(games) || !games.length || games.length !== library.response.game_count ||
      !games.every(validGame) || (previous?.minutes && !games.some(g => g.playtime_forever))) {
    throw new SyncError('游戏库为空、时长不可见或数据不完整，请检查游戏详情的可见性');
  }

  const top = games.filter(g => g.playtime_forever).sort(byTime).slice(0, 5);
  const recent = games.filter(g => g.playtime_2weeks > 0)
    .sort((a, b) => (b.rtime_last_played || 0) - (a.rtime_last_played || 0) ||
      b.playtime_2weeks - a.playtime_2weeks || byTime(a, b)).slice(0, 3);
  const visible = new Set([...recent, ...top, ...games.filter(g => galleries[g.appid])]);
  const selected = [];
  for (const game of visible) {
    const appid = game.appid;
    const item = {
      appid, name: game.name, minutes: game.playtime_forever,
      fortnight: game.playtime_2weeks || 0
    };
    // 部分游戏没有成就。单款查询失败时只回退该游戏的进度。
    const result = await get('ISteamUserStats/GetPlayerAchievements/v1',
      { steamid: id, appid }).catch(() => null);
    const achievements = result?.playerstats?.achievements;
    if (result?.playerstats?.success && Array.isArray(achievements) && achievements.length &&
        achievements.every(a => a?.achieved === 0 || a?.achieved === 1)) {
      item.unlocked = achievements.filter(a => a.achieved === 1).length;
      item.total = achievements.length;
    } else {
      const last = previous?.games.find(g => g.appid === appid);
      if (last?.total) {
        item.unlocked = last.unlocked;
        item.total = last.total;
      }
    }
    selected.push(item);
  }
  const currentLevel = level?.response?.player_level;
  const data = {
    name: player.personaname, avatar: avatar(player.avatarfull),
    level: count(currentLevel) ? currentLevel : previous?.level ?? null,
    gameCount: games.length,
    minutes: games.reduce((sum, g) => sum + g.playtime_forever, 0),
    fortnight: games.reduce((sum, g) => sum + (g.playtime_2weeks || 0), 0),
    recent: recent.map(g => g.appid), top: top.map(g => g.appid), games: selected
  };
  const json = JSON.stringify(data);
  if (json.toLowerCase().includes(key.toLowerCase()) || json.includes(id)) {
    throw new SyncError('摘要包含敏感信息，已停止写入');
  }
  return data;
}

async function main() {
  const previous = await readFile(snapshot, 'utf8').then(JSON.parse).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  const data = await collect({
    key: process.env.STEAM_API_KEY?.trim(), id: process.env.STEAM_ID?.trim(),
    galleries: JSON.parse(await readFile(mapping, 'utf8')), previous
  });
  const { updatedAt, ...old } = previous || {};
  if (JSON.stringify(old) === JSON.stringify(data)) {
    console.log('Steam 游戏数据没有变化。');
    return;
  }
  const temp = new URL('steam.json.tmp', snapshot);
  await writeFile(temp, JSON.stringify({ ...data, updatedAt: new Date().toISOString() }, null, 2) + '\n');
  await rename(temp, snapshot);
  console.log('Steam 游戏摘要已更新。');
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main().catch(error => {
    console.error(error instanceof SyncError ? error.message : '同步异常，已保留原有数据');
    process.exitCode = 1;
  });
}
