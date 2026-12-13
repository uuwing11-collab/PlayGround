#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
cd "$PROJECT_DIR"

: "${CAPTURE_URL:?Set CAPTURE_URL}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR}"

/usr/bin/time -p mkdir -p "$CAPTURE_DIR"

RUNTIME_DIR_VALUE="${RUNTIME_DIR:-/home/runner/work/_temp/omgithub-runtime}"
export RUNTIME_DIR="$RUNTIME_DIR_VALUE"
export CAPTURE_URL
export CAPTURE_DIR

set +e
/usr/bin/time -p node "$RUNTIME_DIR_VALUE/scripts/default-capture.mjs"
status=$?
set -e

if [[ $status -ne 0 ]]; then
  if [[ $status -eq 75 ]]; then
    exit 75
  fi
  exit 1
fi

for image in final-desktop.png final-mobile.png; do
  if [[ ! -s "$CAPTURE_DIR/$image" ]]; then
    echo "Missing capture: $CAPTURE_DIR/$image" >&2
    exit 1
  fi
done

exit 0
