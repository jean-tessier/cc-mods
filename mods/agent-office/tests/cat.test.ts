import { expect, test } from 'claude-code/testing'
import type { Activity, Worker } from '../hooks/domain/worker'
import { CAT_H, CAT_STEP, CAT_W, catAt } from '../hooks/domain/cat'
import { drawOffice } from '../hooks/domain/office'
import { CAT, COLOURS, PALETTE, SHIRTS } from '../hooks/domain/sprites'

const P = 112
const w = (activity: Activity): Worker => ({ id: 'a', label: 'Explore', task: 't', activity })
const busy = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? w('working') : null))
const frames = (n: number) => Array.from({ length: n }, (_, f) => f)

// kills: CAT_STEP = 1, or a cat that stands still while someone works
test('R18 walks while a worker is working: x changes by exactly CAT_STEP', () => {
  expect(CAT_STEP).toBe(2)
  for (const f of frames(2 * P)) expect(Math.abs(catAt(f + 1, busy(4)).x - catAt(f, busy(4)).x)).toBe(CAT_STEP)
})

// kills: y not on the bottom strip, or x running past a wall
test('R18 stays on the bottom row and inside the picture for 4, 8 and 9 desks', () => {
  for (const n of [4, 8, 9]) {
    const height = Math.ceil(n / 4) * 32
    for (const f of frames(2 * P + 1)) {
      const cat = catAt(f, busy(n))
      expect(cat.y).toBe(height - CAT_H - 1)
      expect(cat.x >= 4 && cat.x <= 128 - CAT_W - 2).toBe(true)
    }
  }
})

// kills: a cat that never turns, turns early, or faces one way
test('R18 turns at each wall and faces its way', () => {
  const xs = frames(P).map(f => catAt(f, busy(4)).x)
  expect([Math.min(...xs), Math.max(...xs)]).toEqual([4, 128 - CAT_W - 2])
  for (const f of frames(2 * P)) {
    const cat = catAt(f, busy(4))
    expect(catAt(f + P, busy(4))).toEqual(cat)
    expect(cat.facing).toBe(catAt(f + 1, busy(4)).x > cat.x ? 'right' : 'left')
  }
})

// kills: a pose that ignores frame parity
test('R18 legs alternate with frame parity', () => {
  for (const f of frames(P)) expect(catAt(f, busy(4)).pose).toBe(f % 2 ? 'walk-1' : 'walk-0')
})

// kills: waiting waking the cat, or a nap where it stands (position depends on the frame)
test('R18 naps at its fixed spot unless someone is working', () => {
  const quiet = [[w('idle'), w('idle')], [w('waiting')], [null, null, null, null], [w('idle'), null, w('waiting'), null, null]]
  for (const desks of quiet) {
    const height = Math.ceil(desks.length / 4) * 32
    for (const f of frames(P)) expect(catAt(f, desks)).toEqual({ x: 4, y: height - 5, pose: 'nap', facing: 'right' })
  }
})

// kills: the cat drawn before the furniture, or not drawn at all
test('R18 is drawn over the furniture', () => {
  expect(drawOffice(busy(4), 6).pixel(18, 28)).toBe(COLOURS.cat) // over the chair's base
  expect(drawOffice([w('idle')], 0).pixel(6, 29)).toBe(COLOURS.cat) // asleep at the nap spot
})

// kills: a ginger that collides with a shirt or with the steam
test('R18 cat colours are neither shirt colours nor steam', () => {
  expect([COLOURS.cat, COLOURS.catStripe]).toEqual([0xd9823b, 0xa85a24])
  for (const k of [COLOURS.cat, COLOURS.catStripe]) {
    expect(SHIRTS.includes(k)).toBe(false)
    expect(k === COLOURS.steam).toBe(false)
  }
})

// kills: a nap spot on the chair or decor, or a walk path high enough to cover a worker
test('R18 the nap clears the chair and the floor decor; the walk never covers a worker', () => {
  const nap = catAt(0, [null])
  expect(nap.x + CAT.nap[0]!.length <= 13).toBe(true) // chair from x+13, floor decor from x+24
  expect(CAT.nap.length).toBe(4)
  const desks = Array.from({ length: 4 }, () => w('working'))
  const isWorker = (rgb: number, i: number) => rgb === SHIRTS[i] || rgb === PALETTE.A || rgb === PALETTE.K
  for (const f of frames(P + 1)) {
    const c = drawOffice(desks, f)
    const counts = [0, 1, 2, 3].map(i => { // workers sit in rows 13-23; the cat spans at most 2 of the 4 cubicles
      let n = 0
      for (let y = 13; y < 32; y++) for (let x = i * 32; x < i * 32 + 32; x++) if (isWorker(c.pixel(x, y), i)) n++
      return n
    })
    expect(counts[0]! > 0 && counts.every(n => n === counts[0])).toBe(true)
  }
})
