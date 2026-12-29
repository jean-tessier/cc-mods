import { expect, test } from 'claude-code/testing'
import { duration } from '../hooks/domain/duration'

const M = 60_000
const H = 60 * M
const D = 24 * H

test('durations are compact, two units at most', () => {
  expect(duration(40 * M)).toBe('40m')
  expect(duration(H)).toBe('1h')
  expect(duration(H + 10 * M)).toBe('1h10m')
  expect(duration(D)).toBe('1d')
  expect(duration(2 * D + 3 * H + 20 * M)).toBe('2d3h')
  expect(duration(3 * D)).toBe('3d')
})

test('durations round without overflowing a unit, and never read 0m', () => {
  expect(duration(10_000)).toBe('1m')
  expect(duration(H - 10_000)).toBe('1h')
  expect(duration(2 * D - 10 * M)).toBe('2d')
})
