import { expect, test } from 'claude-code/testing'
import { decorate, type Decor } from '../hooks/domain/decor'
import { changeChance, DEFAULT_MEAN_FRAMES, redecorate, tickDecor } from '../hooks/domain/redecor'

const mulberry32 = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const changed = (a: Decor, b: Decor) => (['desk', 'wall', 'floor'] as const).filter(s => a[s] !== b[s])
const runs = (d: Decor, n = 300) => { const r = mulberry32(7); return Array.from({ length: n }, () => redecorate(d, r)) }

test('R27 replace swaps one filled slot for a different item from the same catalogue', () => {
  const full: Decor = { desk: 'lamp', wall: 'note', floor: 'bin' } // only replace or remove are allowed
  const replaced = runs(full).filter(n => changed(full, n).every(s => n[s] !== 'none'))
  expect(replaced.length).toBeGreaterThan(0)
  for (const n of replaced) expect(changed(full, n).length).toBe(1)
  expect(new Set(replaced.flatMap(n => changed(full, n))).size).toBe(3)
  const bare: Decor = { desk: 'lamp', wall: 'none', floor: 'none' }
  for (const n of runs(bare).filter(n => n.desk !== 'lamp')) expect(changed(bare, n)).toEqual(['desk'])
})

test('R27 add fills an empty wall or floor slot, and never happens when both are filled', () => {
  const bare: Decor = { desk: 'plant', wall: 'none', floor: 'none' }
  const added = runs(bare).filter(n => n.desk === 'plant')
  expect(added.length).toBeGreaterThan(0)
  for (const n of added) { expect(changed(bare, n).length).toBe(1); expect(n.wall !== 'none' || n.floor !== 'none').toBe(true) }
  const full: Decor = { desk: 'plant', wall: 'picture', floor: 'ficus' }
  const filled = (d: Decor) => [d.wall, d.floor].filter(i => i !== 'none').length
  for (const n of runs(full)) { // only replace or remove: one known slot changes, nothing gets filled
    expect(Object.keys(n).sort()).toEqual(['desk', 'floor', 'wall'])
    expect(changed(full, n).length).toBe(1)
    expect(filled(n)).toBeLessThanOrEqual(filled(full))
  }
})

test('R27 remove empties a wall or floor slot, never the desk, and never happens when both are empty', () => {
  const full: Decor = { desk: 'books', wall: 'pennant', floor: 'cabinet' }
  const removed = runs(full).filter(n => n.wall === 'none' || n.floor === 'none')
  expect(removed.length).toBeGreaterThan(0)
  for (const n of removed) expect(changed(full, n).length).toBe(1)
  for (const n of runs(full)) expect(n.desk as string).not.toBe('none')
  const bare: Decor = { desk: 'books', wall: 'none', floor: 'none' }
  for (const n of runs(bare)) expect(changed(bare, n).length).toBe(1)
})

test('R27 each cubicle changes with chance 1/N per frame: with a seeded random the mean gap is N within 10%', () => {
  const N = 20, r = mulberry32(42), gaps: number[] = []
  let decor = [decorate('desk-0')], last = 0
  for (let f = 1; f <= 40_000; f++) {
    const next = tickDecor(decor, 1, changeChance(N), r)
    if (changed(decor[0]!, next[0]!).length) { gaps.push(f - last); last = f }
    decor = next
  }
  const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length
  expect(Math.abs(mean - N) / N).toBeLessThan(0.1)
})

test('R27 a frame without a change keeps every cubicle\'s decor; new desks start from decorate("desk-<i>")', () => {
  const decor: Decor[] = [{ desk: 'photo', wall: 'none', floor: 'bin' }]
  const frozen = Object.freeze([...decor])
  const next = tickDecor(frozen, 3, 0, () => 0)
  expect(next).toEqual([decor[0], decorate('desk-1'), decorate('desk-2')])
  expect(tickDecor(frozen, 0, 0, () => 0)).toEqual(decor)
  expect(tickDecor(frozen, 1, 1, () => 0.5)[0]).not.toEqual(decor[0])
  expect(frozen[0]).toEqual({ desk: 'photo', wall: 'none', floor: 'bin' })
})

test('R28 the mean is the configured frame count; unset, non-numeric, negative or below 1 uses 1200; 0 never changes', () => {
  expect(DEFAULT_MEAN_FRAMES).toBe(1200)
  expect(changeChance(20)).toBe(1 / 20)
  expect(changeChance(1)).toBe(1)
  for (const v of [undefined, '20', NaN, Infinity, -5, 0.5, null]) expect(changeChance(v)).toBe(1 / 1200)
  expect(changeChance(0)).toBe(0)
})
