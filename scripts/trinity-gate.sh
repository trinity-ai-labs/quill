#!/usr/bin/env bash
# trinity: package=quill
set -euo pipefail
cd "$(dirname "$0")/.."

pnpm install --frozen-lockfile

PORT="${PORT:-5173}"
pnpm run dev --port "$PORT" --strictPort --host 127.0.0.1 &
DEV_PID=$!
trap 'kill "$DEV_PID" 2>/dev/null || true' EXIT

# The Vite base is /quill/, so that is the URL that answers 200.
ready=0
for _ in $(seq 1 60); do
  if curl -fsS -o /dev/null "http://127.0.0.1:$PORT/quill/"; then
    ready=1
    break
  fi
  sleep 1
done
if [ "$ready" != 1 ]; then
  echo "dev server did not become ready on port $PORT within 60s" >&2
  exit 1
fi

pnpm check
pnpm test
