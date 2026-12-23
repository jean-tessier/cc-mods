import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import type { Decor } from '../hooks/domain/decor'
import { DISTANCES, encodePng } from '../hooks/domain/png'
import { drawScene } from '../hooks/domain/scene'
import { sunTimes } from '../hooks/domain/season'
import { MIN_DESKS } from '../hooks/domain/seating'
import { EARN_MS } from '../hooks/domain/tenure'
import type { Activity } from '../hooks/domain/worker'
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

test('R30 no copy reaches further back than deflate can', () => expect(Math.max(...DISTANCES)).toBeLessThanOrEqual(32768))

// The hardest known office of 12 for an encoder that misses the diagonal cubicles: found by hill-climbing.
const HARD = [
  'null plant picture cabinet', 'working cactus note beanbag', 'waiting photo none ficus', 'working lamp pennant ficus',
  'working lamp note beanbag', 'waiting books pennant ficus', 'idle plant picture cabinet', 'null photo note cabinet',
  'waiting photo pennant ficus', 'null lamp picture cabinet', 'working books note beanbag', 'waiting cactus picture bin',
].map(d => d.split(' '))

test('R30 a fully decorated office in mixed states fits one chunk and decodes exactly', () => {
  const desks = HARD.map(([activity], i) => activity === 'null' ? null : { ...worker(i), activity: activity as Activity })
  const decor = HARD.map(([, desk, wall, floor]) => ({ desk, wall, floor }) as Decor)
  const canvas = drawScene(desks, 1136, Array(MIN_DESKS).fill(EARN_MS[2]), 175, sunTimes(46.27, 226), decor)
  const png = encodePng(canvas)!

  expect(decodePng(png).rgba).toEqual(canvas.rgba)
  expect(Math.ceil(png.length / 3) * 4).toBeLessThanOrEqual(4096)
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
