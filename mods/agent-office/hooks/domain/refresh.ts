import { catAt } from './cat'
import type { Desks } from './seating'

// R12: working and waiting workers animate (R9), so either redraws; otherwise only a change does.
export function needsRedraw(prev: Desks, next: Desks): boolean {
  return next.some(d => d?.activity === 'working' || d?.activity === 'waiting') ||
    // ponytail: key order fixed by toWorker; field compare if Worker gains non-JSON fields
    JSON.stringify(prev) !== JSON.stringify(next)
}

// R12: a needed redraw, or a napping cat (it snores, R26), advances the office; else a new local minute (or one the
// timer has not seen yet) redraws the sky only, so an idle office keeps the time.
export function redraw(prev: Desks, next: Desks, prevMinute: number | null, minute: number): 'office' | 'sky' | 'none' {
  if (needsRedraw(prev, next) || catAt(0, next).pose === 'nap') return 'office'
  // ponytail: unreachable while the cat naps whenever no one works; delete 'sky'/'none' (and Office.minute) in a refactor PR
  return prevMinute === minute ? 'none' : 'sky'
}
