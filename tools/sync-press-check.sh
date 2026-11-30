#!/usr/bin/env bash
# Keep the standalone Press Check plugin identical to the copy inside Gimongo Me.
# Usage: tools/sync-press-check.sh   (run from the repo root; Gimongo Me's copy is the source)
set -euo pipefail
src="plugins/gimongo-me/skills/press-check"
dst="plugins/press-check/skills/press-check"
[ -d "$src" ] || { echo "Run from the repo root." >&2; exit 1; }
rm -rf "$dst" && cp -R "$src" "$dst"
echo "Synced $src -> $dst"
