const { spawn } = require('child_process');
const path = require('path');

const rootDir = path.resolve(__dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function startService(label, args) {
  const child = spawn(npmCmd, args, {
    cwd: rootDir,
    stdio: ['inherit', 'pipe', 'pipe'],
    shell: process.platform === 'win32',
  });

  const prefixLine = (stream, chunk) => {
    const text = chunk.toString();
    const lines = text.split(/\r?\n/);
    lines.forEach((line, idx) => {
      if (idx === lines.length - 1 && line === '') return;
      stream.write(`[${label}] ${line}\n`);
    });
  };

  child.stdout.on('data', (chunk) => prefixLine(process.stdout, chunk));
  child.stderr.on('data', (chunk) => prefixLine(process.stderr, chunk));

  child.on('exit', (code, signal) => {
    if (signal !== 'SIGTERM' && code !== 0 && code !== null) {
      console.error(`[${label}] encerrou com código ${code}.`);
      shutdown(code);
    }
  });

  return child;
}

const api = startService('API :3333', ['run', 'dev']);
const web = startService('WEB :5173', ['run', 'dev:frontend']);

let shuttingDown = false;
function shutdown(exitCode = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  if (!api.killed) api.kill('SIGTERM');
  if (!web.killed) web.kill('SIGTERM');
  setTimeout(() => process.exit(exitCode), 300);
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));
