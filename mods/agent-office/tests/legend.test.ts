import { expect, test } from 'claude-code/testing'
import { legend, summary } from '../hooks/domain/legend'
import { SHIRTS } from '../hooks/domain/sprites'
import { ACTIVITIES } from '../hooks/domain/worker'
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
    { color: 0x1e88e5, text: '2 Bob · waiting · review' },
    { color: 0x43a047, text: '3 Cy · idle · tidy up' },
  ])
})

test('R10 only a blocked worker is marked !', () => {
  const marked = ACTIVITIES.filter(a => legend([w('Bob', 'review', a)])[0]!.text.includes('!'))
  expect(marked).toEqual(['blocked'])
})

test('R32 the summary counts agents by state, leaving out states nobody is in', () => {
  const idle = w('Cy', 'c', 'idle'), waiting = w('Bob', 'b', 'waiting')
  expect([
    [null, null],
    [null, w('Ada', 'a')],
    [idle, w('Ada', 'a'), null, w('Bo', 'b')],
    [idle, waiting, w('Ada', 'a')],
  ].map(summary)).toEqual([
    'Office: no agents at work',
    'Office: 1 agent, 1 working',
    'Office: 3 agents, 2 working, 1 idle',
    'Office: 3 agents, 1 working, 1 waiting, 1 idle',
  ])
})

test('R10 a blocked line reads needs you: Write', () => {
  expect(legend([null, { ...w('Bob', 'review', 'blocked'), tool: 'Write' }])).toEqual([{ color: 0x1e88e5, text: '2 ! Bob · needs you: Write · review' }])
})

test('R32 the summary counts blocked agents first, as needing you', () => {
  const blocked = w('Bob', 'b', 'blocked')
  expect([[w('Ada', 'a'), blocked], [blocked, blocked]].map(summary)).toEqual([
    'Office: 2 agents, 1 needs you, 1 working',
    'Office: 2 agents, 2 need you',
  ])
})
