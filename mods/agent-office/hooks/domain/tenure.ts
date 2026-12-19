// R15/R16: each desk index earns working time; tenure unlocks its decor items one by one.
import type { Desks } from './seating'

export type Tenure = readonly number[]
export const EARN_MS = [120_000, 600_000, 1_800_000] as const // 2, 10, 30 min

export function accrue(t: Tenure, desks: Desks, ms: number): Tenure {
  return Array.from({ length: Math.max(t.length, desks.length) }, (_, i) =>
    (t[i] ?? 0) + (desks[i]?.activity === 'working' ? ms : 0))
}

export function itemsEarned(ms: number): 0 | 1 | 2 | 3 {
  return EARN_MS.filter((e) => ms >= e).length as 0 | 1 | 2 | 3
}
