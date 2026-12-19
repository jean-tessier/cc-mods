import { COLOURS } from './sprites'

// R21: a body's place on its arc: x 0 (left) to 1 (right), alt 0 (horizon) to 1 (top).
export type Arc = { x: number; alt: number }
export type Sky = { tint: number; sun?: Arc; moon?: Arc }

const DAY = 24 * 60
const RISE = 6 * 60, SET = 18 * 60, HALF = SET - RISE

// R21: a body risen at `rise` crosses in 12 h; below the horizon otherwise.
function arc(minuteOfDay: number, rise: number): Arc | undefined {
  const t = ((minuteOfDay - rise + DAY) % DAY) / HALF
  return t <= 1 ? { x: t, alt: Math.sin(Math.PI * t) } : undefined
}

// R20: day from 06:00 up to 18:00, local time.
export const isDay = (m: number) => m >= RISE && m < SET

// R21: dawn and dusk the half hour either side of sunrise and sunset.
function tint(m: number): number {
  if (m >= RISE - 30 && m < RISE + 30) return COLOURS.dawnSky
  if (m >= SET - 30 && m < SET + 30) return COLOURS.duskSky
  return isDay(m) ? COLOURS.daySky : COLOURS.nightSky
}

export function skyAt(minuteOfDay: number): Sky {
  return { tint: tint(minuteOfDay), sun: arc(minuteOfDay, RISE), moon: arc(minuteOfDay, SET) }
}
