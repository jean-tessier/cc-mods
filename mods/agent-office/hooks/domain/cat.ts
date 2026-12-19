import { CUBICLE, DESKS_PER_ROW } from './seating'
import type { Desks } from './seating'

export const CAT_W = 10, CAT_H = 6, CAT_STEP = 2, WONDER_FRAMES = 4
const LEFT = 4 // first carpet column past the left partition
export type Cat = { x: number; y: number; pose: 'walk-0' | 'walk-1' | 'nap' | 'wonder'; facing: 'left' | 'right' }

// R18 back and forth along the bottom of the last row while anyone works; else a nap at a fixed spot
// R19 at each wall it sits and wonders for WONDER_FRAMES, facing the wall
export function catAt(frame: number, desks: Desks): Cat {
  const width = DESKS_PER_ROW * CUBICLE, height = Math.ceil(desks.length / DESKS_PER_ROW) * CUBICLE
  if (!desks.some(d => d?.activity === 'working')) return { x: LEFT, y: height - 5, pose: 'nap', facing: 'right' }
  const steps = (width - CAT_W - 2 - LEFT) / CAT_STEP, leg = steps + WONDER_FRAMES // frames per crossing; the period is twice this
  const t = frame % (2 * leg), right = t < leg, s = t % leg
  const run = CAT_STEP * Math.min(s + 1, steps) // arrives at the wall on its last step, then sits
  return {
    x: right ? LEFT + run : width - CAT_W - 2 - run,
    y: height - CAT_H - 1,
    pose: s >= steps ? 'wonder' : frame % 2 ? 'walk-1' : 'walk-0',
    facing: right ? 'right' : 'left',
  }
}
