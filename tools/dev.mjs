import { spawn } from 'node:child_process';
import { watch } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const hexo = join(root, 'node_modules', 'hexo', 'bin', 'hexo');
let child;
let timer;
let restarting = false;
let stopping = false;

function startServer() {
  const server = spawn(process.execPath, [hexo, 'server', ...process.argv.slice(2)], {
    cwd: root,
    env: { ...process.env, BLOG_LIVE_RELOAD: '1' },
    stdio: 'inherit'
  });
  child = server;
  server.on('error', error => console.error('无法启动预览', error.message));
  server.on('close', code => {
    if (child !== server) return;
    child = undefined;
    if (!stopping && !restarting) {
      if (code) console.error('预览已退出。修改配置后可重试，或按 Ctrl+C 结束。');
    }
  });
}

async function restartServer() {
  if (stopping || restarting) return;
  restarting = true;
  console.log('配置已变化，正在重启预览。');
  try {
    if (child) {
      const server = child;
      await new Promise(resolve => {
        server.once('close', resolve);
        server.kill();
      });
    }
    if (!stopping) startServer();
  } finally {
    restarting = false;
  }
}

function scheduleRestart() {
  clearTimeout(timer);
  timer = setTimeout(restartServer, 300);
}

const configWatcher = watch(root, (event, filename) => {
  if (filename && ['_config.yml', '_config.fluid.yml'].includes(filename.toString())) scheduleRestart();
});
const scriptWatcher = watch(join(root, 'scripts'), (event, filename) => {
  if (filename?.toString().endsWith('.js')) scheduleRestart();
});

function stop() {
  if (stopping) return;
  stopping = true;
  clearTimeout(timer);
  configWatcher.close();
  scriptWatcher.close();
  if (child) child.kill();
}

process.on('SIGINT', stop);
process.on('SIGTERM', stop);
startServer();
