import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import { drawSkyline, isLit, SKYLINE, windowCells } from '../hooks/domain/skyline'
import { drawWindow } from '../hooks/domain/window'
import { COLOURS } from '../hooks/domain/sprites'

const cells = SKYLINE.flatMap((b, bi) => windowCells(b).map((_, ci) => [bi, ci] as const))
const pattern = (minute: number) => cells.map(([bi, ci]) => (isLit(bi, ci, minute) ? '1' : '0')).join('')
const count = (c: Canvas, rgb: number) => {
  let n = 0
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (c.pixel(x, y) === rgb) n++
  return n
}

test('R23 at night some windows are lit; the same within an hour, different across hours; none by day', () => {
  const bad: string[] = []
  let total = 0
  for (let hour = 0; hour < 24; hour++) {
    const first = pattern(hour * 60)
    const lit = first.split('1').length - 1
    total += lit
    if (!lit) bad.push(`${hour}h none lit`)
    for (const m of [1, 30, 59]) if (pattern(hour * 60 + m) !== first) bad.push(`${hour}h:${m} changed`)
    if (pattern(((hour + 1) % 24) * 60) === first) bad.push(`${hour}h same as next hour`)
  }
  if (total < 24 * cells.length * 0.3 || total > 24 * cells.length * 0.5) bad.push(`lit ${total}/${24 * cells.length}`)
  const day = new Canvas(128, 24)
  drawSkyline(day, true, 22 * 60)
  if (count(day, COLOURS.litWindow)) bad.push('lit by day')
  expect(bad).toEqual([])
  expect(new Set([COLOURS.litWindow, COLOURS.daySkyline, COLOURS.nightSkyline, COLOURS.unlitWindow,
    COLOURS.daySky, COLOURS.nightSky, COLOURS.dawnSky, COLOURS.duskSky, COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow]).size).toBe(11)
})

test('R23 the window shows lit windows at 22:00 and none at noon', () => {
  expect([count(drawWindow(22 * 60), COLOURS.litWindow) > 0, count(drawWindow(12 * 60), COLOURS.litWindow)]).toEqual([true, 0])
})

test('R23 the city is dark and lit whenever the sky is tinted: dawn and dusk show the night silhouette with lit windows', () => {
  const [x, , h] = SKYLINE[0]!
  expect([5 * 60 + 45, 6 * 60 + 15, 17 * 60 + 45].map(m => drawWindow(m)).map(c => [c.pixel(x, 21 - h), count(c, COLOURS.litWindow) > 0]))
    .toEqual([[COLOURS.nightSkyline, true], [COLOURS.nightSkyline, true], [COLOURS.nightSkyline, true]])
})

test('R23 lamps stand out from the dawn and dusk sky: litWindow is at least 40 apart in RGB from dawnSky and duskSky', () => {
  const rgb = (k: number) => [k >> 16, (k >> 8) & 255, k & 255]
  const apart = (a: number, b: number) => Math.round(Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]!)))
  expect(Math.min(apart(COLOURS.litWindow, COLOURS.dawnSky), apart(COLOURS.litWindow, COLOURS.duskSky))).toBeGreaterThanOrEqual(40)
})
