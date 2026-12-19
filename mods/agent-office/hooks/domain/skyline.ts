import type { Canvas } from './canvas'
import { COLOURS } from './sprites'

// R22: the city across the street, [x, width, height] in window pixels,
// standing on the sill row. Heights stay low so the sun and moon have sky, and
// x 2..6 and 121..125 stay open so they rise and set in view.
export type Building = readonly [x: number, width: number, height: number]

const GROUND = 21 // the sill row of the 24 px window

export const SKYLINE: readonly Building[] = [
  [7, 4, 6], [11, 7, 9], [18, 11, 5],
  [33, 8, 10], [41, 12, 7], [53, 6, 4],
  [64, 10, 8], [74, 7, 10], [81, 13, 6],
  [98, 9, 9], [107, 11, 5], [118, 3, 7],
]

// R22: a facade's windows, every other pixel, one pixel in from the walls and roof.
export function windowCells([x, w, h]: Building): [number, number][] {
  const cells: [number, number][] = []
  for (let cy = GROUND - h + 1; cy < GROUND - 1; cy += 2)
    for (let cx = x + 1; cx < x + w - 1; cx += 2) cells.push([cx, cy])
  return cells
}

// R23: about 40% of windows are lit at night, a hash of (building, cell, hour),
// so the pattern holds for the hour and changes on the next.
export function isLit(building: number, cell: number, minuteOfDay: number): boolean {
  const key = `${building}:${cell}:${Math.floor(minuteOfDay / 60)}`
  let h = 0x811c9dc5 // FNV-1a, as decor.ts
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193) >>> 0
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0 // murmur3 final mix
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0
  return ((h ^ (h >>> 16)) >>> 0) % 5 < 2
}

export function drawSkyline(c: Canvas, day: boolean, minuteOfDay: number): void {
  SKYLINE.forEach((b, bi) => {
    const [x, w, h] = b
    c.fill(x, GROUND - h, w, h, day ? COLOURS.daySkyline : COLOURS.nightSkyline)
    windowCells(b).forEach(([cx, cy], ci) =>
      c.fill(cx, cy, 1, 1, !day && isLit(bi, ci, minuteOfDay) ? COLOURS.litWindow : COLOURS.unlitWindow))
  })
}
