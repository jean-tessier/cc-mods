// An opaque RGBA picture, drawn in 0xRRGGBB colours.
export class Canvas {
  readonly rgba: Uint8Array
  constructor(readonly width: number, readonly height: number) {
    throw new Error('todo')
  }
  fill(x: number, y: number, w: number, h: number, rgb: number): void {
    throw new Error('todo')
  }
  pixel(x: number, y: number): number {
    throw new Error('todo')
  }
}
