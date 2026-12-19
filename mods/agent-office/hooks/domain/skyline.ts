import type { Canvas } from './canvas'
import { COLOURS } from './sprites'

// R22: the city across the street, [x, width, height] in window pixels,
// standing on the sill row. Heights stay low so the sun and moon have sky.
export type Building = readonly [x: number, width: number, height: number]

const GROUND = 21 // the sill row of the 24 px window

export const SKYLINE: readonly Building[] = [
  [2, 9, 6], [11, 7, 9], [18, 11, 5],
  [33, 8, 10], [41, 12, 7], [53, 6, 4],
  [64, 10, 8], [74, 7, 10], [81, 13, 6],
  [98, 9, 9], [107, 11, 5], [118, 8, 7],
]

// R22: a facade's windows, every other pixel, one pixel in from the walls and roof.
export function windowCells([x, w, h]: Building): [number, number][] {
  const cells: [number, number][] = []
  for (let cy = GROUND - h + 1; cy < GROUND - 1; cy += 2)
    for (let cx = x + 1; cx < x + w - 1; cx += 2) cells.push([cx, cy])
  return cells
}

export function drawSkyline(c: Canvas, day: boolean): void {
  for (const b of SKYLINE) {
    const [x, w, h] = b
    c.fill(x, GROUND - h, w, h, day ? COLOURS.daySkyline : COLOURS.nightSkyline)
    for (const [cx, cy] of windowCells(b)) c.fill(cx, cy, 1, 1, COLOURS.unlitWindow)
  }
}
