import { expect, test } from 'claude-code/testing'
import { bodyAt, drawWindow, WINDOW_H } from '../hooks/domain/window'
import { COLOURS } from '../hooks/domain/sprites'

const sky = (minute: number) => drawWindow(minute).pixel(64, WINDOW_H / 2)

test('R20 the window shows a day sky at noon and a night sky at midnight', () => {
  expect(sky(12 * 60)).toBe(COLOURS.daySky)
  expect(sky(0)).toBe(COLOURS.nightSky)
})

test('R20 day runs from 06:00 up to 18:00, around the R21 dawn and dusk', () => {
  expect([sky(329), sky(390), sky(1049), sky(1110)])
    .toEqual([COLOURS.nightSky, COLOURS.daySky, COLOURS.daySky, COLOURS.nightSky])
})

test('R20 the band is the picture width and WINDOW_H tall, framed in the partition grey', () => {
  const c = drawWindow(12 * 60)
  expect([c.width, c.height, WINDOW_H]).toEqual([128, 24, 24])
  expect([c.pixel(0, 12), c.pixel(127, 12), c.pixel(64, 23)].every(p => p !== COLOURS.daySky)).toBe(true)
  expect(new Set([COLOURS.daySky, COLOURS.nightSky, COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow, COLOURS.aisle]).size).toBe(6)
})

test('R21 a body rises at the left on the sky floor, peaks top centre, sets at the right', () => {
  expect([bodyAt({ x: 0, alt: 0 }), bodyAt({ x: 0.5, alt: 1 }), bodyAt({ x: 1, alt: 0 })])
    .toEqual([[2, 16], [62, 2], [121, 16]]) // top-left of the 5x5 body; sky is x 2..125, y 2..20
})

test('R21 the sun at noon, the moon at midnight: a 5x5 square top centre, the frame untouched', () => {
  const frame = (x: number, y: number) => x < 2 || x > 125 || y < 2 || y > 20
  const seen = [[12 * 60, COLOURS.sun, COLOURS.moon], [0, COLOURS.moon, COLOURS.sun]].map(([minute, body, other]) => {
    const c = drawWindow(minute!)
    const xs: number[] = [], ys: number[] = []
    let onFrame = 0, others = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      const p = c.pixel(x, y)
      if (p === other) others++
      if (p !== body) continue
      xs.push(x); ys.push(y)
      if (frame(x, y)) onFrame++
    }
    return [xs.length, Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys), onFrame, others]
  })
  expect(seen).toEqual([[25, 62, 66, 2, 6, 0, 0], [25, 62, 66, 2, 6, 0, 0]])
})

test('R21 sunrise, sunset, moonrise and moonset are visible: the horizon is clear at both ends', () => {
  // N = 25, the whole body: at 06:00 and 18:00 each body sits on the sky floor at
  // x 2..6 or 121..125, and R22 leaves those columns open, so nothing may hide it.
  const shown = [6 * 60, 18 * 60].map(minute => {
    const c = drawWindow(minute)
    let sun = 0, moon = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
      if (c.pixel(x, y) === COLOURS.sun) sun++
      if (c.pixel(x, y) === COLOURS.moon) moon++
    }
    return [sun, moon]
  })
  expect(shown).toEqual([[25, 25], [25, 25]])
})

test('R25 the window draws the sky of the sun it is given: no sun before a late sunrise', () => {
  const sun = (c: { width: number; height: number; pixel(x: number, y: number): number }) =>
    Array.from({ length: c.width * c.height }, (_, i) => c.pixel(i % c.width, Math.floor(i / c.width))).includes(COLOURS.sun)
  expect([sun(drawWindow(8 * 60)), sun(drawWindow(8 * 60, { rise: 492, set: 948 }))]).toEqual([true, false])
})
