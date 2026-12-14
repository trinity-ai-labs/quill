# Pull request checks and the gate

Two workflows in `.github/workflows/` run the project's checks. Every `uses:` in every workflow, deploy included, is pinned to a full commit SHA with the version in a trailing comment.

## Checks on pull requests

`checks.yml` runs on `pull_request` into `dev` and `release/**` only. It installs with `pnpm install --frozen-lockfile` (pnpm 10, Node 22), then runs `pnpm check` (format check, lint, typecheck) and `pnpm test`. It holds `contents: read`.

## Gate

`trinity-gate.yml` runs only on `workflow_dispatch`. Its optional `runs_on` input names the runner label; empty means `ubuntu-latest`. Steps: install, `pnpm check`, `pnpm test`, `pnpm build`, then `pnpm probe` (`scripts/probe.mjs`) with the `CHROME` env var set to the Chrome path installed by `browser-actions/setup-chrome`.

## Timeouts

Every job sets `timeout-minutes`: 10 for `checks.yml` and 20 for `trinity-gate.yml`.
