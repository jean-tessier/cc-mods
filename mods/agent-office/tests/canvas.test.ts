import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'

test('rgba is width*height*4, opaque black', () => {
  const c = new Canvas(3, 2)
  expect(c.rgba.length).toBe(24)
  expect(c.pixel(2, 1)).toBe(0)
  expect(c.rgba[23]).toBe(255)
})

test('fill writes the colour and reads back', () => {
  const c = new Canvas(4, 4)
  c.fill(1, 1, 2, 2, 0x123456)
  expect(c.pixel(1, 1)).toBe(0x123456)
  expect(c.pixel(2, 2)).toBe(0x123456)
  expect(c.pixel(0, 0)).toBe(0)
  expect(c.pixel(3, 3)).toBe(0)
})

test('fill clips to the picture', () => {
  const c = new Canvas(2, 2)
  c.fill(-5, -5, 100, 100, 0xffffff)
  expect(c.pixel(0, 0)).toBe(0xffffff)
  expect(c.pixel(1, 1)).toBe(0xffffff)
  expect(c.rgba.length).toBe(16)
})
