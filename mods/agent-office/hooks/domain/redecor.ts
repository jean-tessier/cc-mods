import { decorate, DESK_DECOR, FLOOR_DECOR, WALL_DECOR, type Decor } from './decor'

// R28: a cubicle changes on average once every DEFAULT_MEAN_FRAMES frames (10 min at 500 ms).
export const DEFAULT_MEAN_FRAMES = 1200

// R28: 0 (never) or a finite number of frames ≥ 1.
export const isMeanFrames = (n: unknown): n is number =>
  n === 0 || (typeof n === 'number' && Number.isFinite(n) && n >= 1)

export function changeChance(meanFrames: unknown): number {
  if (meanFrames === 0) return 0
  return 1 / (isMeanFrames(meanFrames) ? meanFrames : DEFAULT_MEAN_FRAMES)
}

const CATALOGUE = { desk: DESK_DECOR, wall: WALL_DECOR, floor: FLOOR_DECOR } as const
type Slot = keyof typeof CATALOGUE
const pick = <T>(xs: readonly T[], random: () => number): T => xs[Math.floor(random() * xs.length)]!

// R27: exactly one change — replace a filled slot, add to an empty wall/floor, or remove from a filled one.
export function redecorate(d: Decor, random: () => number): Decor {
  const extras = ['wall', 'floor'] as const
  const empty = extras.filter(s => d[s] === 'none'), filled = extras.filter(s => d[s] !== 'none')
  const kinds = ['replace', ...(empty.length ? ['add'] : []), ...(filled.length ? ['remove'] : [])]
  const kind = pick(kinds, random)
  const slot: Slot = pick(kind === 'replace' ? ['desk', ...filled] : kind === 'add' ? empty : filled, random)
  const item = kind === 'remove' ? 'none'
    : pick((CATALOGUE[slot] as readonly string[]).filter(i => i !== 'none' && i !== d[slot]), random)
  return { ...d, [slot]: item }
}

// R27: one frame — each cubicle independently redecorates with the given chance.
export function tickDecor(decor: readonly Decor[], desks: number, chance: number, random: () => number): Decor[] {
  return Array.from({ length: Math.max(decor.length, desks) }, (_, i) => {
    const d = decor[i] ?? decorate(`desk-${i}`)
    return random() < chance ? redecorate(d, random) : d
  })
}
