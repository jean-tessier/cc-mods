import { expect, test } from 'claude-code/testing'
import { minuteOfDay } from '../hooks/domain/clock'

const H = 3_600_000

test('R20 minute of day is UTC shifted by the offset east of UTC', () => {
  expect(minuteOfDay(12 * H + 30 * 60_000, 0)).toBe(750)
  expect(minuteOfDay(12 * H, -300)).toBe(420) // UTC-5: 07:00
  expect(minuteOfDay(12 * H, 330)).toBe(1050) // UTC+5:30: 17:30
})

test('R20 minute of day wraps past midnight both ways', () => {
  expect(minuteOfDay(2 * H, -300)).toBe(21 * 60) // 21:00 the day before
  expect(minuteOfDay(22 * H, 180)).toBe(60) // 01:00 the day after
  expect(minuteOfDay(3 * 24 * H - 1, 0)).toBe(1439)
})
