import { expect, test } from 'claude-code/testing'
import { minuteOfDay } from '../hooks/domain/clock'

const H = 3_600_000

// The offset is minutes west of UTC, as Date's getTimezoneOffset() reports it.
test('R20 minute of day is UTC less the offset west of UTC', () => {
  expect(minuteOfDay(12 * H + 30 * 60_000, 0)).toBe(750)
  expect(minuteOfDay(12 * H, 300)).toBe(420) // UTC-5: 07:00
  expect(minuteOfDay(12 * H, -330)).toBe(1050) // UTC+5:30: 17:30
})

test('R20 the sign of the offset decides day or night: 05:00 UTC is 15:00 at UTC+10, 04:00 UTC is 20:00 at UTC-8', () => {
  expect(minuteOfDay(5 * H, -600)).toBe(15 * 60) // a flipped sign reads 19:00
  expect(minuteOfDay(4 * H, 480)).toBe(20 * 60) // a flipped sign reads 12:00
})

test('R20 minute of day wraps past midnight both ways', () => {
  expect(minuteOfDay(2 * H, 300)).toBe(21 * 60) // 21:00 the day before
  expect(minuteOfDay(22 * H, -180)).toBe(60) // 01:00 the day after
  expect(minuteOfDay(3 * 24 * H - 1, 0)).toBe(1439)
})
