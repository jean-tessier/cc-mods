import { expect, test } from 'claude-code/testing'
import { toWorker, type AgentSnapshot } from '../hooks/domain/worker'

const snap = (status: string, extra: Partial<AgentSnapshot> = {}): AgentSnapshot =>
  ({ id: 'a1', type: 'Explore', description: 'find files', status, ...extra })

test('R1 running is working, waiting is waiting, idle and pending are idle', () => {
  expect(toWorker(snap('running'))?.activity).toBe('working')
  expect(toWorker(snap('waiting'))?.activity).toBe('waiting')
  expect(toWorker(snap('idle'))?.activity).toBe('idle')
  expect(toWorker(snap('pending'))?.activity).toBe('idle')
})

test('R1 finished and unknown statuses are not workers', () => {
  for (const s of ['completed', 'failed', 'killed', 'bogus']) expect(toWorker(snap(s))).toBeUndefined()
})

test('R2 label is name when given, else type; task is description', () => {
  expect(toWorker(snap('running', { name: 'Ada' }))).toEqual({ id: 'a1', label: 'Ada', task: 'find files', activity: 'working' })
  expect(toWorker(snap('running'))?.label).toBe('Explore')
})

test('R33 a running agent with an open ask is blocked, and names the tool', () => {
  expect(toWorker(snap('running'), 'Write')).toEqual({ id: 'a1', label: 'Explore', task: 'find files', activity: 'blocked', tool: 'Write' })
})

test('R33 an ended agent is never blocked', () => {
  for (const s of ['completed', 'failed', 'killed']) expect(toWorker(snap(s), 'Write')).toBeUndefined()
})
