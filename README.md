# quill

Quill is a browser notes app. You write markdown, see it rendered beside the editor, and keep your notes in the browser's local storage. Notes can be tagged, searched, archived and exported as a zip, and the theme can be toggled between light and dark. The app is a Vite + TypeScript project served under `/quill/`.

## Usage

```sh
pnpm install
pnpm dev      # dev server
pnpm build    # typecheck, then production build into dist/
pnpm test     # vitest run
```

Documentation lives in `.trinity/docs/`, starting at `.trinity/docs/index.md`. To check that every relative link in `AGENTS.md` and the docs resolves, run:

```sh
node scripts/check-doc-links.mjs
```

It prints `OK: <n> relative links in <m> files resolve.` and exits 0, or lists each broken link as `file -> link` and exits 1.

The app is a web app and exports no library API.
