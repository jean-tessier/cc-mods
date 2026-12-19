import { expect, test } from 'claude-code/testing'
import type { Activity, Worker } from '../hooks/domain/worker'
import { CAT_H, CAT_STEP, CAT_W, WONDER_FRAMES, catAt } from '../hooks/domain/cat'
import { drawOffice } from '../hooks/domain/office'
import { officeHeight } from '../hooks/domain/seating'
import { EARN_MS } from '../hooks/domain/tenure'
import { CAT, COLOURS, PALETTE, SHIRTS, WONDER_BUBBLE } from '../hooks/domain/sprites'

const P = 120
const w = (activity: Activity): Worker => ({ id: 'a', label: 'Explore', task: 't', activity })
const busy = (n: number) => Array.from({ length: n }, (_, i) => (i === 0 ? w('working') : null))
const frames = (n: number) => Array.from({ length: n }, (_, f) => f)

// kills: CAT_STEP = 1, or a cat that stands still while someone works
test('R18 walks while a worker is working: x changes by exactly CAT_STEP', () => {
  expect(CAT_STEP).toBe(2)
  for (const f of frames(2 * P)) if (catAt(f + 1, busy(4)).pose !== 'wonder')
    expect(Math.abs(catAt(f + 1, busy(4)).x - catAt(f, busy(4)).x)).toBe(CAT_STEP)
})

// kills: y not in the aisle, or x running past a wall
test('R18 stays in the aisle and inside the picture for 4, 8 and 9 desks', () => {
  for (const n of [4, 8, 9]) {
    const height = officeHeight(n)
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
    if (cat.pose !== 'wonder') expect(cat.facing).toBe(cat.x > catAt(f + P - 1, busy(4)).x ? 'right' : 'left')
  }
})

// kills: a pose that ignores frame parity
test('R18 legs alternate with frame parity', () => {
  for (const f of frames(P)) if (catAt(f, busy(4)).pose !== 'wonder') expect(catAt(f, busy(4)).pose).toBe(f % 2 ? 'walk-1' : 'walk-0')
})

// kills: waiting waking the cat, or a nap where it stands (position depends on the frame)
test('R18 naps at its fixed spot unless someone is working', () => {
  const quiet = [[w('idle'), w('idle')], [w('waiting')], [null, null, null, null], [w('idle'), null, w('waiting'), null, null]]
  for (const desks of quiet) {
    const height = officeHeight(desks.length)
    for (const f of frames(P)) expect(catAt(f, desks)).toEqual({ x: 4, y: height - 5, pose: 'nap', facing: 'right' })
  }
})

// kills: the cat drawn before the aisle floor, or not drawn at all
test('R18 is drawn over the aisle floor', () => {
  expect(drawOffice(busy(4), 5).pixel(18, 36)).toBe(COLOURS.cat) // walking in the aisle
  expect(drawOffice([w('idle')], 0).pixel(6, 37)).toBe(COLOURS.cat) // asleep at the nap spot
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

const wonders = (desks = busy(4)) => frames(P).filter(f => catAt(f, desks).pose === 'wonder')
const drawn = new Map<string, ReturnType<typeof drawOffice>>() // a frame counted for several colours is drawn once
const count = (desks: ReturnType<typeof busy>, f: number, is: (rgb: number) => boolean) => {
  const key = `${JSON.stringify(desks)}@${f}`
  const c = drawn.get(key) ?? drawn.set(key, drawOffice(desks, f)).get(key)!
  let n = 0
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (is(c.pixel(x, y))) n++
  return n
}

// kills: no pause, a pause of the wrong length, or a pause at one end only
test('R19 stops for WONDER_FRAMES at each end of the walk', () => {
  expect(WONDER_FRAMES).toBe(4)
  const fs = wonders()
  expect(fs.length).toBe(2 * WONDER_FRAMES)
  const runs = fs.filter((f, i) => fs[i - 1] !== f - 1) // first frame of each run
  expect(runs.length).toBe(2)
  for (const start of runs) {
    const xs = frames(WONDER_FRAMES).map(i => catAt(start + i, busy(4)).x)
    expect(xs.every(x => x === xs[0])).toBe(true)
  }
  expect(runs.map(f => catAt(f, busy(4)).x).sort((a, b) => a - b)).toEqual([4, 128 - CAT_W - 2])
})

// kills: a cat that turns before it has finished wondering
test('R19 a wondering cat faces the wall it reached', () => {
  for (const f of wonders()) expect(catAt(f, busy(4)).facing).toBe(catAt(f, busy(4)).x === 4 ? 'left' : 'right')
})

// kills: a bubble always on, never on, or clipped by the picture's edge
test('R19 the ? bubble shows only while wondering, whole, inside the picture', () => {
  const cells = WONDER_BUBBLE.join('').split('').filter(ch => ch === 'W').length
  for (const f of frames(P)) {
    const n = count(busy(4), f, rgb => rgb === COLOURS.wonder)
    expect(n).toBe(catAt(f, busy(4)).pose === 'wonder' ? cells : 0)
  }
})

// kills: the pause computed before the wake check
test('R19 a napping cat never wonders', () => {
  for (const desks of [[w('idle')], [w('waiting'), null, null, null], [null, null, null, null]])
    for (const f of frames(P + 1)) expect(catAt(f, desks).pose).toBe('nap')
})

// kills: a ? drawn like the !, or one that covers a worker or a ! bubble
test('R19 the ? is unlike the !, and covers no worker or ! bubble', () => {
  expect([COLOURS.wonder, COLOURS.cat]).not.toContain(PALETTE.R)
  expect(SHIRTS.includes(COLOURS.wonder)).toBe(false)
  expect(COLOURS.wonder === COLOURS.steam || COLOURS.wonder === PALETTE.B).toBe(false)
  expect(WONDER_BUBBLE.length < 8 && WONDER_BUBBLE[0]!.length < 7).toBe(true) // smaller than the 7x8 !
  const desks = [w('waiting'), w('working'), w('working'), w('waiting')]
  const marks = [...SHIRTS.slice(0, 4), PALETTE.A, PALETTE.K, PALETTE.R, PALETTE.B]
  const fs = wonders(desks)
  expect(fs.length).toBe(2 * WONDER_FRAMES)
  for (const f of fs) for (const k of marks) // same parity, cat mid-walk: same workers and ! bubbles
    expect([k, count(desks, f, rgb => rgb === k)]).toEqual([k, count(desks, f - 28, rgb => rgb === k)])
})

// kills: a cat that walks or naps over the cubicles, or a right partition stub painted into the aisle
test('R18 walks and naps in the aisle below the last row, clear of every cubicle', () => {
  for (const n of [4, 8, 9]) {
    const rows = Math.ceil(n / 4)
    const c = drawOffice(busy(n), 0)
    expect(c.height).toBe(rows * 32 + 8)
    for (let y = rows * 32; y < c.height; y++) expect([c.pixel(1, y), c.pixel(c.width - 1, y)]).toEqual([COLOURS.aisle, COLOURS.aisle])
    const empty = Array.from({ length: n }, () => null), nap = catAt(0, empty), napped = drawOffice(empty, 0)
    const inCat = (x: number, y: number) => x >= nap.x && x < nap.x + CAT.nap[0]!.length && y >= nap.y && y < nap.y + CAT.nap.length
    for (let y = rows * 32; y < c.height; y++) for (let x = 0; x < c.width; x++) // nothing but the cat on the aisle floor
      if (!inCat(x, y)) expect([x, y, napped.pixel(x, y)]).toEqual([x, y, COLOURS.aisle])
    for (const desks of [busy(n), Array.from({ length: n }, () => null)])
      for (const f of frames(P + 1)) {
        const cat = catAt(f, desks), sprite = CAT[cat.pose]
        expect(cat.y >= rows * 32 && cat.y + sprite.length <= c.height).toBe(true)
      }
  }
  const others = [COLOURS.carpet, COLOURS.carpetDot, COLOURS.steam, COLOURS.cat, COLOURS.catStripe, ...SHIRTS,
    COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow, COLOURS.desk, COLOURS.deskFront]
  expect(others.includes(COLOURS.aisle)).toBe(false)
  // kills: an aisle grey that reads as a partition face (0x6b6f76 is 65.6 from the wall)
  const rgb = (k: number) => [k >> 16, (k >> 8) & 0xff, k & 0xff]
  const far = (a: number, b: number) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!))
  for (const face of [COLOURS.wall, COLOURS.wallTop]) expect(far(COLOURS.aisle, face)).toBeGreaterThanOrEqual(80)
})

// kills: a ? stamped over the cat's head, up into the last row of cubicles and its floor decor
test('R19 the ? sits beside the cat in the aisle, changing nothing above it', () => {
  for (const n of [4, 8, 9]) {
    const desks = busy(n), tenure = Array.from({ length: n }, () => EARN_MS[2]), aisle = Math.ceil(n / 4) * 32
    const fs = wonders(desks)
    expect(fs.length).toBe(2 * WONDER_FRAMES)
    for (const f of fs) {
      const c = drawOffice(desks, f, tenure), walking = drawOffice(desks, f - 28, tenure), cat = catAt(f, desks)
      const bad: number[][] = []
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++)
        if (y < aisle ? c.pixel(x, y) !== walking.pixel(x, y) // same parity, cat mid-walk: same cubicles
          : c.pixel(x, y) === COLOURS.wonder && x >= cat.x && x < cat.x + CAT_W && y >= cat.y) bad.push([x, y])
      expect([n, f, bad]).toEqual([n, f, []])
    }
  }
})
