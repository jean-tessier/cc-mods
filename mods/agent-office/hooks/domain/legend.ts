import type { Desks } from './seating'
import { SHIRTS } from './sprites'
import { ACTIVITIES } from './worker'
import type { Worker } from './worker'

export type LegendLine = { color: number; text: string }

const isMarked = (w: Worker) => w.activity === 'waiting' || w.activity === 'blocked'
const doing = (w: Worker) => w.activity === 'blocked' ? `needs you: ${w.tool}` : w.activity

// R10
export function legend(desks: Desks): LegendLine[] {
  return desks.flatMap((w, i) =>
    // ponytail: SHIRTS is non-empty by contract (R8), hence the `!`
    w ? [{ color: SHIRTS[i % SHIRTS.length]!, text: `${i + 1} ${isMarked(w) ? '! ' : ''}${w.label} · ${doing(w)} · ${w.task}` }] : [])
}

// R32
export function summary(desks: Desks): string {
  const workers = desks.filter(w => w !== null)
  if (workers.length === 0) return 'Office: no agents at work'
  const counts = ACTIVITIES
    .map(activity => ({ activity, n: workers.filter(w => w.activity === activity).length }))
    .filter(({ n }) => n > 0)
    .map(({ activity, n }) => `${n} ${activity !== 'blocked' ? activity : n === 1 ? 'needs you' : 'need you'}`)
  return `Office: ${[`${workers.length} agent${workers.length === 1 ? '' : 's'}`, ...counts].join(', ')}`
}
