# Vitest and happy-dom gotchas

Pitfalls of the test setup in `vitest.config.ts` (`environment: 'happy-dom'`).

- **happy-dom is not a browser.** It has no real layout, focus handling, text selection or trusted input. Shift-click, Shift+Space and Tab behaviour in select mode can pass in a test and still be wrong in Chromium.
- **Use the probe for real-browser behaviour.** `probes/select-mode.mjs` drives a real Chromium against a running app: `CHROME=<chromium> node probes/select-mode.mjs <app url> [screenshot dir]`. New journey probes go in `probes/` the same way.
- **Tests sit beside the code** (`src/notes/store.test.ts`, and so on). Vitest picks up every `*.test.ts`.
- **localStorage persists inside a test file.** Clear it in `beforeEach` (`localStorage.clear()`, as `src/shared/prepaint.test.ts` does), and remove any `data-theme` attribute you set on `document.documentElement`.
- **Restore spies and fake timers.** Autosave (300 ms) and the undo toast (5 s) use `setTimeout`. Use `vi.useFakeTimers()` and restore with `vi.useRealTimers()` / `vi.restoreAllMocks()` in `afterEach` so one test does not leak into the next.
- **`index.html` is read from disk** by the pre-paint test with a relative path, so run vitest from the repo root.
- **Storage failures are simulated by hand.** Quota errors come from a `setItem` that throws a `QuotaExceededError` (see `src/editor/index.test.ts` and `src/notes/list.test.ts`); happy-dom never fills up on its own.
