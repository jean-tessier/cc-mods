import type { Desks } from './seating'
import { SHIRTS } from './sprites'
import { ACTIVITIES } from './worker'

export type LegendLine = { color: number; text: string }

// R10
export function legend(desks: Desks): LegendLine[] {
  return desks.flatMap((w, i) =>
    // ponytail: SHIRTS is non-empty by contract (R8), hence the `!`
    w ? [{ color: SHIRTS[i % SHIRTS.length]!, text: `${i + 1} ${w.activity === 'waiting' ? '! ' : ''}${w.label} · ${w.activity} · ${w.task}` }] : [])
}

// R32
export function summary(desks: Desks): string {
  const workers = desks.filter(w => w !== null)
  if (workers.length === 0) return 'Office: no agents at work'
  const counts = ACTIVITIES
    .map(activity => ({ activity, n: workers.filter(w => w.activity === activity).length }))
    .filter(({ n }) => n > 0)
    .map(({ activity, n }) => `${n} ${activity}`)
  return `Office: ${[`${workers.length} agent${workers.length === 1 ? '' : 's'}`, ...counts].join(', ')}`
}
