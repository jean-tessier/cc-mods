import { Canvas } from './canvas'
import { CUBICLE, DESKS_PER_ROW } from './seating'
import { drawSkyline } from './skyline'
import { COLOURS } from './sprites'

export const WINDOW_H = 24

// R20: day from 06:00 up to 18:00, local time.
const isDay = (minuteOfDay: number) => minuteOfDay >= 6 * 60 && minuteOfDay < 18 * 60

// R20: a band of sky in a partition-grey frame, its sill along the bottom.
export function drawWindow(minuteOfDay: number): Canvas {
  const c = new Canvas(DESKS_PER_ROW * CUBICLE, WINDOW_H)
  c.fill(0, 0, c.width, c.height, COLOURS.wall)
  c.fill(0, 0, c.width, 1, COLOURS.wallTop)
  c.fill(2, 2, c.width - 4, c.height - 5, isDay(minuteOfDay) ? COLOURS.daySky : COLOURS.nightSky)
  drawSkyline(c, isDay(minuteOfDay)) // R22
  c.fill(0, c.height - 3, c.width, 1, COLOURS.wallTop) // sill
  c.fill(0, c.height - 1, c.width, 1, COLOURS.wallShadow)
  return c
}
