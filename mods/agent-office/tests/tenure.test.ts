import { expect, test } from 'claude-code/testing'
import type { Activity, Worker } from '../hooks/domain/worker'
import { accrue, EARN_MS, itemsEarned } from '../hooks/domain/tenure'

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
