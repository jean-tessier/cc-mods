import { expect, test } from 'claude-code/testing'
import { needsRedraw, redraw } from '../hooks/domain/refresh'
import type { Worker } from '../hooks/domain/worker'

const ada: Worker = { id: 'a1', label: 'Ada', task: 'fix bug', activity: 'working' }
const EMPTY = [null, null, null, null]

test('R12 an empty, unchanged office needs no redraw', () => {
  expect(needsRedraw(EMPTY, [null, null, null, null])).toBe(false)
})

test('R12 a worker leaving needs a redraw', () => {
  expect(needsRedraw([ada, null, null, null], EMPTY)).toBe(true)
})

const idle: Worker = { ...ada, activity: 'idle' }

test('R12 a working worker keeps the office redrawing, to animate', () => {
  expect(needsRedraw([ada, null, null, null], [{ ...ada }, null, null, null])).toBe(true)
})

test('R12 a waiting worker keeps the office redrawing', () => {
  const waiting: Worker = { ...ada, activity: 'waiting' }
  expect(needsRedraw([waiting, null, null, null], [{ ...waiting }, null, null, null])).toBe(true)
})

test('R12 an idle worker on unchanged desks needs no redraw', () => {
  expect(needsRedraw([idle, null, null, null], [{ ...idle }, null, null, null])).toBe(false)
})

test('R12 an idle worker that starts working needs a redraw', () => {
  expect(needsRedraw([idle, null, null, null], [ada, null, null, null])).toBe(true)
})

test('R12 an idle desk whose label or task changes needs a redraw', () => {
  expect(needsRedraw([idle, null, null, null], [{ ...idle, label: 'Bob' }, null, null, null])).toBe(true)
  expect(needsRedraw([idle, null, null, null], [{ ...idle, task: 'other' }, null, null, null])).toBe(true)
})

test('R12 a change in desk count needs a redraw', () => {
  expect(needsRedraw([...EMPTY, null], EMPTY)).toBe(true)
})

test('R12 a new local minute redraws an unchanged office, sky only', () => {
  expect(redraw(EMPTY, [null, null, null, null], 600, 601)).toBe('sky')
})

test('R12 the same local minute on an unchanged office needs no redraw', () => {
  expect(redraw([idle, null, null, null], [{ ...idle }, null, null, null], 600, 600)).toBe('none')
})

test('R12 an office that needs a redraw redraws in full, whatever the minute', () => {
  expect(redraw([ada, null, null, null], [{ ...ada }, null, null, null], 600, 600)).toBe('office')
  expect(redraw(EMPTY, [ada, null, null, null], 600, 601)).toBe('office')
})

test('R12 a sky not yet drawn by the timer needs a sky redraw', () => {
  expect(redraw(EMPTY, [null, null, null, null], null, 0)).toBe('sky')
})
