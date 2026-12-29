import { spawn } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const isWin = process.platform === 'win32';

const apiProc = spawn(process.execPath, [resolve(rootDir, 'server/index.mjs')], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env, PORT: process.env.PORT || '3001' },
});

const viteCmd = isWin ? 'npx.cmd' : 'npx';
const viteProc = spawn(viteCmd, ['vite'], {
  cwd: rootDir,
  stdio: 'inherit',
  shell: isWin,
  env: { ...process.env },
});

function shutdown(code = 0) {
  if (!apiProc.killed) apiProc.kill();
  if (!viteProc.killed) viteProc.kill();
  process.exit(code);
}

apiProc.on('exit', (code) => {
  if (code && code !== 0) shutdown(code);
});

viteProc.on('exit', (code) => {
  shutdown(code || 0);
});

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
