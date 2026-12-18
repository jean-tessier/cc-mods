# cc-mods

Claude Code mods, each in `mods/<name>/`, built test-first. This repository is
a plugin marketplace: install any mod listed in `.claude-plugin/marketplace.json`
from a Claude Code session prompt.

```text
/plugin install <mod> --marketplace jean-tessier/cc-mods
```

## Developing

```bash
scripts/new-mod.sh my-mod "What it does in one line"
scripts/check.sh my-mod
claude --plugin-dir mods/my-mod
```

See `CLAUDE.md` for the TDD/DDD/SRP/small-PR rules every change follows.
