import { expect, test } from 'claude-code/testing'
import { AISLE, arrange, CUBICLE, MIN_DESKS, officeHeight, type Desks } from '../hooks/domain/seating'
import type { Worker } from '../hooks/domain/worker'

const w = (id: string, activity: Worker['activity'] = 'working'): Worker => ({ id, label: id, task: 't', activity })
const ids = (d: Desks) => d.map((x) => x?.id ?? null)
const pad = (...xs: (string | null)[]) => [...xs, ...Array(MIN_DESKS - xs.length).fill(null)]

test('R6 empty office has MIN_DESKS empty desks', () => {
  expect(arrange([], [])).toEqual(Array(MIN_DESKS).fill(null))
})

test('R5 new workers take lowest free desks in snapshot order', () => {
  expect(ids(arrange([], [w('a'), w('b')]))).toEqual(pad('a', 'b'))
  expect(ids(arrange([w('a'), null, w('c'), null], [w('a'), w('c'), w('d'), w('e')]))).toEqual(pad('a', 'd', 'c', 'e'))
})

test('R5 a desk is appended when none is free', () => {
  const names = Array.from({ length: MIN_DESKS + 1 }, (_, i) => `w${i}`)
  expect(ids(arrange([], names.map((i) => w(i))))).toEqual(names)
})

test('R3 staying workers keep their desk and take their fresh data', () => {
  const out = arrange([w('a'), w('b')], [w('b', 'idle'), w('a')])
  expect(ids(out)).toEqual(pad('a', 'b'))
  expect(out[1]?.activity).toBe('idle')
})

test('R4 leaving frees the desk without moving others', () => {
  expect(ids(arrange([w('a'), w('b'), w('c')], [w('a'), w('c')]))).toEqual(pad('a', null, 'c'))
})

test('R6 trailing empty desks beyond the minimum are removed', () => {
  const many = Array.from({ length: MIN_DESKS + 2 }, (_, i) => w(`w${i}`))
  const last = many[MIN_DESKS]!
  expect(ids(arrange(many, [many[0]!, many[1]!, last]))).toEqual([...pad('w0', 'w1'), last.id])
  expect(ids(arrange(many, [many[0]!]))).toEqual(pad('w0'))
})

test('R6 the office always shows at least three rows of cubicles, and grows past them', () => {
  const rows = (desks: Desks) => (officeHeight(desks.length) - AISLE) / CUBICLE
  const thirteen = Array.from({ length: 13 }, (_, i) => w(`w${i}`))
  expect(rows(arrange([], []))).toBe(3)
  expect(rows(arrange(thirteen, [w('w0')]))).toBe(3)
  expect(rows(arrange([], thirteen))).toBe(4)
})
