import { expect, test } from 'claude-code/testing'
import { skyAt } from '../hooks/domain/sky'
import { COLOURS } from '../hooks/domain/sprites'

const H = 60
const round = (p?: { x: number; alt: number }) => p && { x: Math.round(p.x * 100) / 100, alt: Math.round(p.alt * 100) / 100 }

test('R21 the sun rises at 6:00 at the left, peaks at noon, sets at 18:00 at the right', () => {
  expect([6 * H, 12 * H, 18 * H].map(m => round(skyAt(m).sun)))
    .toEqual([{ x: 0, alt: 0 }, { x: 0.5, alt: 1 }, { x: 1, alt: 0 }])
  const bad: number[] = []
  for (let m = 6 * H + 1; m <= 18 * H; m++) {
    const a = skyAt(m - 1).sun!, b = skyAt(m).sun!
    if (!(b.x > a.x) || (m <= 12 * H ? b.alt < a.alt : b.alt > a.alt)) bad.push(m)
  }
  expect(bad).toEqual([])
})

test('R21 the moon rises at 18:00 and sets at 6:00; neither shows when below the horizon', () => {
  expect([18 * H, 0, 6 * H].map(m => round(skyAt(m).moon)))
    .toEqual([{ x: 0, alt: 0 }, { x: 0.5, alt: 1 }, { x: 1, alt: 0 }])
  const bad: number[] = []
  for (let m = 0; m < 24 * H; m++) {
    const { sun, moon } = skyAt(m)
    const sunUp = m >= 6 * H && m <= 18 * H, moonUp = m <= 6 * H || m >= 18 * H
    if (!!sun !== sunUp || !!moon !== moonUp) bad.push(m)
  }
  expect(bad).toEqual([])
})

test('R21 dawn and dusk tint the sky', () => {
  expect([5 * H + 29, 5 * H + 30, 6 * H + 29, 6 * H + 30, 12 * H, 17 * H + 29, 17 * H + 30, 18 * H + 29, 18 * H + 30, 0].map(m => skyAt(m).tint))
    .toEqual([COLOURS.nightSky, COLOURS.dawnSky, COLOURS.dawnSky, COLOURS.daySky, COLOURS.daySky,
      COLOURS.daySky, COLOURS.duskSky, COLOURS.duskSky, COLOURS.nightSky, COLOURS.nightSky])
  const sky = [COLOURS.daySky, COLOURS.nightSky, COLOURS.dawnSky, COLOURS.duskSky, COLOURS.sun, COLOURS.moon]
  expect(new Set([...sky, COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow]).size).toBe(9)
})

test('R21 the default sun times are 06:00 and 18:00 for every minute of the day', () => {
  const day = Array.from({ length: 24 * H }, (_, m) => m)
  expect(day.map(m => skyAt(m))).toStrictEqual(day.map(m => skyAt(m, { rise: 6 * H, set: 18 * H })))
})

test('R21 other sun times move sunrise, sunset, dawn and dusk', () => {
  const sun = { rise: 7 * H, set: 17 * H }
  expect([7 * H, 17 * H].map(m => round(skyAt(m, sun).sun))).toEqual([{ x: 0, alt: 0 }, { x: 1, alt: 0 }])
  expect([17 * H, 7 * H].map(m => round(skyAt(m, sun).moon))).toEqual([{ x: 0, alt: 0 }, { x: 1, alt: 0 }])
  expect([6 * H + 29, 6 * H + 30, 7 * H + 30, 16 * H + 30, 17 * H + 30].map(m => skyAt(m, sun).tint))
    .toEqual([COLOURS.nightSky, COLOURS.dawnSky, COLOURS.daySky, COLOURS.duskSky, COLOURS.nightSky])
})
