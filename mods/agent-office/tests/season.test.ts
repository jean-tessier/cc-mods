import { expect, test } from 'claude-code/testing'
import { dayOfYear } from '../hooks/domain/clock'
import { sunTimes } from '../hooks/domain/season'

const DAY_MS = 86_400_000
const length = (lat: number, d: number) => {
  const { rise, set } = sunTimes(lat, d)
  return set - rise
}
const JUNE = 172, DECEMBER = 355, MARCH = 80, SEPTEMBER = 265

test('R24 at the equator the day is 12h all year', () => {
  for (let d = 1; d <= 366; d++) expect(sunTimes(0, d)).toEqual({ rise: 360, set: 1080 })
})

// Reference (geometric, no refraction): 45°N gets ~15h26m on 21 June and
// ~8h34m on 21 December; published tables with refraction say 15h37m and 8h56m.
test('R24 at 45°N the June solstice day is longer than 15h and the December one shorter than 9h; in the south it is reversed', () => {
  expect(length(45, JUNE)).toBeGreaterThan(15 * 60)
  expect(length(45, DECEMBER)).toBeLessThan(9 * 60)
  expect(length(-45, JUNE)).toBeLessThan(9 * 60)
  expect(length(-45, DECEMBER)).toBeGreaterThan(15 * 60)
})

test('R24 equinox days are about 12h at any latitude', () => {
  for (let lat = -65; lat <= 65; lat += 5) {
    expect(Math.abs(length(lat, MARCH) - 720)).toBeLessThan(15)
    expect(Math.abs(length(lat, SEPTEMBER) - 720)).toBeLessThan(15)
  }
})

test('R24 latitudes beyond ±65° are clamped; rise and set stay strictly inside (30, 1410) minutes', () => {
  for (const d of [JUNE, DECEMBER]) {
    expect(sunTimes(89, d)).toEqual(sunTimes(65, d))
    expect(sunTimes(-120, d)).toEqual(sunTimes(-65, d))
  }
  const bad: string[] = [] // asserted once: thousands of expect calls are slow
  for (const lat of [-90, -65, -30, 0, 30, 65, 90]) for (let d = 1; d <= 366; d++) {
    const { rise, set } = sunTimes(lat, d)
    if (!(rise > 30 && set < 1410 && rise < set)) bad.push(`${lat}° day ${d}: ${rise} to ${set}`)
  }
  expect(bad).toEqual([])
})

test('R24 a non-finite latitude is no latitude: 06:00 to 18:00', () => {
  for (const lat of [NaN, Infinity, -Infinity]) expect(sunTimes(lat, JUNE)).toEqual({ rise: 360, set: 1080 })
})

const utc = (y: number, m: number, d: number, h = 0) => Date.UTC(y, m - 1, d, h)

test('R24 day of year counts from 1 on Jan 1 to 365 on Dec 31', () => {
  expect(dayOfYear(utc(2026, 1, 1), 0)).toBe(1)
  expect(dayOfYear(utc(2026, 12, 31, 23), 0)).toBe(365)
  expect(dayOfYear(utc(1970, 1, 1), 0)).toBe(1)
  expect(dayOfYear(utc(1969, 12, 31), 0)).toBe(365)
})

test('R24 day of year handles leap years: Feb 29 is 60 and Dec 31 is 366', () => {
  expect(dayOfYear(utc(2028, 2, 29), 0)).toBe(60)
  expect(dayOfYear(utc(2028, 3, 1), 0)).toBe(61)
  expect(dayOfYear(utc(2028, 12, 31), 0)).toBe(366)
  expect(dayOfYear(utc(2000, 12, 31), 0)).toBe(366) // divisible by 400
  expect(dayOfYear(utc(2100, 3, 1), 0)).toBe(60) // divisible by 100: no Feb 29
})

test('R24 day of year turns over at local midnight under a nonzero offset', () => {
  expect(dayOfYear(utc(2027, 1, 1, 2), 300)).toBe(365) // 21:00 on 31 Dec 2026 at UTC-5
  expect(dayOfYear(utc(2026, 12, 31, 20), -300)).toBe(1) // 01:00 on 1 Jan 2027 at UTC+5
  expect(dayOfYear(utc(2026, 6, 1) + 0.5 * DAY_MS, 0)).toBe(152)
})
