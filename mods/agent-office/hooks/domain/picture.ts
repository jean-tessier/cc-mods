import type { Canvas } from './canvas'
import { encodePng } from './png'

const clamp = (n: number) => Math.min(255, Math.max(1, n))

// R13: fill the pane's width; terminal cells are ~1:2, so rows are half the aspect.
export function fitPicture(bodyColumns: number, width: number, height: number): { columns: number; rows: number } {
  const columns = clamp(bodyColumns)
  return { columns, rows: clamp(Math.round((columns * height) / width / 2)) }
}

const MIN_COLUMNS = 34 // about the docked pane's 38; much smaller, the workers get hard to make out

// R13: above the prompt rows are short too; undefined when the picture would be too small.
export function fitAbovePrompt(bodyColumns: number, freeRows: number, width: number, height: number): { columns: number; rows: number } | undefined {
  const columns = Math.min(bodyColumns, Math.floor((freeRows * 2 * width) / height))
  return columns < MIN_COLUMNS ? undefined : fitPicture(columns, width, height)
}

const base64 = (bytes: Uint8Array) => (bytes as Uint8Array & { toBase64(): string }).toBase64()

// R30: the picture as the Image takes it, a PNG or, with too many colours for one, the raw pixels.
export function pictureSource(canvas: Canvas): { png: string } | { rgba: string; width: number; height: number } {
  const png = encodePng(canvas)
  return png ? { png: base64(png) } : { rgba: base64(canvas.rgba), width: canvas.width, height: canvas.height }
}
