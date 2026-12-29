import { duration } from './duration'

const HOUR = 3_600_000
const TOO_EARLY = 0.05 // of the window: a pace read off less is noise

const WINDOWS = [
  { kind: 'five_hour', label: '5h', length: 5 * HOUR },
  { kind: 'seven_day', label: '7d', length: 7 * 24 * HOUR },
]

export type Limit = { kind: string; percentUsed: number; resetsAt?: string }

// Under 100 never reads 100%: that would say the window is used up.
const percent = (used: number) => `${used < 100 ? Math.min(99, Math.round(used)) : Math.round(used)}%`

// One limit's text; undefined when it has nothing true to say. The forecast
// assumes the average pace since the window opened holds.
const limitText = ({ kind, percentUsed, resetsAt }: Limit, now: number): string | undefined => {
  const window = WINDOWS.find(w => w.kind === kind)
  if (!window) return undefined
  const { label, length } = window
  const used = `${label} ${percent(percentUsed)}`

  const resetsIn = Date.parse(resetsAt ?? '') - now
  if (Number.isNaN(resetsIn)) return used
  if (resetsIn <= 0) return undefined // it has reset since: a stale reading
  if (percentUsed >= 100) return `${label} out · back in ${duration(resetsIn)}`

  const elapsed = length - resetsIn
  if (elapsed < TOO_EARLY * length) return used
  const emptyIn = ((100 - percentUsed) * elapsed) / percentUsed
  if (emptyIn >= resetsIn) return `${used} · lasts until reset`
  return `${used} · out in ~${duration(emptyIn)} (resets in ${duration(resetsIn)})`
}

export const usageLine = (limits: Limit[], now: number): string | undefined =>
  limits.map(l => limitText(l, now)).filter(Boolean).join(' │ ') || undefined
