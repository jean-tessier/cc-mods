import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import { fitPicture, pictureSource } from '../hooks/domain/picture'

test('R13 40 columns over a 128x32 office, cells ~1:2, gives 5 rows', () => {
  expect(fitPicture(40, 128, 32)).toEqual({ columns: 40, rows: 5 })
})

test('R13 columns are clamped to 1-255', () => {
  expect(fitPicture(0, 128, 32).columns).toBe(1)
  expect(fitPicture(999, 128, 32).columns).toBe(255)
})

test('R13 rows never drop below 1', () => {
  expect(fitPicture(1, 128, 32).rows).toBe(1)
})

test('R13 a tall canvas is clamped to 255 rows', () => {
  expect(fitPicture(255, 128, 32 * 100).rows).toBe(255)
})

const painted = (colours: number) => {
  const c = new Canvas(colours, 1)
  for (let i = 0; i < colours; i++) c.fill(i, 0, 1, 1, i)
  return c
}

test('R30 the picture is sent as a PNG', () => {
  expect(Object.keys(pictureSource(painted(2)))).toEqual(['png'])
})

test('R30 a picture of more than 256 colours falls back to its RGBA pixels', () => {
  const c = painted(257)
  expect(pictureSource(c)).toEqual({ rgba: (c.rgba as Uint8Array & { toBase64(): string }).toBase64(), width: 257, height: 1 })
})
