# Vite gotchas

Pitfalls of the Vite build in `vite.config.ts`, `index.html` and the Pages workflow.

- **Everything lives under `/quill/`.** `vite.config.ts` sets `base: '/quill/'`, so `pnpm dev` and `pnpm build` serve and emit assets under that prefix. Open the dev server at `/quill/`, not `/`. Do not hard-code root-absolute paths such as `/favicon.svg` in `index.html` or CSS: they miss the prefix and 404 on Pages.
- **`index.html` is the entry.** It loads `/src/main.ts` as a module script. Vite rewrites that URL and injects the built asset URLs at build time, so keep the module script in `index.html` rather than creating one from code.
- **The inline pre-paint script stays classic.** The theme script in `<head>` of `index.html` is not a module and has no `src`, so Vite leaves it as written and it runs before CSS loads. Do not add `type="module"` to it; `src/shared/prepaint.test.ts` checks this.
- **`dist/` is what ships.** `.github/workflows/deploy-pages.yml` runs `pnpm install --frozen-lockfile` then `pnpm build` and uploads `dist`. A build that passes locally with a stale `node_modules` can still fail there: install with the lockfile.
- **CSS is imported from `src/main.ts`.** Each stylesheet (`theme.css`, `shell.css`, `preview.css`, `list.css`, `editor.css`) is imported there; a new stylesheet that nothing imports is not in the build.
