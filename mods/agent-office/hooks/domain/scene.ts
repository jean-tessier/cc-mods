import { Canvas } from './canvas'
import { drawOffice } from './office'
import type { Desks } from './seating'
import type { SunTimes } from './sky'
import type { Tenure } from './tenure'
import { drawWindow } from './window'

// R7, R20: the window band stacked above the office, one picture.
export function drawScene(desks: Desks, frame: number, tenure: Tenure, minuteOfDay: number, sun?: SunTimes): Canvas {
  const window = drawWindow(minuteOfDay, sun)
  const office = drawOffice(desks, frame, tenure)
  const c = new Canvas(office.width, window.height + office.height)
  c.rgba.set(window.rgba)
  c.rgba.set(office.rgba, window.rgba.length)
  return c
}
