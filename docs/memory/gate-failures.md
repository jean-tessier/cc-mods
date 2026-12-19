# Gate failures

Append-only log of failed validation gates (see the Chief of Staff section in `CLAUDE.md`).

| Date | Mod | Slice | Team | Gate | What failed |
|---|---|---|---|---|---|
| 2026-12-18 | agent-office | S1 cubicle tenure (PR #13) | Build | Gate 2: evidence | Handoff reported `grep -n '$' tenure.ts` → no match/exit 1 as proof of no `$`; that regex matches every line (real result: 14 lines, exit 0). Misreported evidence. Code itself clean (`grep -nF '$'` → exit 1). Strike 1. |
| 2026-12-18 | agent-office | S3 decor survives restarts (PR #16) | Build | Gate 3: review | Tests did not pin R17: mutants with a global key, a hardcoded key, no merge on flush, no `ifVersion`, and `flushed` set on `isSet: false` all passed; "stored per project" was vacuous. Fixed in round 2 with mutant-verified tests. Strike 1. |
| 2026-12-18 | agent-office | S3 decor survives restarts (PR #16) | Build | Process: pushed red | Commit 1235ad3 was pushed while `scripts/check.sh` was red (TS2345 under validate --strict); commit and push were chained with `;`. Fixed by 4a854ee; squash-merged, so main is clean. Self-reported; recorded as a slip, not a strike. |
