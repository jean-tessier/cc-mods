import { COLOURS } from './sprites'

// R21: a body's place on its arc: x 0 (left) to 1 (right), alt 0 (horizon) to 1 (top).
export type Arc = { x: number; alt: number }
export type Sky = { tint: number; sun?: Arc; moon?: Arc }

// The day's sunrise and sunset, in minutes of day.
export type SunTimes = { rise: number; set: number }

const DAY = 24 * 60
const EQUINOX: SunTimes = { rise: 6 * 60, set: 18 * 60 }

// R21: a body risen at `rise` crosses in `span` minutes; below the horizon otherwise.
function arc(minuteOfDay: number, rise: number, span: number): Arc | undefined {
  const t = ((minuteOfDay - rise + DAY) % DAY) / span
  return t <= 1 ? { x: t, alt: Math.sin(Math.PI * t) } : undefined
}

// R20: day from sunrise up to sunset, local time (06:00 to 18:00 by default).
export const isDay = (m: number, { rise, set }: SunTimes = EQUINOX) => m >= rise && m < set

// R21: dawn and dusk the half hour either side of sunrise and sunset.
function tint(m: number, sun: SunTimes): number {
  if (m >= sun.rise - 30 && m < sun.rise + 30) return COLOURS.dawnSky
  if (m >= sun.set - 30 && m < sun.set + 30) return COLOURS.duskSky
  return isDay(m, sun) ? COLOURS.daySky : COLOURS.nightSky
}

// R21: the sun crosses from rise to set; the moon from set to the next rise.
export function skyAt(minuteOfDay: number, sun: SunTimes = EQUINOX): Sky {
  const day = sun.set - sun.rise
  return { tint: tint(minuteOfDay, sun), sun: arc(minuteOfDay, sun.rise, day), moon: arc(minuteOfDay, sun.set, DAY - day) }
}
