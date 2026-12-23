import type { Desks } from './seating'
import { SHIRTS } from './sprites'

export type LegendLine = { color: number; text: string }

// R10
export function legend(desks: Desks): LegendLine[] {
  return desks.flatMap((w, i) =>
    // ponytail: SHIRTS is non-empty by contract (R8), hence the `!`
    w ? [{ color: SHIRTS[i % SHIRTS.length]!, text: `${i + 1} ${w.activity === 'waiting' ? '! ' : ''}${w.label} · ${w.activity} · ${w.task}` }] : [])
}
