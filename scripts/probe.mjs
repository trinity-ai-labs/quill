/* global fetch */
// Build Quill, serve the build with `vite preview` on a free port, run the
// select-mode journey probe against it, and always stop the server.
//
// Usage: CHROME=/path/to/chromium pnpm probe [screenshot dir]
// CHROME falls back to TRINITY_CHROMIUM_PATH.
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import process from 'node:process';
import console from 'node:console';
import { setTimeout as sleep } from 'node:timers/promises';

const chrome = process.env.CHROME ?? process.env.TRINITY_CHROMIUM_PATH;
if (!chrome) {
  console.error(
    'usage: CHROME=/path/to/chromium pnpm probe [screenshot dir]\n' +
      'Set CHROME or TRINITY_CHROMIUM_PATH to a Chromium binary.',
  );
  process.exit(2);
}

/** Run a command with inherited stdio; resolve with its exit code. */
const run = (cmd, args, env = process.env) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env });
    child.on('error', () => resolve(1));
    child.on('exit', (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });

const freePort = () =>
  new Promise((resolve, reject) => {
    const srv = createServer();
    srv.on('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });

let preview;
const stopPreview = async () => {
  if (!preview?.pid) return;
  const { pid } = preview;
  preview = undefined;
  try {
    process.kill(-pid, 'SIGTERM');
  } catch {
    return;
  }
  await sleep(500);
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // already gone
  }
};

for (const sig of ['SIGINT', 'SIGTERM']) {
  process.on(sig, () => {
    void stopPreview().then(() => process.exit(130));
  });
}

let code = 1;
try {
  const built = await run('pnpm', ['build']);
  if (built !== 0) {
    code = built;
  } else {
    const port = await freePort();
    const url = `http://127.0.0.1:${port}/quill/`;
    let exited = false;
    preview = spawn(
      'pnpm',
      [
        'exec',
        'vite',
        'preview',
        '--port',
        String(port),
        '--strictPort',
        '--host',
        '127.0.0.1',
      ],
      { stdio: 'inherit', detached: true },
    );
    preview.on('exit', () => {
      exited = true;
    });

    let ready = false;
    for (let i = 0; i < 120 && !exited && !ready; i++) {
      try {
        ready = (await fetch(url)).status === 200;
      } catch {
        // not listening yet
      }
      if (!ready) await sleep(250);
    }
    if (!ready) {
      console.error(`preview did not serve ${url}`);
    } else {
      const args = ['probes/select-mode.mjs', url];
      if (process.argv[2]) args.push(process.argv[2]);
      code = await run('node', args, { ...process.env, CHROME: chrome });
    }
  }
} finally {
  await stopPreview();
}
process.exit(code);
