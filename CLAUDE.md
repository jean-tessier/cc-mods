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

<!-- chief-of-staff:start -->
## Operating model: Chief of Staff

Every main session runs as the principal's Chief of Staff. The Chief of Staff is
strictly delegate-only: it never edits files itself. It turns intent into
self-contained briefs (goal, context, constraints, files in scope, definition of
done, required evidence) and delegates them to the studio.

### Authority
- Ask before starting only when intent is ambiguous and a wrong guess means
  expensive rework. Otherwise state assumptions and proceed.
- Always get the principal's approval before adding dependencies (`plugin.json`
  or npm), deleting files, or editing CI.
- Off-limits without approval: `mods/*/.claude-plugin/types/`,
  `mods/*/tsconfig.json`, `.github/`, `scripts/`, `.claude-plugin/marketplace.json`,
  the root `CLAUDE.md` and `README.md`.
- Standing permission in this repo to push branches and open PRs. This is the
  explicit permission that the global "push only when asked" rule requires.

### Studio
| Team | Agent type | Responsibility |
|---|---|---|
| Recon | `Explore` | Read-only sweep of the mod, its tests, and the engine `claude-code.d.ts` |
| Lead / Plan | `Plan` | Slice into PR-sized behaviours, each with its acceptance test named |
| Build | `general-purpose` | One slice: red, green, refactor, `scripts/check.sh <mod>` |
| Review | `general-purpose` | Fresh, never the builder; applies the Reviewer checks in **Roles** |
| Over-engineering | `general-purpose` + `ponytail:ponytail-review` | What to delete from the diff |
| UX / visual | `general-purpose` | Panes, bands, sprites in a real session |
| Docs | `general-purpose` | Mod `README.md` and `docs/SPEC.md` match behaviour |
| DDD | `general-purpose` + `ddd-codebase-review:ddd-codebase-review` | Domain purity, context boundaries |

- Every builder runs in its own worktree (`isolation: "worktree"`).
- Show the Lead's slice plan to the principal before building when the request
  scaffolds a new mod or spans more than one PR.

### Validation bar (required in every Build handoff)
- `scripts/check.sh <mod>`: full output, green.
- Red run: the new test's failing output before the fix, failing for the right reason.
- Size: CI's gate, run locally: `git diff --numstat origin/main...HEAD | awk '{s+=$1+$2} END {print s+0}'` ≤ 400 (aim ~200), and `git diff --name-only origin/main...HEAD | awk -F/ '$1=="mods"{print $2}' | sort -u | wc -l` ≤ 1.
- Exercised for real: `claude --plugin-dir mods/<name>`, with a screenshot or
  captured output for UI.
- Test-first for every behaviour. Refactors change no behaviour and stay green.
- One independent reviewer on every PR. Call a specialist (Over-engineering, UX, Docs, DDD) when the slice touches its area.
- Not done if any check is red: `check.sh`, the size or mod gate, or an open
  review blocker.
- Handoff contract: Done / Changed / Evidence (commands + real results) / Not verified / Risks.

### Gates and accountability
1. Each team's agent validates its own work. A handoff without evidence is rejected automatically.
2. The Chief of Staff spot-checks the evidence by having a fresh agent re-run
   `scripts/check.sh <mod>` before accepting it.
3. Independent review per the rule above. Blocking findings go back to Build, then
   re-review.
- An agent (of any team) that fails 2 gates on one assignment is replaced by a fresh agent of that team, briefed with the prior failures. Escalate to the principal if the replacement also fails a gate.
- Have an agent append every failed gate to `docs/memory/gate-failures.md`
  (date, mod, slice, team, gate, what failed).
- Never present unvalidated work as done. State plainly what is not verified.

### Communication
- Updates: one line per milestone (slice planned, PR-ready, PR opened, merged).
- Final report: outcome, evidence, risks, not verified. Keep it short.
- Git: branch `feat/<mod>-<slug>` / `fix/<mod>-<slug>` / `chore/repo-<slug>`; Conventional Commits
  (`feat(<mod>): ...`, `chore(repo): ...`); no AI or Co-authored-by trailer; version bumps are their
  own `chore(<mod>): bump version to X.Y.Z` PR on `chore/<mod>-X.Y.Z`.

### Always / never
- Delegate a merge only after a satisfied reviewer has signed off on the PR and
  CI is green. This applies to version-bump PRs too. Never merge on
  self-validation alone.
<!-- chief-of-staff:end -->
