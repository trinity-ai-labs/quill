# quill

Quill is a browser notes app. You write markdown, see it rendered beside the editor, and keep your notes in the browser's local storage. Notes can be tagged, searched, archived and exported as a zip, and the theme can be toggled between light and dark. The app is a Vite + TypeScript project served under `/quill/`.

## Usage

```sh
pnpm install
pnpm dev      # dev server
pnpm build    # typecheck, then production build into dist/
pnpm test     # vitest run
```

The shell fits the viewport: a sidebar of compact note rows (title truncated with the full title in a tooltip, compact tags), an editor, and a preview with a hint. The app ships a `favicon.svg`.

## Scripts

| Command             | What it does                                                                                |
| ------------------- | ------------------------------------------------------------------------------------------- |
| `pnpm dev`          | dev server                                                                                  |
| `pnpm build`        | typecheck, then production build into `dist/`                                               |
| `pnpm preview`      | serve the build                                                                             |
| `pnpm test`         | vitest run                                                                                  |
| `pnpm lint`         | `eslint .`                                                                                  |
| `pnpm typecheck`    | `tsc --noEmit`                                                                              |
| `pnpm format:check` | `prettier --check .`                                                                        |
| `pnpm check`        | format check, lint and typecheck in order                                                   |
| `pnpm probe`        | build, serve with `vite preview`, run `probes/select-mode.mjs` in Chromium, stop the server |

`pnpm probe` needs a Chromium binary: `CHROME=/path/to/chromium pnpm probe [screenshot dir]` (falls back to `TRINITY_CHROMIUM_PATH`; exits 2 with a usage message when neither is set). It exits with the probe's exit code. Not run here: the sandbox blocks loopback connections.

## Source layout

- `src/notes/`: note store and list
- `src/editor/`: editor and autosave
- `src/preview/`: markdown preview
- `src/shared/`: theme tokens and shell styles
- `src/main.ts`: composes the modules

Documentation lives in `.trinity/docs/`, starting at `.trinity/docs/index.md`. To check that every relative link in `AGENTS.md` and the docs resolves, run:

```sh
node scripts/check-doc-links.mjs
```

It prints `OK: <n> relative links in <m> files resolve.` and exits 0, or lists each broken link as `file -> link` and exits 1.

The app is a web app and exports no library API.
