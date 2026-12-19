import type { Worker } from './worker'

export type Desks = readonly (Worker | null)[]
export const MIN_DESKS = 12
export const CUBICLE = 32
export const DESKS_PER_ROW = 4
export const AISLE = 8 // the floor below the last row, where the cat walks

// R7
export const officeHeight = (desks: number) => Math.ceil(desks / DESKS_PER_ROW) * CUBICLE + AISLE

// R3-R6
export function arrange(prev: Desks, workers: readonly Worker[]): Desks {
  const byId = new Map(workers.map((w) => [w.id, w]))
  const desks = prev.map((d) => (d && byId.get(d.id)) || null)
  const seated = new Set(desks.map((d) => d?.id))
  for (const w of workers) {
    if (seated.has(w.id)) continue
    const free = desks.indexOf(null)
    if (free < 0) desks.push(w)
    else desks[free] = w
  }
  while (desks.length > MIN_DESKS && desks[desks.length - 1] === null) desks.pop()
  while (desks.length < MIN_DESKS) desks.push(null)
  return desks
}
