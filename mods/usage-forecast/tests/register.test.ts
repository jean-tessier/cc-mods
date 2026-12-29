import { expect, mock, test } from 'claude-code/testing'

const NOW = Date.UTC(2026, 0, 15, 12)
const FIVE_HOUR = { kind: 'five_hour', percentUsed: 75, resetsAt: new Date(NOW + 2 * 3_600_000).toISOString() }

test('a measurement pins the usage line, clears it when there is nothing to show, and passes on', async ($, on) => {
  mock.clock(on, { now: NOW })
  const pinned: unknown[] = []
  on('ui.status', (_, e) => { pinned.push(e.text); return { value: undefined } })
  on('session.measure', (_, e) => ({ changed: e.changed }))

  const measure = (rateLimits: (typeof FIVE_HOUR)[]) =>
    $.session.measure({ context: { window: 200_000 }, rateLimits, changed: ['rateLimits'] })

  expect(await measure([FIVE_HOUR])).toEqual({ changed: ['rateLimits'] })
  await measure([])

  expect(pinned).toEqual(['5h 75% · out in ~1h (resets in 2h)', undefined])
})
