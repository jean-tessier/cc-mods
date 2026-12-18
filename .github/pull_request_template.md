## Behaviour

<!-- One sentence: what the mod now does that it didn't. One behaviour per PR. -->

## Test that drove it

<!-- tests/... : the test you saw fail first. -->

## Checklist

- [ ] Touches one mod (or only repo tooling)
- [ ] Red seen before green
- [ ] `hooks/domain/` has no `$` / engine imports; `register.ts` has no rules
- [ ] `scripts/check.sh <mod>` passes
