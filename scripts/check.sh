#!/usr/bin/env bash
# Validate the marketplace, then validate and test each mod.
# Usage: scripts/check.sh [mod-name ...]   (default: every mod)
set -euo pipefail
cd "$(dirname "$0")/.."
mods=("$@")
if [[ ${#mods[@]} -eq 0 ]]; then
  for d in mods/*/; do [[ -d $d ]] && mods+=("$(basename "$d")"); done
fi
# ponytail: strict validation refuses an empty marketplace, so it waits for the first mod.
[[ ${#mods[@]} -eq 0 ]] && { echo "no mods yet"; exit 0; }
claude plugin validate --strict .
for m in "${mods[@]}"; do
  echo "── $m"
  claude plugin validate --strict "mods/$m"
  claude plugin test "mods/$m"
done
