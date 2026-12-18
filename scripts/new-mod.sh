#!/usr/bin/env bash
# Usage: scripts/new-mod.sh <kebab-name> "<one-line description>"
set -euo pipefail
name=${1:?name}; desc=${2:?description}
[[ $name =~ ^[a-z][a-z0-9-]*$ ]] || { echo "name must be kebab-case" >&2; exit 1; }
root=$(cd "$(dirname "$0")/.." && pwd); dest=$root/mods/$name
[[ -e $dest ]] && { echo "$dest exists" >&2; exit 1; }
cp -R "$root/templates/mod" "$dest"
grep -rl __NAME__ "$dest" | xargs perl -pi -e "s/__NAME__/$name/g"
NAME=$name DESC=$desc node -e '
  const fs = require("fs"), m = process.argv[1], p = process.argv[2]
  const j = JSON.parse(fs.readFileSync(p)); j.description = process.env.DESC
  fs.writeFileSync(p, JSON.stringify(j, null, 2) + "\n")
  const k = JSON.parse(fs.readFileSync(m))
  k.plugins.push({ name: process.env.NAME, source: "./mods/" + process.env.NAME })
  k.plugins.sort((a, b) => a.name.localeCompare(b.name))
  fs.writeFileSync(m, JSON.stringify(k, null, 2) + "\n")
' "$root/.claude-plugin/marketplace.json" "$dest/.claude-plugin/plugin.json"
echo "Created mods/$name. Its test is red on purpose: make it describe real behaviour, then go green."
