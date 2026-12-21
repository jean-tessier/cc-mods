import type { Canvas } from './canvas'
import { encodePng } from './png'

const clamp = (n: number) => Math.min(255, Math.max(1, n))

// R13: fill the pane's width; terminal cells are ~1:2, so rows are half the aspect.
export function fitPicture(bodyColumns: number, width: number, height: number): { columns: number; rows: number } {
  const columns = clamp(bodyColumns)
  return { columns, rows: clamp(Math.round((columns * height) / width / 2)) }
}

const base64 = (bytes: Uint8Array) => (bytes as Uint8Array & { toBase64(): string }).toBase64()

// R30: the picture as the Image takes it, a PNG or, with too many colours for one, the raw pixels.
export function pictureSource(canvas: Canvas): { png: string } | { rgba: string; width: number; height: number } {
  const png = encodePng(canvas)
  return png ? { png: base64(png) } : { rgba: base64(canvas.rgba), width: canvas.width, height: canvas.height }
}
