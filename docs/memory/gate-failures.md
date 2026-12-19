# Gate failures

Append-only log of failed validation gates (see the Chief of Staff section in `CLAUDE.md`).

| Date | Mod | Slice | Team | Gate | What failed |
|---|---|---|---|---|---|
| 2026-12-18 | agent-office | S1 cubicle tenure (PR #13) | Build | Gate 2: evidence | Handoff reported `grep -n '$' tenure.ts` → no match/exit 1 as proof of no `$`; that regex matches every line (real result: 14 lines, exit 0). Misreported evidence. Code itself clean (`grep -nF '$'` → exit 1). Strike 1. |
