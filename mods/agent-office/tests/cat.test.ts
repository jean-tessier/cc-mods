import { expect, test } from 'claude-code/testing'
import type { Activity, Worker } from '../hooks/domain/worker'
import { CAT_H, CAT_STEP, CAT_W, WONDER_FRAMES, catAt, zzzAt } from '../hooks/domain/cat'
import { drawOffice } from '../hooks/domain/office'
import { drawScene } from '../hooks/domain/scene'
import { SILL } from '../hooks/domain/window'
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

// kills: feet off the sill, or x running past a wall
test('R18 walks on the windowsill for 4, 8 and 9 desks', () => {
  for (const n of [4, 8, 9]) {
    for (const f of frames(2 * P + 1)) {
      const cat = catAt(f, busy(n))
      expect(cat.y).toBe(SILL - CAT_H)
      expect(cat.x >= 4 && cat.x <= 128 - CAT_W - 2).toBe(true)
    }
    expect(catAt(0, Array.from({ length: n }, () => null)).y).toBe(SILL - CAT.nap.length)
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
    for (const f of frames(P)) expect(catAt(f, desks)).toEqual({ x: 4, y: SILL - CAT.nap.length, pose: 'nap', facing: 'right' })
  }
})

// kills: the cat drawn behind the sky or skyline, or not drawn at all
test('R18 is drawn on the sill, in front of the sky and skyline', () => {
  for (const [desks, f] of [[busy(4), 5], [[w('idle')], 0]] as const) { // walking over two buildings; asleep by the first
    const cat = catAt(f, desks), c = drawScene(desks, f, [], 720)
    CAT[cat.pose].forEach((row, dy) => [...row].forEach((ch, dx) => {
      if (ch === 'T') expect([dx, dy, c.pixel(cat.x + dx, cat.y + dy)]).toEqual([dx, dy, COLOURS.cat])
    }))
  }
})

// kills: a ginger that collides with a shirt or with the steam
test('R18 cat colours are neither shirt colours nor steam', () => {
  expect([COLOURS.cat, COLOURS.catStripe]).toEqual([0xd9823b, 0xa85a24])
  for (const k of [COLOURS.cat, COLOURS.catStripe]) {
    expect(SHIRTS.includes(k)).toBe(false)
    expect(k === COLOURS.steam).toBe(false)
  }
})

// kills: a cat (or a leftover one) still drawn on the office floor
test('R18 the office shows no cat', () => {
  const cat = (rgb: number) => rgb === COLOURS.cat || rgb === COLOURS.catStripe
  for (const desks of [busy(4), [w('idle')]]) for (const f of [0, 1, 28, 57, 117]) { // both parities, mid-walk, wondering at each end
    const c = drawOffice(desks, f)
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (cat(c.pixel(x, y))) expect([f, x, y]).toEqual([])
  }
})

const wonders = (desks = busy(4)) => frames(P).filter(f => catAt(f, desks).pose === 'wonder')
const SAMPLE = [0, 28, 55, 56, 57, 58, 59, 60, 88, 115, 116, 117, 118, 119] // every wonder frame, the walk either side of each run, and mid-walk each way
const drawn = new Map<string, ReturnType<typeof drawScene>>() // a frame counted for several colours is drawn once
const count = (desks: ReturnType<typeof busy>, f: number, is: (rgb: number) => boolean) => {
  const key = `${JSON.stringify(desks)}@${f}`
  const c = drawn.get(key) ?? drawn.set(key, drawScene(desks, f, [], 720)).get(key)!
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
  expect(SAMPLE.filter(f => catAt(f, busy(4)).pose === 'wonder')).toEqual(wonders())
  for (const f of SAMPLE) {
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

// kills: a ? stamped over the cat, onto the frame or sill, or out of the window
test('R19 the ? sits beside the cat inside the window', () => {
  for (const n of [4, 8, 9]) {
    const desks = busy(n), fs = wonders(desks)
    expect(fs.length).toBe(2 * WONDER_FRAMES)
    for (const f of fs) {
      const c = drawScene(desks, f, [], 720), cat = catAt(f, desks)
      for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (c.pixel(x, y) === COLOURS.wonder) {
        const inWindow = x >= 2 && x <= 125 && y >= 2 && y <= SILL - 1
        const onCat = x >= cat.x && x < cat.x + CAT_W && y >= cat.y && y < cat.y + CAT_H
        if (!inWindow || onCat) expect([n, f, x, y]).toEqual([])
      }
    }
  }
})

// kills: z's that do not cycle, a cycle of the wrong length, or a still snore
test('R26 a napping cat snores in a 3-frame cycle: f and f+3 alike, f, f+1, f+2 all differ', () => {
  for (const desks of [[w('idle')], [w('waiting'), null, null, null], [null, null, null, null]]) for (const f of frames(P)) {
    const z = (g: number) => JSON.stringify(zzzAt(g, desks))
    expect(z(f + 3)).toBe(z(f))
    expect(new Set([z(f), z(f + 1), z(f + 2)]).size).toBe(3)
    expect(zzzAt(f, desks).length).toBe(f % 3 + 1)
  }
})

// kills: a walking or wondering cat that snores
test('R26 no z while anyone works', () => {
  for (const n of [4, 8, 9]) for (const f of frames(P)) expect(zzzAt(f, busy(n))).toEqual([])
})

const isSnore = (rgb: number) => rgb === COLOURS.snore
// kills: z's on the frame or sill, out of the sky, over the cat, or not drawn
test('R26 the z\'s sit in the sky, off the cat, for every step', () => {
  const desks = [null, null, null, null], cat = catAt(0, desks)
  for (const minute of [720, 1380]) for (const f of [0, 1, 2]) {
    const c = drawScene(desks, f, [], minute)
    let n = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (isSnore(c.pixel(x, y))) {
      n++
      const inSky = x >= 2 && x <= 125 && y >= 2 && y <= SILL - 1
      const onCat = x >= cat.x && x < cat.x + CAT_W && y >= cat.y && y < cat.y + CAT_H
      if (!inSky || onCat) expect([minute, f, x, y]).toEqual([])
    }
    const cells = zzzAt(f, desks).reduce((k, z) => k + z.sprite.join('').split('Z').length - 1, 0)
    expect([minute, f, n]).toEqual([minute, f, cells])
  }
  for (const f of SAMPLE) expect(count(busy(4), f, isSnore)).toBe(0)
})

// kills: a snore colour that blends into a sky, the frame, the skyline, the cat or the office
test('R26 the snore colour is distinct from the sky, walls, skyline, cat, bubbles, shirts and steam', () => {
  const others = [COLOURS.daySky, COLOURS.nightSky, COLOURS.dawnSky, COLOURS.duskSky, COLOURS.sun, COLOURS.moon,
    COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow, COLOURS.daySkyline, COLOURS.nightSkyline, COLOURS.unlitWindow,
    COLOURS.litWindow, COLOURS.cat, COLOURS.catStripe, COLOURS.wonder, COLOURS.steam, PALETTE.B, PALETTE.R, PALETTE.M, ...SHIRTS]
  expect(others.includes(COLOURS.snore)).toBe(false)
})
