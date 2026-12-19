import type { Desks } from './seating'

// R12: a seated worker animates, so any one redraws; otherwise only a change does.
export function needsRedraw(prev: Desks, next: Desks): boolean {
  return next.some(d => d !== null) ||
    // ponytail: key order fixed by toWorker; field compare if Worker gains non-JSON fields
    JSON.stringify(prev) !== JSON.stringify(next)
}
