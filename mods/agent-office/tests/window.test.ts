import { expect, test } from 'claude-code/testing'
import { drawWindow, WINDOW_H } from '../hooks/domain/window'
import { COLOURS } from '../hooks/domain/sprites'

const sky = (minute: number) => drawWindow(minute).pixel(64, WINDOW_H / 2)

test('R20 the window shows a day sky at noon and a night sky at midnight', () => {
  expect(sky(12 * 60)).toBe(COLOURS.daySky)
  expect(sky(0)).toBe(COLOURS.nightSky)
})

test('R20 day runs from 06:00 up to 18:00, around the R21 dawn and dusk', () => {
  expect([sky(329), sky(390), sky(1049), sky(1110)])
    .toEqual([COLOURS.nightSky, COLOURS.daySky, COLOURS.daySky, COLOURS.nightSky])
})

test('R20 the band is the picture width and WINDOW_H tall, framed in the partition grey', () => {
  const c = drawWindow(12 * 60)
  expect([c.width, c.height, WINDOW_H]).toEqual([128, 24, 24])
  expect([c.pixel(0, 12), c.pixel(127, 12), c.pixel(64, 23)].every(p => p !== COLOURS.daySky)).toBe(true)
  expect(new Set([COLOURS.daySky, COLOURS.nightSky, COLOURS.wall, COLOURS.wallTop, COLOURS.wallShadow, COLOURS.aisle]).size).toBe(6)
})

test('R21 the sun is in the window at noon, the moon at midnight', () => {
  const count = (minute: number, rgb: number) => {
    const c = drawWindow(minute)
    let n = 0
    for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) if (c.pixel(x, y) === rgb) n++
    return n
  }
  expect([count(12 * 60, COLOURS.sun), count(12 * 60, COLOURS.moon), count(0, COLOURS.moon), count(0, COLOURS.sun)])
    .toEqual([25, 0, 25, 0])
})
