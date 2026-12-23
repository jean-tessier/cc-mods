import { expect, test } from 'claude-code/testing'
import { legend } from '../hooks/domain/legend'
import { SHIRTS } from '../hooks/domain/sprites'
import type { Activity, Worker } from '../hooks/domain/worker'

const w = (label: string, task: string, activity: Activity = 'working'): Worker => ({ id: label, label, task, activity })

test('R10 one line per occupied desk, numbered by desk, coloured by shirt', () => {
  const lines = legend([w('Ada', 'fix bug'), null, w('Explore', 'find files'), null])
  expect(lines).toEqual([
    { color: SHIRTS[0 % SHIRTS.length], text: '1 Ada · working · fix bug' },
    { color: SHIRTS[2 % SHIRTS.length], text: '3 Explore · working · find files' },
  ])
})

test('R10 empty office has no lines', () => {
  expect(legend([null, null, null, null])).toEqual([])
})

test('R10 shirt colours wrap past the last shirt: desk 9 takes the first, desk 10 the second', () => {
  const lines = legend([...Array(8).fill(null), w('Ada', 'a'), w('Bo', 'b')])
  expect(lines.map(l => l.color)).toEqual([0xe53935, 0x1e88e5])
})

test('R10 each line says working, waiting or idle, before the task', () => {
  const lines = legend([w('Ada', 'find files'), w('Bob', 'review', 'waiting'), w('Cy', 'tidy up', 'idle')])
  expect(lines).toEqual([
    { color: 0xe53935, text: '1 Ada · working · find files' },
    { color: 0x1e88e5, text: '2 ! Bob · waiting · review' },
    { color: 0x43a047, text: '3 Cy · idle · tidy up' },
  ])
})
