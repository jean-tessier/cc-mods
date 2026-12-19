import { expect, test } from 'claude-code/testing'
import { needsRedraw } from '../hooks/domain/refresh'
import type { Worker } from '../hooks/domain/worker'

const ada: Worker = { id: 'a1', label: 'Ada', task: 'fix bug', activity: 'working' }
const EMPTY = [null, null, null, null]

test('R12 an empty, unchanged office needs no redraw', () => {
  expect(needsRedraw(EMPTY, [null, null, null, null])).toBe(false)
})

test('R12 a worker leaving needs a redraw', () => {
  expect(needsRedraw([ada, null, null, null], EMPTY)).toBe(true)
})

test('R12 any seated worker needs a redraw, to animate', () => {
  expect(needsRedraw([ada, null, null, null], [{ ...ada }, null, null, null])).toBe(true)
})

test('R12 a change in desk count needs a redraw', () => {
  expect(needsRedraw([...EMPTY, null], EMPTY)).toBe(true)
})
