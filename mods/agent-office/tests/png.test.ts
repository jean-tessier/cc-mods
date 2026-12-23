import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import { encodePng } from '../hooks/domain/png'
import { drawScene } from '../hooks/domain/scene'
import { MIN_DESKS } from '../hooks/domain/seating'
import { EARN_MS } from '../hooks/domain/tenure'
import { decodePng } from './decodePng'

const worker = (i: number) => ({ id: `a${i}`, label: 'Ada', task: 'find files', activity: 'working' as const })
const busy = drawScene(Array.from({ length: MIN_DESKS }, (_, i) => worker(i)), 7, Array(MIN_DESKS).fill(EARN_MS[2]), 22 * 60)
const idle = drawScene(Array(MIN_DESKS).fill(null), 0, [], 12 * 60)

for (const [name, canvas] of [['busy', busy], ['idle', idle]] as const)
  test(`R30 the PNG of the ${name} office decodes to exactly its pixels, and fits one 4096-character chunk`, () => {
    const png = encodePng(canvas)!
    const { width, height, rgba } = decodePng(png)

    expect([width, height]).toEqual([canvas.width, canvas.height])
    expect(rgba).toEqual(canvas.rgba)
    expect(Math.ceil(png.length / 3) * 4).toBeLessThanOrEqual(4096)
  })

test('R30 a 40-desk office, longer than the 32768 bytes a copy reaches back, decodes to exactly its pixels', { timeoutMs: 20_000 }, () => {
  const big = drawScene(Array.from({ length: 40 }, (_, i) => worker(i)), 7, Array(40).fill(EARN_MS[2]), 22 * 60)

  expect((big.width + 1) * big.height).toBeGreaterThan(32768)
  expect(decodePng(encodePng(big)!).rgba).toEqual(big.rgba)
})

// a picture of `n` colours, one a pixel
const colours = (n: number) => {
  const c = new Canvas(n, 1)
  for (let i = 0; i < n; i++) c.fill(i, 0, 1, 1, i * 257)
  return c
}

test('R30 256 colours still make a PNG; 257 make none', () => {
  expect(decodePng(encodePng(colours(256))!).rgba).toEqual(colours(256).rgba)
  expect(encodePng(colours(257))).toBeUndefined()
})
