#!/usr/bin/env bash
# Restore script: re-enables all disabled apps, restores the stock Google TV Home launcher,
# and resets Private DNS back to automatic.
# Usage:
#   ./restore.sh <TV_IP>
# Example:
#   ./restore.sh 192.168.31.203
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_DIR="$SCRIPT_DIR/cleanyourtv"
LIST="$REPO_DIR/work/debloat-axso2.txt"

if [ -n "${1:-}" ]; then
  export TV_HOST="$1"
  unset TV_PORT || true
elif [ -z "${TV_HOST:-}" ]; then
  echo "Usage: $0 <TV_IP>" >&2
  echo "Example: $0 192.168.31.203" >&2
  exit 2
fi

PY="$REPO_DIR/tools/venv/bin/python"
if [ ! -x "$PY" ]; then
  echo "Python venv not found at $PY" >&2
  exit 1
fi

echo "Restoring disabled apps and stock launcher on $TV_HOST..."
"$REPO_DIR/tools/restore.sh" "$LIST" "com.google.android.tvlauncher"

echo "Restoring Private DNS setting to automatic (opportunistic)..."
"$PY" -I "$REPO_DIR/tools/tv.py" 'settings put global private_dns_mode opportunistic'

echo "Done! Everything from $LIST and the stock launcher have been restored."
