import { expect, test } from 'claude-code/testing'
import type { Activity, Worker } from '../hooks/domain/worker'
import { accrue, EARN_MS, itemsEarned, mergeTenure, parseTenure } from '../hooks/domain/tenure'

const w = (id: string, activity: Activity): Worker => ({ id, label: id, task: '', activity })

test("R15 a working worker's desk earns the tick; idle, waiting and empty desks do not", () => {
  const desks = [w('a', 'working'), w('b', 'idle'), w('c', 'waiting'), null]
  expect(accrue([10, 20, 30, 40], desks, 500)).toEqual([510, 20, 30, 40])
  expect(accrue([], desks, 500)).toEqual([500, 0, 0, 0])
})

test('R15 tenure grows to cover new desks and never shrinks', () => {
  const t = [1, 2]
  expect(accrue(t, [null, null, w('a', 'working')], 5)).toEqual([1, 2, 5])
  expect(accrue([1, 2, 3, 4, 5], [w('a', 'working')], 5)).toEqual([6, 2, 3, 4, 5])
  expect(t).toEqual([1, 2])
})

test('R15 a tick with no working desk leaves tenure as it was, unpadded', () => {
  const t: number[] = []
  expect(accrue(t, [w('a', 'idle'), null, null, null], 5)).toBe(t)
})

test('R16 items earned: none before 2 min, then desk at 2 min, wall at 10 min, floor at 30 min, capped at 3', () => {
  expect(EARN_MS).toEqual([120_000, 600_000, 1_800_000])
  expect(itemsEarned(0)).toBe(0)
  expect(itemsEarned(119_999)).toBe(0)
  expect(itemsEarned(120_000)).toBe(1)
  expect(itemsEarned(599_999)).toBe(1)
  expect(itemsEarned(600_000)).toBe(2)
  expect(itemsEarned(1_799_999)).toBe(2)
  expect(itemsEarned(1_800_000)).toBe(3)
  expect(itemsEarned(1e12)).toBe(3)
})

test('R17 parseTenure: missing or corrupt store gives an empty tenure; bad entries count as 0', () => {
  for (const v of [undefined, null, 'x', { 0: 5 }]) expect(parseTenure(v)).toEqual([])
  expect(parseTenure([1, -5, NaN, Infinity, '3', 2])).toEqual([1, 0, 0, 0, 0, 2])
})

test('R17 mergeTenure keeps the larger total per desk', () => {
  const a = [5, 1]
  const b = [2, 9, 4]
  expect(mergeTenure(a, b)).toEqual([5, 9, 4])
  expect(mergeTenure(b, a)).toEqual([5, 9, 4])
  expect([a, b]).toEqual([[5, 1], [2, 9, 4]])
})
