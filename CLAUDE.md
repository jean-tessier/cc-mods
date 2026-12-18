# cc-mods

Monorepo of Claude Code mods (function-hook plugins). The repo root is a
marketplace; each mod is `mods/<name>/`, listed in `.claude-plugin/marketplace.json`.

## Commands

```bash
scripts/new-mod.sh <name> "<description>"   # scaffold + register in marketplace
scripts/check.sh [<name> ...]               # validate --strict + test (all mods by default)
claude plugin test mods/<name>              # tests for one mod
claude --plugin-dir mods/<name>             # run a mod in a real session
```

The API is the engine's `claude-code.d.ts` (load the `plugin-authoring` skill
to get its path; once a mod has loaded it sits in `mods/<name>/.claude-plugin/types/`,
gitignored). Grep it; don't guess.

## How we build

**TDD.** Red → green → refactor, every change. Write the failing test in
`tests/*.test.ts` first (kit: `claude-code/testing`), run it, see it fail
for the right reason, then write the least code that passes. A PR with
behaviour and no test that drove it is not done.

**DDD.** Each mod is one bounded context with one job. Inside it:
- `hooks/domain/` — the model: pure TypeScript, named in the mod's ubiquitous
  language, no `$`, no engine types. Unit-tested directly.
- `hooks/register.ts` — the adapter: subscribes to engine events, maps them to
  domain calls, maps results back to `$`. No business rules. Tested through
  the kit (`$.session.start`, `$.tool.call`, `$.ui.mount`, ...).
- Mods never import from each other. Shared need → a `dependencies` entry in
  `plugin.json`, or copy the few lines. No `shared/` package.

**SRP.** One reason to change per file: one domain concept per `domain/*.ts`,
one event concern per hook. If a file's description needs "and", split it.

**Small PRs.** One mod, one behaviour, per PR; aim under ~200 changed lines
(CI fails over 400). A new mod lands as: (1) scaffold + first red/green
behaviour, (2..n) one behaviour each. Refactors go in their own PR with no
behaviour change. Conventional Commits: `feat(<mod>): ...`, `fix(<mod>): ...`,
`chore(repo): ...`.

## Roles (when work is split across agents)

- **Lead** — slices the request into PR-sized behaviours, each with its
  acceptance test named up front.
- **Builder** — one slice at a time: red, green, refactor, `scripts/check.sh <mod>`.
- **Reviewer** — never the builder. Checks the test drove the code, domain has
  no `$`, adapter has no rules, the diff is one behaviour.
