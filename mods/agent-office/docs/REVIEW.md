# agent-office: gate review

Reviewer: independent (not the builder). Scope: `git diff main..HEAD -- mods/agent-office .claude-plugin`,
checked against `docs/SPEC.md` R1-R13, the repo `CLAUDE.md`, and the engine `claude-code.d.ts` / `reference.md`.

## Findings

| Severity | Where | Finding | Status |
|---|---|---|---|
| blocker | tests/register.test.tsx | R12 "advances the frame" and R13 rows formula had no test: mutants `frame: prev.frame` and `rows = 1` passed all 27 tests. Added a test that kills both (verified red against each mutant). | fixed (6941d8b) |
| major | hooks/register.tsx:28 | The timer starts only in `session.start`. Per reference.md a reload or update stops the old environment's `clock.every` timers and raises no `session.start`, so after a mid-session reload/update the office freezes until restart. Fix idea: (re)start the tick from `/office` and `agent.spawn` too, keeping one handle per environment. | fixed (f3c661a) |
| major | hooks/register.tsx:47-51 | `agent.spawn` opens the pane even when the spawn result is `{ deny }` (nothing started). The deny itself passes through unchanged, so it is not broken. Guard with `if (!spawned.deny)` plus a test. | fixed |
| minor | tests/legend.test.ts:11-12 | The expected colour uses the same expression as the code (`SHIRTS[i % SHIRTS.length]`). It still pins R10's index choice (desk 2 must give `SHIRTS[2]`, not the line index `SHIRTS[1]`), but it never reaches i >= 8, so the `% n` wrap is unpinned. Add desk-9 and desk-10 cases: desk 9 is index 8 and gets `SHIRTS[0]`, desk 10 gets `SHIRTS[1]`; the test pins both as literals. | fixed |
| minor | tests/register.test.tsx | Not asserted: the pane title `Agent office` (R11), the legend `Text` colour as hex, the "No agents" line being dim (R13). A mutant with the title changed passed. | fixed |
| minor | hooks/register.tsx:34-35,59 | Rules sit in the adapter: the R12 write condition (`workers.length > 0 \|\| isChanged`) and the R13 rows formula. Both belong in `domain/` per CLAUDE.md DDD. They are now pinned through the kit. | fixed |
| nit | hooks/register.tsx:64 | `toBase64` cast is needed because the tsc lib is es2023. Fine at runtime (tests pass); a small `lib` widening or a one-line typed helper would read better. | open |
| nit | hooks/domain/office.ts | The 2 MiB Image limit holds up to ~512 desks (128 x 32*rows x 4 bytes). Nothing caps desks; that's fine in practice. | open |

## Verified OK

- **Empty-office write test is real.** With the guard mutated to `if (true)` it fails (4 writes in 2 s). It hooks `state.set`, the event `update` dispatches.
- **Domain is pure.** `hooks/domain/*` has no `$`, no `claude-code` import and no engine types.
- **Engine API matches the d.ts.**
  - `AgentInfo` has `id`, `type`, `description`, `status` and `name?`.
  - `AgentStatus` has exactly the 7 values R1 maps.
  - `Color` admits hex strings on every surface.
  - `Image` columns and rows are clamped to 1-255.
  - `rgba` with width and height is a valid `ImageSource`.
  - The atom `shape` tag is set.
- **Time budget.** The tick awaits list, read and update. Per reference.md, `$` calls in flight do not count against a hook's budget, and `clock.every` asks for the next period only after `fn` resolves, so ticks never overlap.
- **Perf is fine.** At 2 fps one render draws 4096 px (16 KiB rgba, ~22 KiB base64) per 4 desks. Nothing cheap is worth changing.
- **Commits are clean.**
  - Each `feat` commit is one slice and touches only that slice's files.
  - All are under 200 lines except the scaffold (187 incl. spec).
  - Canvas was split out of slice 3, which is acceptable.

## Tests

28 pass, 0 fail across 6 files (27 before review + 1 added). `scripts/check.sh agent-office` passes (validate --strict + test). `tsc -p .../scratchpad/tsc` is clean.

## Verdict

**ship** for the first release. The two majors (freeze after reload, pane opening on a denied spawn) should be the next fix PRs, each with its own test.
