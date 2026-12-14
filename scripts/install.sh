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
# Replace each managed skill directory. `cp -R src dest/` nests dest/<id>/<id>
# when the target already exists, which silently leaves stale definitions loaded.
for src in "$ROOT"/skills/*; do
  id="$(basename "$src")"
  target="$DEST/skills/$id"
  rm -rf "$target"
  cp -R "$src" "$target"
done
cp "$ROOT"/agents/*.md "$DEST/agents/"
echo "Installed ($MODE) into $DEST"
echo "Run /reload in OpenCode."
