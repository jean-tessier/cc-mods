import { expect, test } from 'claude-code/testing'
import { fitPicture } from '../hooks/domain/picture'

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
