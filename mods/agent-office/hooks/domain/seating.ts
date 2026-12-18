import type { Worker } from './worker'

export type Desks = readonly (Worker | null)[]
export const MIN_DESKS = 4

// R3-R6
export function arrange(prev: Desks, workers: readonly Worker[]): Desks {
  throw new Error('todo')
}
