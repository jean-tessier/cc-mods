import { expect, test } from 'claude-code/testing'
import { arrange, MIN_DESKS, type Desks } from '../hooks/domain/seating'
import type { Worker } from '../hooks/domain/worker'

const w = (id: string, activity: Worker['activity'] = 'working'): Worker => ({ id, label: id, task: 't', activity })
const ids = (d: Desks) => d.map((x) => x?.id ?? null)

test('R6 empty office has MIN_DESKS empty desks', () => {
  expect(arrange([], [])).toEqual(Array(MIN_DESKS).fill(null))
})

test('R5 new workers take lowest free desks in snapshot order', () => {
  expect(ids(arrange([], [w('a'), w('b')]))).toEqual(['a', 'b', null, null])
  expect(ids(arrange([w('a'), null, w('c'), null], [w('a'), w('c'), w('d'), w('e')]))).toEqual(['a', 'd', 'c', 'e'])
})

test('R5 a desk is appended when none is free', () => {
  expect(ids(arrange([], ['a', 'b', 'c', 'd', 'e'].map((i) => w(i))))).toEqual(['a', 'b', 'c', 'd', 'e'])
})

test('R3 staying workers keep their desk and take their fresh data', () => {
  const out = arrange([w('a'), w('b')], [w('b', 'idle'), w('a')])
  expect(ids(out)).toEqual(['a', 'b', null, null])
  expect(out[1]?.activity).toBe('idle')
})

test('R4 leaving frees the desk without moving others', () => {
  expect(ids(arrange([w('a'), w('b'), w('c')], [w('a'), w('c')]))).toEqual(['a', null, 'c', null])
})

test('R6 trailing empty desks beyond the minimum are removed', () => {
  const six = ['a', 'b', 'c', 'd', 'e', 'f'].map((i) => w(i))
  expect(ids(arrange(six, [w('a'), w('b'), w('e')]))).toEqual(['a', 'b', null, null, 'e'])
  expect(ids(arrange(six, [w('a')]))).toEqual(['a', null, null, null])
})
