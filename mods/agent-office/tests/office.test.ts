import { expect, test } from 'claude-code/testing'
import { ACTIVITIES } from '../hooks/domain/worker'
import type { Activity, Worker } from '../hooks/domain/worker'
import type { Canvas } from '../hooks/domain/canvas'
import { CUBICLE, DESKS_PER_ROW, drawOffice } from '../hooks/domain/office'
import { COLOURS, PALETTE, SHIRTS } from '../hooks/domain/sprites'
import { decorate } from '../hooks/domain/decor'
import { EARN_MS } from '../hooks/domain/tenure'

const w = (activity: Activity): Worker => ({ id: 'a', label: 'Explore', task: 't', activity })
const same = (a: Canvas, b: Canvas) => a.rgba.every((v, i) => v === b.rgba[i])
const colours = (c: Canvas, desk: number) => {
  const found = new Set<number>()
  const ox = (desk % DESKS_PER_ROW) * CUBICLE, oy = Math.floor(desk / DESKS_PER_ROW) * CUBICLE
  for (let y = oy; y < oy + CUBICLE; y++) for (let x = ox; x < ox + CUBICLE; x++) found.add(c.pixel(x, y))
  return found
}

test('R7 picture is DESKS_PER_ROW cubicles wide, one row per 4 desks', () => {
  expect([CUBICLE, DESKS_PER_ROW]).toEqual([32, 4])
  const four = drawOffice([null, null, null, null], 0)
  expect([four.width, four.height]).toEqual([128, 32])
  const five = drawOffice([null, null, null, null, null], 0)
  expect([five.width, five.height]).toEqual([128, 64])
})

test('R7 every pixel is opaque', () => {
  const c = drawOffice([w('working'), w('waiting'), w('idle'), null, w('working')], 0)
  expect(c.rgba.filter((_, i) => i % 4 === 3).every(a => a === 255)).toBe(true)
})

test('R8 an occupied desk looks different from an empty one', () => {
  const empty = drawOffice([null, null, null, null], 0)
  const busy = drawOffice([w('idle'), null, null, null], 0)
  expect(same(empty, busy)).toBe(false)
})

test('R8 worker wears SHIRTS[index % SHIRTS.length]', () => {
  expect(SHIRTS.length).toBe(8)
  expect(new Set(SHIRTS).size).toBe(8)
  const desks = Array.from({ length: 10 }, () => w('working'))
  const c = drawOffice(desks, 0)
  for (const i of [0, 1, 5, 9]) expect(colours(c, i).has(SHIRTS[i % SHIRTS.length]!)).toBe(true)
  expect(colours(drawOffice([null, null, null, null], 0), 1).has(SHIRTS[1]!)).toBe(false)
})

test('R9 working: consecutive frames differ', () => {
  expect(same(drawOffice([w('working')], 0), drawOffice([w('working')], 1))).toBe(false)
})

test('R9 idle: frames are identical', () => {
  expect(same(drawOffice([w('idle')], 0), drawOffice([w('idle')], 1))).toBe(true)
})

// desk 1, whose shirt is blue: desk 0's is the red of the !
const at1 = (activity: Activity, frame: number) => drawOffice([null, w(activity)], frame)

test('R9 waiting shows the … bubble, never the red !', () => {
  for (const f of [0, 1]) {
    expect(colours(at1('waiting', f), 1).has(COLOURS.wonder)).toBe(true)
    for (const mark of ['R', 'B']) expect(colours(at1('waiting', f), 1).has(PALETTE[mark]!)).toBe(false)
  }
})

test('R9 blocked shows the red !, never the … bubble', () => {
  for (const f of [0, 1]) {
    for (const mark of ['R', 'B']) expect(colours(at1('blocked', f), 1).has(PALETTE[mark]!)).toBe(true)
    expect(colours(at1('blocked', f), 1).has(COLOURS.wonder)).toBe(false)
  }
})

test('R9 the four activities look different on every frame', () => {
  for (const f of [0, 1])
    expect(new Set(ACTIVITIES.map(a => at1(a, f).rgba.join())).size).toBe(4)
})

test('R9 empty office does not animate', () => {
  expect(same(drawOffice([null, null, null, null], 0), drawOffice([null, null, null, null], 1))).toBe(true)
})

test('R8 the office is closed on the right by a partition on every row', () => {
  const c = drawOffice(Array.from({ length: 8 }, () => null), 0)
  for (const oy of [0, CUBICLE]) expect(c.pixel(c.width - 1, oy + 10)).toBe(COLOURS.wall)
})

test('R9 working: coffee steams, swaying between frames; idle coffee does not', () => {
  expect(colours(drawOffice([w('working')], 0), 0).has(COLOURS.steam)).toBe(true)
  expect(drawOffice([w('working')], 0).pixel(27, 6)).toBe(COLOURS.steam)
  expect(drawOffice([w('working')], 1).pixel(28, 6)).toBe(COLOURS.steam)
  for (const a of ['idle', 'waiting'] as const) expect(colours(drawOffice([w(a)], 0), 0).has(COLOURS.steam)).toBe(false)
  expect(colours(drawOffice([null], 0), 0).has(COLOURS.steam)).toBe(false)
})

test('R14 cubicles decorate differently; decor does not animate', () => {
  const desks = Array.from({ length: 12 }, () => null)
  const c = drawOffice(desks, 0, desks.map(() => EARN_MS[2]))
  const looks = new Set(desks.map((_, i) => [...colours(c, i)].sort().join()))
  expect(looks.size).toBeGreaterThan(1)
  const idle = (id: string): Worker => ({ ...w('idle'), id })
  expect(same(drawOffice([idle('a')], 0, [EARN_MS[2]]), drawOffice([idle('a')], 1, [EARN_MS[2]]))).toBe(true)
  expect(same(drawOffice([idle('a')], 0, [EARN_MS[2]]), drawOffice([idle('b')], 0, [EARN_MS[2]]))).toBe(true)
})

test('R16 a cubicle shows its earned decor, empty or not; an empty one has no mug', () => {
  for (let i = 0; i < 8; i++) for (const worker of [null, w('idle')]) {
    const desks = Array.from({ length: 8 }, (_, j) => (j === i ? worker : null))
    const drawn = new Map<number, Canvas>() // each tenure is drawn once, then compared twice
    const at = (ms: number) => drawn.get(ms) ?? drawn.set(ms, drawOffice(desks, 0, desks.map((_, j) => (j === i ? ms : 0)))).get(ms)!
    const d = decorate(`desk-${i}`)
    expect(same(at(EARN_MS[0] - 1), at(0))).toBe(true)
    expect(same(at(EARN_MS[0]), at(0))).toBe(false)
    expect(same(at(EARN_MS[1]), at(EARN_MS[0]))).toBe(d.wall === 'none')
    expect(same(at(EARN_MS[2]), at(EARN_MS[1]))).toBe(d.floor === 'none')
    expect(colours(at(EARN_MS[2]), i).has(PALETTE.u!)).toBe(worker !== null)
  }
})

test('R16 a never-worked desk is bare', () => {
  for (const worker of [null, w('idle')]) {
    const c = drawOffice([worker], 0, [EARN_MS[0] - 1])
    for (const item of ['P', 'p', 'o', 'C', 'c', 'y', 'Y', 'b', 'n', 't', 'F', 'f', 'k', 'X', 'Q', 'q']) expect(colours(c, 0).has(PALETTE[item]!)).toBe(false)
  }
  const c = drawOffice([null], 0)
  for (const item of ['u', 'r']) expect(colours(c, 0).has(PALETTE[item]!)).toBe(false)
  expect(c.pixel(26, 1)).toBe(COLOURS.wall)
  for (let y = 18; y < 31; y++) for (let x = 24; x < 31; x++)
    expect([COLOURS.carpet, COLOURS.carpetDot].includes(c.pixel(x, y))).toBe(true)
})

test('R8 every desk has a silver monitor, a keyboard and a mouse', () => {
  const c = drawOffice([w('working'), w('idle'), null, null], 0)
  for (const d of [0, 1, 2]) for (const part of ['bezel', 'keyboard', 'keys', 'mouse'] as const)
    expect(colours(c, d).has(COLOURS[part])).toBe(true)
})
