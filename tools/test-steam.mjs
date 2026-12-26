import test from 'node:test';
import assert from 'node:assert/strict';
import { collect } from './sync-steam.mjs';

const id = '7'.repeat(17);
const key = 'a'.repeat(32);
const games = Array.from({ length: 10 }, (_, i) => ({
  appid: i + 1, name: 'Game ' + (i + 1), playtime_forever: (i + 1) * 60,
  playtime_2weeks: i < 4 ? 10 : 0, rtime_last_played: 100 - i,
  private_field: 'omit'
}));

function fixture(overrides = {}) {
  const responses = {
    GetPlayerSummaries: { response: { players: [{ steamid: id, personaname: 'Player', realname: 'omit' }] } },
    GetSteamLevel: { response: { player_level: 12 } },
    GetOwnedGames: { response: { game_count: games.length, games } },
    GetPlayerAchievements: { playerstats: { success: true, achievements: [{ achieved: 1 }, { achieved: 0 }] } },
    ...overrides
  };
  return {
    id, key, galleries: { 4: '影集', 1: '最近' },
    send: async (url, options) => {
      assert.equal(url.origin, 'https://api.steampowered.com');
      assert.equal(options.headers['x-webapi-key'], key);
      assert.equal(options.redirect, 'error');
      assert.ok(!url.href.includes(key));
      const value = responses[url.pathname.split('/')[2]];
      return value ? { ok: true, json: async () => value } : { ok: false, status: 403 };
    }
  };
}

test('按全库计算总量，明细只保留最近三款、前五名和影集，去重并移除隐私字段', async () => {
  const data = await collect(fixture());
  assert.deepEqual(data.recent, [1, 2, 3]);
  assert.deepEqual(data.top, [10, 9, 8, 7, 6]);
  assert.equal(data.minutes, 3300);
  assert.equal(data.fortnight, 40);
  assert.equal(data.gameCount, 10);
  assert.equal(data.level, 12);
  assert.equal(data.games.length, 9);
  assert.equal(data.games.find(g => g.appid === 4).unlocked, 1);
  assert.equal(data.games[0].total, 2);
  for (const value of [id, key, 'omit', 'Game 5']) assert.ok(!JSON.stringify(data).includes(value));
});

test('没有成就或等级时仍能同步，已有进度在请求失败时保留', async () => {
  const options = fixture({ GetSteamLevel: null, GetPlayerAchievements: null });
  const data = await collect(options);
  assert.equal(data.level, null);
  assert.equal(data.games[0].total, undefined);
  const previous = await collect(fixture());
  assert.deepEqual(await collect({ ...options, previous }), previous);
});

test('拒绝空数据、不完整的游戏库和凭据回显，失败消息无密钥', async () => {
  for (const value of [null, {}, { response: { games: [], game_count: 0 } },
    { response: { games, game_count: 11 } }]) {
    await assert.rejects(collect(fixture({ GetOwnedGames: value })), error =>
      !error.message.includes(id) && !error.message.includes(key));
  }
  for (const personaname of [id, key.toUpperCase()]) {
    await assert.rejects(collect(fixture({
      GetPlayerSummaries: { response: { players: [{ steamid: id, personaname }] } }
    })), /敏感信息/);
  }
  await assert.rejects(collect({ ...fixture(), key: '' }), /STEAM_API_KEY/);
});
