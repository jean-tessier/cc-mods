import { expect, test } from 'claude-code/testing'
import { legend } from '../hooks/domain/legend'
import { SHIRTS } from '../hooks/domain/sprites'
import type { Worker } from '../hooks/domain/worker'

const w = (label: string, task: string): Worker => ({ id: label, label, task, activity: 'working' })

test('R10 one line per occupied desk, numbered by desk, coloured by shirt', () => {
  const lines = legend([w('Ada', 'fix bug'), null, w('Explore', 'find files'), null])
  expect(lines).toEqual([
    { color: SHIRTS[0 % SHIRTS.length], text: '1 Ada · fix bug' },
    { color: SHIRTS[2 % SHIRTS.length], text: '3 Explore · find files' },
  ])
})

test('R10 empty office has no lines', () => {
  expect(legend([null, null, null, null])).toEqual([])
})
