# Gate failures

Append-only log of failed validation gates (see the Chief of Staff section in `CLAUDE.md`).

| Date | Mod | Slice | Team | Gate | What failed |
|---|---|---|---|---|---|
| 2026-12-18 | agent-office | S1 cubicle tenure (PR #13) | Build | Gate 2: evidence | Handoff reported `grep -n '$' tenure.ts` → no match/exit 1 as proof of no `$`; that regex matches every line (real result: 14 lines, exit 0). Misreported evidence. Code itself clean (`grep -nF '$'` → exit 1). Strike 1. |
| 2026-12-18 | agent-office | S3 decor survives restarts (PR #16) | Build | Gate 3: review | Tests did not pin R17: mutants with a global key, a hardcoded key, no merge on flush, no `ifVersion`, and `flushed` set on `isSet: false` all passed; "stored per project" was vacuous. Fixed in round 2 with mutant-verified tests. Strike 1. |
| 2026-12-18 | agent-office | S3 decor survives restarts (PR #16) | Build | Process: pushed red | Commit 1235ad3 was pushed while `scripts/check.sh` was red (TS2345 under validate --strict); commit and push were chained with `;`. Fixed by 4a854ee; squash-merged, so main is clean. Self-reported; recorded as a slip, not a strike. |
| 2026-12-18 | — (user-level skill `council-of-three`) | council-of-three skill, initial build | Build | Gate 3: review | Independent review returned fix-first. Majors: rebuttal trigger overlapped the 2-1 majority rule; "majority proven wrong" had no next step; a decision the principal named could be skipped as "already decided"; graders mostly tested recall of the skill's own format, and one assertion was added after the runs (26/34 vs 26/33). Fixed in round 2 (84/84 vs 69/84 baseline, 21/21 triggers); re-review: ship. Strike 1. |
| 2026-12-19 | agent-office | S1 window frame + local clock (PR #34) | Build | Gate 3: review | Timezone offset sign was untested: CI runs in UTC and the runner can't fake TZ. Fixed: `minuteOfDay` now takes the raw `getTimezoneOffset()` minutes-west, and pure tests pin +10h and −8h. Residual: an adapter negation mutant survives on UTC CI. Strike 1; no agent replaced. |
| 2026-12-19 | agent-office | S3 sun & moon arcs (PR #36) | Build | Gate 3: review | Placing the bodies on the window was untested. Fixed: added `bodyAt` and placement tests. Strike 1; no agent replaced. |
