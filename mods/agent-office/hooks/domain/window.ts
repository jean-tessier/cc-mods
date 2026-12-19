import { Canvas } from './canvas'
import { CUBICLE, DESKS_PER_ROW } from './seating'
import { drawSkyline } from './skyline'
import { isDay, skyAt, type Arc } from './sky'
import { COLOURS } from './sprites'

export const WINDOW_H = 24

const BODY = 5

// R21: a 5x5 sun or moon on its arc, kept inside the sky (x 2..125, y 2..20).
function drawBody(c: Canvas, arc: Arc | undefined, rgb: number): void {
  if (arc) c.fill(2 + Math.round(arc.x * (c.width - 4 - BODY)), 2 + Math.round((1 - arc.alt) * (c.height - 5 - BODY)), BODY, BODY, rgb)
}

// R20: a band of sky in a partition-grey frame, its sill along the bottom.
export function drawWindow(minuteOfDay: number): Canvas {
  const c = new Canvas(DESKS_PER_ROW * CUBICLE, WINDOW_H)
  c.fill(0, 0, c.width, c.height, COLOURS.wall)
  c.fill(0, 0, c.width, 1, COLOURS.wallTop)
  const sky = skyAt(minuteOfDay)
  c.fill(2, 2, c.width - 4, c.height - 5, sky.tint)
  drawBody(c, sky.sun, COLOURS.sun)
  drawBody(c, sky.moon, COLOURS.moon)
  drawSkyline(c, isDay(minuteOfDay)) // R22
  c.fill(0, c.height - 3, c.width, 1, COLOURS.wallTop) // sill
  c.fill(0, c.height - 1, c.width, 1, COLOURS.wallShadow)
  return c
}
