import { Canvas } from './canvas'
import { AISLE, CUBICLE, DESKS_PER_ROW, officeHeight } from './seating'
import type { Desks } from './seating'
import { CAT_W, catAt } from './cat'
import type { Worker } from './worker'
import { decorate } from './decor'
import { itemsEarned } from './tenure'
import type { Tenure } from './tenure'
import { BUBBLE, CAT, CHAIR, COLOURS, DECOR, KEYBOARD, LEANING, MONITOR, MOUSE, MUG, PALETTE, SHIRTS, STEAM, TYPING, WONDER_BUBBLE } from './sprites'

export { CUBICLE, DESKS_PER_ROW }

// R7-R9, R14, R16, R18, R19
export function drawOffice(desks: Desks, frame: number, tenure: Tenure = []): Canvas {
  const c = new Canvas(DESKS_PER_ROW * CUBICLE, officeHeight(desks.length))
  const rowsEnd = c.height - AISLE
  c.fill(0, 0, c.width, rowsEnd, COLOURS.carpet) // slots past the last desk are bare floor
  for (let py = 0; py < rowsEnd; py += 4)
    for (let px = (py % 8) / 2; px < c.width; px += 4) c.fill(px, py, 1, 1, COLOURS.carpetDot)
  c.fill(0, rowsEnd, c.width, AISLE, COLOURS.aisle) // the cat's path, below the last row
  desks.forEach((worker, i) =>
    drawCubicle(c, (i % DESKS_PER_ROW) * CUBICLE, Math.floor(i / DESKS_PER_ROW) * CUBICLE, worker, SHIRTS[i % SHIRTS.length]!, frame, i, tenure[i] ?? 0))
  for (let y = 0; y < rowsEnd; y += CUBICLE) { // closing partition on the right edge
    c.fill(c.width - 2, y, 2, CUBICLE, COLOURS.wall)
    c.fill(c.width - 2, y, 1, CUBICLE, COLOURS.wallShadow)
    c.fill(c.width - 2, y, 2, 1, COLOURS.wallTop)
  }
  const cat = catAt(frame, desks) // last, over the furniture
  const sprite = CAT[cat.pose]
  stamp(c, cat.facing === 'left' ? sprite.map(row => [...row].reverse().join('')) : sprite, cat.x, cat.y, {})
  if (cat.pose === 'wonder') // over its head, on the wall side, below the workers
    stamp(c, WONDER_BUBBLE, cat.facing === 'left' ? cat.x : cat.x + CAT_W - WONDER_BUBBLE[0]!.length, cat.y - WONDER_BUBBLE.length, {})
  return c
}

function drawCubicle(c: Canvas, x: number, y: number, worker: Worker | null, shirt: number, frame: number, i: number, ms: number) {
  const k = COLOURS
  c.fill(x, y + 4, CUBICLE, 1, k.wallShadow)
  c.fill(x + 3, y, 1, CUBICLE, k.wallShadow)
  c.fill(x, y, CUBICLE, 4, k.wall)
  c.fill(x, y, 3, CUBICLE, k.wall)
  c.fill(x, y, CUBICLE, 1, k.wallTop)
  c.fill(x, y, 1, CUBICLE, k.wallTop)

  c.fill(x + 5, y + 6, 26, 8, k.desk)
  c.fill(x + 5, y + 6, 26, 1, k.deskTop)
  c.fill(x + 5, y + 14, 26, 2, k.deskFront)

  const activity = worker?.activity
  const screen = activity === 'working' || activity === 'waiting' ? k.screenLit
    : activity === 'idle' ? k.screenDim : k.screenOff
  stamp(c, MONITOR, x + 11, y + 3, { m: screen })
  if (activity === 'idle') c.fill(x + 22, y + 9, 1, 1, 0x7cff7c) // standby light
  if (activity === 'working' || activity === 'waiting') {
    const shift = activity === 'working' ? frame % 2 : 0
    for (let row = shift; row < 5; row += 2)
      c.fill(x + 13, y + 4 + row, 3 + ((row * 5 + shift * 3) % 7), 1, k.screenText)
  }
  stamp(c, KEYBOARD, x + 13, y + 12, {})
  stamp(c, MOUSE, x + 24, y + 12, {})
  const earned = itemsEarned(ms) // the desk owns its decor; empty or not, it shows what it has earned
  const decor = decorate(`desk-${i}`)
  if (earned >= 1) stamp(c, DECOR[decor.desk], x + 5, y + 4, {})
  if (earned >= 2 && decor.wall !== 'none') stamp(c, DECOR[decor.wall], x + 25, y, {})
  const floor = earned < 3 || decor.floor === 'none' ? [] : DECOR[decor.floor]
  stamp(c, floor, x + 24, y + 31 - floor.length, {})
  if (worker) stamp(c, MUG, x + 26, y + 9, {}) // the mug belongs to the worker
  if (activity === 'working') stamp(c, STEAM[frame % 2]!, x + 26, y + 6, { s: k.steam }) // hot coffee for the busy

  if (worker?.activity === 'working') stamp(c, TYPING[frame % 2]!, x + 12, y + 13, { S: shirt })
  else if (worker) stamp(c, LEANING, x + 12, y + 16, { S: shirt })
  stamp(c, CHAIR, x + 13, y + 21, {})
  if (worker?.activity === 'waiting' && frame % 2 === 0) stamp(c, BUBBLE, x + 22, y + 9, {})
}

function stamp(c: Canvas, sprite: readonly string[], x: number, y: number, extra: Record<string, number>) {
  sprite.forEach((line, dy) => {
    for (let dx = 0; dx < line.length; dx++) {
      const rgb = extra[line[dx]!] ?? PALETTE[line[dx]!]
      if (rgb !== undefined) c.fill(x + dx, y + dy, 1, 1, rgb)
    }
  })
}
