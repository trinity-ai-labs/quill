# TypeScript gotchas

Pitfalls of the compiler settings in `tsconfig.json`.

- **`strict: true`** is on, so `null` and `undefined` must be handled. Looking up a DOM node with `querySelector` gives a possibly-null value: `src/main.ts` guards with `if (app)` and `if (nav)`.
- **No `noUncheckedIndexedAccess`.** Indexing an array gives the element type with no `undefined`; cast explicitly where an index may be missing (see `names[i] as string` in `src/notes/export.ts`).
- **`noEmit: true`.** `tsc` only checks; Vite does the bundling. `pnpm build` typechecks first, so a type error fails the build before any bundle is produced.
- **`isolatedModules: true`.** Re-exporting a type needs `export type`, and files should use `import type` for type-only imports (as `src/main.ts` does for `EditorHandle`).
- **`include` covers `src`, `vite.config.ts` and `vitest.config.ts`.** Tests sit beside the code in `src`, so they are typechecked too. Scripts and probes under `scripts/` and `probes/` are plain `.mjs` and are not checked.
- **`types: ["vite/client"]`** supplies the Vite globals. Adding a package whose types you need globally means adding it to this list.
- **`moduleResolution: bundler`** lets you import without extensions; do not add `.js` suffixes.
