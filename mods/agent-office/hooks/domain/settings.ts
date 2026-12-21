import { isMeanFrames } from './redecor'

// R29: the parts of a repo's .claude/agent-office.json that hold; anything else is dropped.
export function repoSettings(raw: unknown): { redecorateEvery?: number } {
  const v = (raw as { redecorateEvery?: unknown } | null)?.redecorateEvery
  return isMeanFrames(v) ? { redecorateEvery: v } : {}
}
