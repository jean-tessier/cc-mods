import { expect, test } from 'claude-code/testing'
import { usageLine } from '../hooks/domain/forecast'

const M = 60_000
const H = 60 * M
const NOW = Date.UTC(2026, 0, 15, 12)
const limit = (kind: string, percentUsed: number, resetsIn: number) =>
  ({ kind, percentUsed, resetsAt: new Date(NOW + resetsIn).toISOString() })

test('75% used 3h into a 5h window shows "out in ~1h"', () => {
  expect(usageLine([limit('five_hour', 75, 2 * H)], NOW)).toBe('5h 75% · out in ~1h (resets in 2h)')
})

test('80% used 5 days into a 7-day window shows "out in ~1d6h"', () => {
  expect(usageLine([limit('seven_day', 80, 48 * H)], NOW)).toBe('7d 80% · out in ~1d6h (resets in 2d)')
})

test('a window that resets before it runs out lasts until reset', () => {
  expect(usageLine([limit('seven_day', 31, 84 * H)], NOW)).toBe('7d 31% · lasts until reset')
  expect(usageLine([limit('five_hour', 50, 2.5 * H)], NOW)).toBe('5h 50% · lasts until reset') // a tie
  expect(usageLine([limit('five_hour', 0, 2 * H)], NOW)).toBe('5h 0% · lasts until reset')
})

test('under 5% of the window elapsed it is too early to forecast', () => {
  expect(usageLine([limit('five_hour', 3, 5 * H - 14 * M)], NOW)).toBe('5h 3%')
  expect(usageLine([limit('five_hour', 3, 5 * H - 15 * M)], NOW)).toBe('5h 3% · lasts until reset')
})

test('a used-up window says when it is back, however early it ran out', () => {
  expect(usageLine([limit('five_hour', 100, 40 * M)], NOW)).toBe('5h out · back in 40m')
  expect(usageLine([limit('five_hour', 104, 5 * H - 10 * M)], NOW)).toBe('5h out · back in 4h50m')
})

test('without a usable reset time only the percentage shows', () => {
  expect(usageLine([{ kind: 'five_hour', percentUsed: 42 }], NOW)).toBe('5h 42%')
  expect(usageLine([{ kind: 'five_hour', percentUsed: 42, resetsAt: 'soon' }], NOW)).toBe('5h 42%')
})

test('percentages are whole, and only a used-up window reads 100%', () => {
  expect(usageLine([{ kind: 'five_hour', percentUsed: 23.5 }], NOW)).toBe('5h 24%')
  expect(usageLine([{ kind: 'five_hour', percentUsed: 99.7 }], NOW)).toBe('5h 99%')
  expect(usageLine([{ kind: 'five_hour', percentUsed: 100 }], NOW)).toBe('5h 100%')
})

test('both windows share the line; stale readings and other kinds are left out', () => {
  const week = limit('seven_day', 31, 84 * H)
  expect(usageLine([limit('five_hour', 75, 2 * H), week], NOW))
    .toBe('5h 75% · out in ~1h (resets in 2h) │ 7d 31% · lasts until reset')
  expect(usageLine([limit('five_hour', 75, 0), week, limit('spend_limit', 50, H)], NOW))
    .toBe('7d 31% · lasts until reset')
})

test('nothing to show is undefined, not an empty line', () => {
  expect(usageLine([], NOW)).toBe(undefined)
  expect(usageLine([limit('spend_limit', 50, H)], NOW)).toBe(undefined)
})
