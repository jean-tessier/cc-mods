import { CUBICLE, DESKS_PER_ROW } from './seating'
import type { Desks } from './seating'
import { SILL } from './window'
import { ZZZ } from './sprites'

export const CAT_W = 10, CAT_H = 6, CAT_STEP = 2, WONDER_FRAMES = 4
const LEFT = 4 // first carpet column past the left partition
export type Cat = { x: number; y: number; pose: 'walk-0' | 'walk-1' | 'nap' | 'wonder'; facing: 'left' | 'right' }

// R18 back and forth along the windowsill while anyone works; else a nap at a fixed spot on it (window coordinates)
// R19 at each wall it sits and wonders for WONDER_FRAMES, facing the wall
export function catAt(frame: number, desks: Desks): Cat {
  const width = DESKS_PER_ROW * CUBICLE
  if (!desks.some(d => d?.activity === 'working')) return { x: LEFT, y: SILL - 4, pose: 'nap', facing: 'right' }
  const steps = (width - CAT_W - 2 - LEFT) / CAT_STEP, leg = steps + WONDER_FRAMES // frames per crossing; the period is twice this
  const t = frame % (2 * leg), right = t < leg, s = t % leg
  const run = CAT_STEP * Math.min(s + 1, steps) // arrives at the wall on its last step, then sits
  return {
    x: right ? LEFT + run : width - CAT_W - 2 - run,
    y: SILL - CAT_H,
    pose: s >= steps ? 'wonder' : frame % 2 ? 'walk-1' : 'walk-0',
    facing: right ? 'right' : 'left',
  }
}

// R26 a napping cat snores: z's rise up and to its right, growing, one more each frame, then repeat
const ZZZ_AT = [[9, -4], [13, -10], [18, -15]] as const // offsets from the cat, one per ZZZ sprite
export function zzzAt(frame: number, desks: Desks): { sprite: readonly string[]; x: number; y: number }[] {
  const cat = catAt(frame, desks)
  if (cat.pose !== 'nap') return []
  return ZZZ.slice(0, frame % ZZZ.length + 1).map((sprite, i) => ({ sprite, x: cat.x + ZZZ_AT[i]![0], y: cat.y + ZZZ_AT[i]![1] }))
}
