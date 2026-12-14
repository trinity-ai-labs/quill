# Quill

Quill is a calm, client-side Markdown notes app. You write Markdown, see it rendered beside the editor, and your notes stay in the browser's localStorage. There is no backend and no account. Rendering uses markdown-it with CommonMark rules and raw HTML escaped. Notes can also be tagged, searched, archived and exported as a ZIP, and the theme switches between light and dark.

![Quill](docs/screenshot.png)

## Live site

<https://trinity-ai-labs.github.io/quill/>

## Run it

```sh
pnpm install   # install dependencies
pnpm dev       # dev server
pnpm build     # typecheck, then production build into dist/
pnpm test      # vitest run
pnpm check     # format check, lint and typecheck
pnpm probe     # build, serve, and run the browser journey probe
```

`pnpm probe` needs a Chromium binary: `CHROME=/path/to/chromium pnpm probe [screenshot dir]` (falls back to `TRINITY_CHROMIUM_PATH`; exits 2 with a usage message when neither is set).

Other scripts: `pnpm preview` serves the build, `pnpm lint` runs `eslint .`, `pnpm typecheck` runs `tsc --noEmit`, and `pnpm format:check` runs `prettier --check .`.

## Design

Colours, type and spacing are defined in [DESIGN.md](DESIGN.md), the design-token reference.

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
