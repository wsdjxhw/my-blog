'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { mkdtemp, readFile, rm, writeFile } = require('node:fs/promises');
const { join } = require('node:path');
const { tmpdir } = require('node:os');
const { previewSteam, refreshSteam } = require('./steam-preview.cjs');

const local = {
  name: 'Player', gameCount: 1, minutes: 60, fortnight: 30,
  games: [{ appid: 1, name: 'Game', minutes: 60, fortnight: 30 }],
  top: [1], recent: [1], updatedAt: '2026-01-01T00:00:00.000Z'
};
const online = { ...local, updatedAt: '2026-01-02T00:00:00.000Z' };
const respond = data => async () => Response.json(data);

async function cache(t) {
  const dir = await mkdtemp(join(tmpdir(), 'steam-preview-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  return join(dir, 'cache.json');
}

test('公开请求不带凭据，预览择新，相同时间以项目文件为准', async t => {
  const file = await cache(t);
  assert.equal(previewSteam(local, file), local);
  let request;
  await refreshSteam(file, async (url, options) => {
    request = { url, options };
    return Response.json(online);
  });
  assert.match(request.url, /source\/_data\/steam\.json\?ref=master$/);
  assert.deepEqual(request.options.headers, { Accept: 'application/vnd.github.raw+json' });
  assert.ok(request.options.signal instanceof AbortSignal);
  assert.deepEqual(previewSteam(local, file), online);
  assert.equal(previewSteam(online, file), online);
  await refreshSteam(file, respond(local));
  assert.deepEqual(previewSteam(undefined, file), online);
  const newer = { ...local, updatedAt: '2026-01-03T00:00:00.000Z' };
  assert.equal(previewSteam(newer, file), newer);
});

test('断网、限流和不完整的响应不会覆盖可用缓存，损坏缓存会回退到项目数据', async t => {
  const file = await cache(t);
  await refreshSteam(file, respond(local));
  const old = await readFile(file, 'utf8');
  for (const send of [
    async () => { throw new Error('offline'); },
    async () => new Response(null, { status: 429 }),
    async () => new Response('bad json'),
    respond({ ...online, top: [999] }),
    respond({ ...online, updatedAt: 'invalid' })
  ]) {
    await refreshSteam(file, send);
    assert.equal(await readFile(file, 'utf8'), old);
  }
  await writeFile(file, '{');
  assert.equal(previewSteam(local, file), local);
  await refreshSteam(file, respond(online));
  assert.deepEqual(previewSteam(local, file), online);
});
