// R14: each agent's cubicle is adorned from its id — looks random, never flickers.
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
  return {
    desk: DESK_DECOR[h % DESK_DECOR.length]!,
    wall: WALL_DECOR[(h >>> 8) % WALL_DECOR.length]!,
    floor: FLOOR_DECOR[(h >>> 16) % FLOOR_DECOR.length]!,
  }
}
