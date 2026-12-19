import type { Desks } from './seating'

// R12: working and waiting workers animate (R9), so either redraws; otherwise only a change does.
export function needsRedraw(prev: Desks, next: Desks): boolean {
  return next.some(d => d?.activity === 'working' || d?.activity === 'waiting') ||
    // ponytail: key order fixed by toWorker; field compare if Worker gains non-JSON fields
    JSON.stringify(prev) !== JSON.stringify(next)
}
