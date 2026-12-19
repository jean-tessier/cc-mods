// R15/R16: each desk index earns working time; tenure unlocks its decor items one by one.
import type { Desks } from './seating'

export type Tenure = readonly number[]
export const EARN_MS = [120_000, 600_000, 1_800_000] as const // 2, 10, 30 min

export function accrue(t: Tenure, desks: Desks, ms: number): Tenure {
  if (!desks.some(d => d?.activity === 'working')) return t
  return Array.from({ length: Math.max(t.length, desks.length) }, (_, i) =>
    (t[i] ?? 0) + (desks[i]?.activity === 'working' ? ms : 0))
}

export function itemsEarned(ms: number): 0 | 1 | 2 | 3 {
  return EARN_MS.filter((e) => ms >= e).length as 0 | 1 | 2 | 3
}

// R17: what the store holds may be missing or corrupt; read it as earned ms, bad entries as 0.
export function parseTenure(v: unknown): Tenure {
  return Array.isArray(v) ? v.map((ms) => (typeof ms === 'number' && Number.isFinite(ms) && ms >= 0 ? ms : 0)) : []
}

// R17: overlapping sessions count shared work once: the larger total per desk wins.
export function mergeTenure(a: Tenure, b: Tenure): Tenure {
  return Array.from({ length: Math.max(a.length, b.length) }, (_, i) => Math.max(a[i] ?? 0, b[i] ?? 0))
}
