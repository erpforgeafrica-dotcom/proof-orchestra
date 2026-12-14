#!/usr/bin/env bash
# Usage: bash scripts/install.sh global | bash scripts/install.sh project /path/to/project
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
MODE="${1:?usage: install.sh global|project <dir>}"

if [ "$MODE" = "global" ]; then
  DEST="$HOME/.config/opencode"
elif [ "$MODE" = "project" ]; then
  DEST="${2:?project directory required}/.opencode"
else
  echo "Unknown mode: $MODE" >&2; exit 2
fi

mkdir -p "$DEST/skills" "$DEST/agents"
cp -R "$ROOT"/skills/* "$DEST/skills/"
cp "$ROOT"/agents/*.md "$DEST/agents/"
echo "Installed ($MODE) into $DEST"
echo "Run /reload in OpenCode."
