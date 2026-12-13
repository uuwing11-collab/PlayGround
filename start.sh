#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

export PORT="${PORT:-3000}"
export STATIC_DIR="$PROJECT_DIR/dist"

/usr/bin/time -p npm install --no-audit --no-fund

/usr/bin/time -p mkdir -p "$STATIC_DIR"
/usr/bin/time -p cp -f "$PROJECT_DIR/index.html" "$STATIC_DIR/index.html"

if [[ -n "${OPENCODE_WEB_DIR:-}" ]]; then
  /usr/bin/time -p mkdir -p "$OPENCODE_WEB_DIR"
  /usr/bin/time -p /usr/bin/printf '{"project":"%s","directory":"%s"}' "$PROJECT_DIR" "$STATIC_DIR" > "$OPENCODE_WEB_DIR/deployment-output.json"
fi

if [[ -z "${RUNNER_TEMP:-}" ]]; then
  RUNNER_TEMP="/home/runner/work/_temp"
fi
METADATA_DIR="${OPENCODE_WEB_DIR:-$RUNNER_TEMP/omgithub-web}"
/usr/bin/time -p mkdir -p "$METADATA_DIR"
/usr/bin/time -p /usr/bin/printf '{"project":"%s","directory":"%s"}' "$PROJECT_DIR" "$STATIC_DIR" > "$METADATA_DIR/deployment-output.json"

exec /usr/bin/time -p node server.mjs
