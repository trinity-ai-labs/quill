# Quill

Quill is a browser notes app: write markdown, see it rendered, keep notes in local storage. This package is the Vite + TypeScript web app, served under `/quill/`.

## Rules

- Use `var(--role)` tokens from `src/shared/theme.css`, never literal colours; `DESIGN.md` is the design source.
- `notes`, `editor` and `preview` import only from `src/shared/`; only `src/main.ts` composes them.
- A `*.test.ts` file sits beside the code it covers.
- Versions come from `package.json` and `pnpm-lock.yaml`.
- [Tests](rules/tests.md)

## Commands

- `pnpm dev`: dev server
- `pnpm build`: typecheck then production build into `dist/` (assets under `/quill/`)
- `pnpm test`: vitest run
- `pnpm lint`, `pnpm typecheck`, `pnpm format:check`: eslint, `tsc --noEmit`, prettier check
- `pnpm check`: format check, lint and typecheck together
- `pnpm probe`: builds, serves the build with `vite preview` and drives the select-mode journey on a real Chromium (`CHROME=<chromium> pnpm probe`)
- `pnpm docs:check`: checks every relative link in `AGENTS.md` and `.trinity/docs/` resolves; exits 1 and prints `file -> link` for each broken one

## Guide

- [Project layout and shell](tech-guide/app/layout.md)
- [Editor and autosave](tech-guide/editor/editor.md)
- [Markdown preview](tech-guide/app/preview.md)
- [Notes store and list](tech-guide/notes/store.md)
- [Note tags](tech-guide/notes/tags.md)
- [Archived notes](tech-guide/notes/archive.md)
- [Select mode and bulk archive](tech-guide/notes/select-mode.md)
- [Searching the note list](tech-guide/notes/search.md)
- [Filtering the note list by tag](tech-guide/notes/tag-filter.md)
- [Exporting notes](tech-guide/notes/export.md)
- [Theme toggle](tech-guide/theme/toggle.md)
- [Deploying to GitHub Pages](tech-guide/deploy/pages.md)
- [Pull request checks and the gate](tech-guide/deploy/checks.md)

## Gotchas

- [Vite](gotchas/vite.md)
- [TypeScript](gotchas/typescript.md)
- [markdown-it](gotchas/markdown-it.md)
- [fflate](gotchas/fflate.md)
- [Vitest and happy-dom](gotchas/vitest-happy-dom.md)
- [localStorage](gotchas/localstorage.md)

## User guide

- [Writing and managing notes](user-guide/notes/notes.md)
- [Tags](user-guide/organising/tags.md)
- [Searching notes](user-guide/organising/search.md)
- [Archiving and restoring](user-guide/organising/archive.md)
- [Select mode](user-guide/organising/select-mode.md)
- [Exporting and backing up](user-guide/settings/export.md)
- [Theme](user-guide/settings/theme.md)
