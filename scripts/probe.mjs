/* global fetch, setTimeout, clearTimeout, AbortSignal */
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
import { resolveConfig } from 'vite';

const chrome = process.env.CHROME ?? process.env.TRINITY_CHROMIUM_PATH;
if (!chrome) {
  console.error(
    'usage: CHROME=/path/to/chromium pnpm probe [screenshot dir]\n' +
      'Set CHROME or TRINITY_CHROMIUM_PATH to a Chromium binary.',
  );
  process.exit(2);
}

/** Run a command with inherited stdio; resolve with its exit code. */
let current;
const run = (cmd, args, env = process.env, deadlineMs = 0) =>
  new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: 'inherit', env });
    current = child;
    const timer = deadlineMs
      ? setTimeout(() => {
          console.error(`${cmd} exceeded ${deadlineMs / 1000}s; killing it`);
          child.kill('SIGKILL');
        }, deadlineMs)
      : undefined;
    child.on('error', (err) => {
      console.error(`could not run ${cmd}: ${err.message}`);
      clearTimeout(timer);
      resolve(1);
    });
    child.on('exit', (code, signal) => {
      clearTimeout(timer);
      if (current === child) current = undefined;
      resolve(code ?? (signal ? 1 : 0));
    });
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
    current?.kill('SIGKILL');
    void stopPreview().then(() => process.exit(130));
  });
}

await run(chrome, ['--version']);

let code = 1;
try {
  const built = await run('pnpm', ['build']);
  if (built !== 0) {
    code = built;
  } else {
    const port = await freePort();
    const { base } = await resolveConfig({}, 'serve');
    const url = `http://127.0.0.1:${port}${base}`;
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
    preview.on('error', (err) => {
      console.error(`could not start vite preview: ${err.message}`);
      exited = true;
    });
    preview.on('exit', () => {
      exited = true;
    });

    let ready = false;
    for (let i = 0; i < 120 && !exited && !ready; i++) {
      try {
        ready =
          (await fetch(url, { signal: AbortSignal.timeout(2000) })).status ===
          200;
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
      code = await run(
        'node',
        args,
        { ...process.env, CHROME: chrome },
        5 * 60 * 1000,
      );
    }
  }
} finally {
  await stopPreview();
}
process.exit(code);
