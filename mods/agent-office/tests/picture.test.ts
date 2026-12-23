import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import { fitAbovePrompt, fitPicture, pictureSource } from '../hooks/domain/picture'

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

test('R13 above the prompt the picture shrinks to the free rows, keeping its aspect', () => {
  expect(fitAbovePrompt(216, 20, 128, 120)).toEqual({ columns: 42, rows: 20 })
  expect(fitAbovePrompt(40, 30, 128, 120)).toEqual({ columns: 40, rows: 19 }) // the width is the tighter limit
})

test('R13 above the prompt a picture under 34 columns is not worth drawing', () => {
  expect(fitAbovePrompt(216, 16, 128, 120)).toEqual({ columns: 34, rows: 16 })
  expect(fitAbovePrompt(216, 15, 128, 120)).toBeUndefined()
  expect(fitAbovePrompt(33, 30, 128, 120)).toBeUndefined()
  expect(fitAbovePrompt(216, -5, 128, 120)).toBeUndefined()
})

test('R13 above the prompt the picture never takes more than the free rows', () => {
  for (const height of [120, 152, 184, 216])
    for (let free = 1; free <= 60; free++)
      expect((fitAbovePrompt(296, free, 128, height)?.rows ?? 0) <= free).toBe(true)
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
