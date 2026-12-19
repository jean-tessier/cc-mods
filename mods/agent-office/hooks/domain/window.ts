import { Canvas } from './canvas'
import { CUBICLE, DESKS_PER_ROW } from './seating'
import { drawSkyline } from './skyline'
import { skyAt, type Arc, type SunTimes } from './sky'
import { COLOURS } from './sprites'

export const WINDOW_H = 24
export const SILL = WINDOW_H - 3 // the sill row; the cat walks on it (R18)

const BODY = 5

const WIDTH = DESKS_PER_ROW * CUBICLE

// R21: top-left of a 5x5 sun or moon on its arc, kept inside the sky (x 2..125, y 2..20).
export function bodyAt(arc: Arc): [number, number] {
  return [2 + Math.round(arc.x * (WIDTH - 4 - BODY)), 2 + Math.round((1 - arc.alt) * (WINDOW_H - 5 - BODY))]
}

function drawBody(c: Canvas, arc: Arc | undefined, rgb: number): void {
  if (arc) c.fill(...bodyAt(arc), BODY, BODY, rgb)
}

// R20: a band of sky in a partition-grey frame, its sill along the bottom.
// R25: under the day's sun when given, else the 06:00 to 18:00 one.
export function drawWindow(minuteOfDay: number, sun?: SunTimes): Canvas {
  const c = new Canvas(WIDTH, WINDOW_H)
  c.fill(0, 0, c.width, c.height, COLOURS.wall)
  c.fill(0, 0, c.width, 1, COLOURS.wallTop)
  const sky = skyAt(minuteOfDay, sun)
  c.fill(2, 2, c.width - 4, c.height - 5, sky.tint)
  drawBody(c, sky.sun, COLOURS.sun)
  drawBody(c, sky.moon, COLOURS.moon)
  drawSkyline(c, sky.tint === COLOURS.daySky, minuteOfDay) // R22, R23: the day city only under the day tint
  c.fill(0, SILL, c.width, 1, COLOURS.wallTop) // sill
  c.fill(0, c.height - 1, c.width, 1, COLOURS.wallShadow)
  return c
}
