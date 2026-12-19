import { expect, test } from 'claude-code/testing'
import { SKYLINE, windowCells } from '../hooks/domain/skyline'
import { drawWindow, WINDOW_H } from '../hooks/domain/window'
import { COLOURS } from '../hooks/domain/sprites'

const GROUND = WINDOW_H - 3 // the sill row; buildings stand on it

test('R22 the skyline stands in front of the sky: buildings fill their footprint, sky shows above them', () => {
  const misses: string[] = []
  for (const [minute, sky, body] of [
    [12 * 60, COLOURS.daySky, COLOURS.daySkyline],
    [0, COLOURS.nightSky, COLOURS.nightSkyline],
  ] as const) {
    const c = drawWindow(minute)
    for (const b of SKYLINE) {
      const [x, w, h] = b
      const top = GROUND - h
      const want: [number, number, number][] = [
        [x, top, body], [x + w - 1, GROUND - 1, body], [x, top - 1, sky],
        ...windowCells(b).slice(0, minute === 12 * 60 ? 1 : 0).map(([cx, cy]) => [cx, cy, COLOURS.unlitWindow] as [number, number, number]), // by day only: R23 lights some at night
      ]
      for (const [px, py, rgb] of want) if (c.pixel(px, py) !== rgb) misses.push(`${minute} ${b} (${px},${py})`)
    }
  }
  expect(misses).toEqual([])
})

test('R22 buildings stay inside the window and leave sky above the tallest', () => {
  expect(SKYLINE.filter(([x, w, h]) => x < 2 || x + w > 126 || h < 1)).toEqual([])
  expect(GROUND - Math.max(...SKYLINE.map(([, , h]) => h)) - 2).toBeGreaterThanOrEqual(WINDOW_H / 3)
  expect(new Set([COLOURS.daySkyline, COLOURS.nightSkyline, COLOURS.unlitWindow, COLOURS.daySky, COLOURS.nightSky,
    COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow]).size).toBe(8)
})

test('R22 every building has window cells, each inside its walls and below its roof', () => {
  const bad = SKYLINE.flatMap(b => {
    const [x, w, h] = b, cells = windowCells(b)
    const outside = cells.filter(([cx, cy]) => cx <= x || cx >= x + w - 1 || cy <= GROUND - h || cy >= GROUND - 1)
    return cells.length === 0 || outside.length ? [`${b}`] : []
  })
  expect(bad).toEqual([])
})
