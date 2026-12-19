import { CUBICLE, DESKS_PER_ROW } from './seating'
import type { Desks } from './seating'

export const CAT_W = 10, CAT_H = 6, CAT_STEP = 2
const LEFT = 4 // first carpet column past the left partition
export type Cat = { x: number; y: number; pose: 'walk-0' | 'walk-1' | 'nap'; facing: 'left' | 'right' }

// R18 back and forth along the bottom of the last row while anyone works; else a nap at a fixed spot
export function catAt(frame: number, desks: Desks): Cat {
  const width = DESKS_PER_ROW * CUBICLE, height = Math.ceil(desks.length / DESKS_PER_ROW) * CUBICLE
  if (!desks.some(d => d?.activity === 'working')) return { x: LEFT, y: height - 5, pose: 'nap', facing: 'right' }
  const crossing = (width - CAT_W - 2 - LEFT) / CAT_STEP // frames per crossing; the period is twice this
  const t = frame % (2 * crossing), right = t < crossing
  return {
    x: LEFT + CAT_STEP * (right ? t : 2 * crossing - t),
    y: height - CAT_H - 1,
    pose: frame % 2 ? 'walk-1' : 'walk-0',
    facing: right ? 'right' : 'left',
  }
}
