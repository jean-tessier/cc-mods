import { expect, test } from 'claude-code/testing'
import { Canvas } from '../hooks/domain/canvas'
import { SVG_MAX, svgSource } from '../hooks/domain/svg'
import { drawScene } from '../hooks/domain/scene'
import { MIN_DESKS } from '../hooks/domain/seating'
import { EARN_MS } from '../hooks/domain/tenure'
import type { Worker } from '../hooks/domain/worker'

test('R31 one path per colour, a subpath per row run, sized by the scale, crisp', () => {
  const c = new Canvas(3, 2)
  c.fill(0, 0, 2, 1, 0xff0000)
  c.fill(2, 0, 1, 2, 0x00ff00)
  expect(svgSource(c, 2)).toBe(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2" width="6" height="4" shape-rendering="crispEdges">'
    + '<path fill="#ff0000" d="M0 0h2v1h-2z"/>'
    + '<path fill="#00ff00" d="M2 0h1v1h-1zM2 1h1v1h-1z"/>'
    + '<path fill="#000000" d="M0 1h2v1h-2z"/>'
    + '</svg>',
  )
})

test('R31 a busy full office stays under the Svg source cap', () => {
  const working = (i: number): Worker => ({ id: `a${i}`, label: 'Explore', task: 't', activity: i % 2 ? 'working' : 'waiting' })
  const desks = Array.from({ length: MIN_DESKS }, (_, i) => working(i))
  const longest = Math.max(...[0, 480, 720, 1200].map(minute =>
    svgSource(drawScene(desks, 1, desks.map(() => EARN_MS[2]), minute), 4)!.length))
  expect(longest).toBeLessThanOrEqual(SVG_MAX)
})

test('R31 an office too big for the cap gives no SVG', () => {
  const desks = Array.from({ length: 32 }, (_, i): Worker => ({ id: `a${i}`, label: 'Explore', task: 't', activity: 'working' }))
  expect(svgSource(drawScene(desks, 1, desks.map(() => EARN_MS[2]), 720), 4)).toBeUndefined()
})
