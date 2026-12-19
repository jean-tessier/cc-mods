// R14: each cubicle is adorned from its desk key — looks random, never flickers.
export const DESK_DECOR = ['plant', 'cactus', 'lamp', 'books', 'photo'] as const
export const WALL_DECOR = ['none', 'note', 'picture', 'pennant'] as const
export const FLOOR_DECOR = ['none', 'ficus', 'bin', 'cabinet', 'beanbag'] as const

export type DeskItem = (typeof DESK_DECOR)[number]
export type WallItem = (typeof WALL_DECOR)[number]
export type FloorItem = (typeof FLOOR_DECOR)[number]
export type Decor = { desk: DeskItem; wall: WallItem; floor: FloorItem }

export function decorate(id: string): Decor {
  let h = 0x811c9dc5 // FNV-1a
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b) >>> 0 // murmur3 final mix: keys that differ in one
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35) >>> 0 // character no longer repeat every few desks
  h = (h ^ (h >>> 16)) >>> 0
  return {
    desk: DESK_DECOR[h % DESK_DECOR.length]!,
    wall: WALL_DECOR[(h >>> 8) % WALL_DECOR.length]!,
    floor: FLOOR_DECOR[(h >>> 16) % FLOOR_DECOR.length]!,
  }
}
