import { Canvas } from './canvas'
import { CAT_W, catAt, zzzAt } from './cat'
import { drawOffice, stamp } from './office'
import type { Decor } from './decor'
import { CUBICLE, DESKS_PER_ROW, officeHeight } from './seating'
import type { Desks } from './seating'
import type { SunTimes } from './sky'
import type { Tenure } from './tenure'
import { CAT, WONDER_BUBBLE } from './sprites'
import { SILL, WINDOW_H, drawWindow } from './window'

// R7: the scene's size, known without drawing it.
export const sceneSize = (desks: number) => ({ width: DESKS_PER_ROW * CUBICLE, height: WINDOW_H + officeHeight(desks) })

// R7, R20: the window band stacked above the office, one picture.
// R18, R19: the cat on the sill, in front of the sky and skyline; R26: its snore above it.
export function drawScene(desks: Desks, frame: number, tenure: Tenure, minuteOfDay: number, sun?: SunTimes, decor?: readonly Decor[]): Canvas {
  const window = drawWindow(minuteOfDay, sun)
  const office = drawOffice(desks, frame, tenure, decor)
  const { width, height } = sceneSize(desks.length)
  const c = new Canvas(width, height)
  c.rgba.set(window.rgba)
  c.rgba.set(office.rgba, window.rgba.length)
  const cat = catAt(frame, desks), sprite = CAT[cat.pose]
  stamp(c, cat.facing === 'left' ? sprite.map(row => [...row].reverse().join('')) : sprite, cat.x, cat.y, {})
  if (cat.pose === 'wonder') // beside it, on the room side, 1px away, standing on the sill
    stamp(c, WONDER_BUBBLE, cat.facing === 'left' ? cat.x + CAT_W + 1 : cat.x - WONDER_BUBBLE[0]!.length - 1, SILL - WONDER_BUBBLE.length, {})
  for (const z of zzzAt(frame, desks)) stamp(c, z.sprite, z.x, z.y, {})
  return c
}
