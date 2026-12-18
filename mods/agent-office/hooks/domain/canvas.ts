// An opaque RGBA picture, drawn in 0xRRGGBB colours.
export class Canvas {
  readonly width: number
  readonly height: number
  readonly rgba: Uint8Array

  constructor(width: number, height: number) {
    this.width = width
    this.height = height
    this.rgba = new Uint8Array(width * height * 4)
    for (let i = 3; i < this.rgba.length; i += 4) this.rgba[i] = 255
  }

  fill(x: number, y: number, w: number, h: number, rgb: number): void {
    const x0 = Math.max(0, x), y0 = Math.max(0, y)
    const x1 = Math.min(this.width, x + w), y1 = Math.min(this.height, y + h)
    for (let py = y0; py < y1; py++) {
      for (let px = x0; px < x1; px++) {
        const i = (py * this.width + px) * 4
        this.rgba[i] = (rgb >> 16) & 255
        this.rgba[i + 1] = (rgb >> 8) & 255
        this.rgba[i + 2] = rgb & 255
      }
    }
  }

  pixel(x: number, y: number): number {
    const i = (y * this.width + x) * 4
    return (this.rgba[i]! << 16) | (this.rgba[i + 1]! << 8) | this.rgba[i + 2]!
  }
}
