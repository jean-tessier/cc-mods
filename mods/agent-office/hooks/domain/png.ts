import type { Canvas } from './canvas'
import { CUBICLE, DESKS_PER_ROW } from './seating'

// R30: a small indexed PNG. The mod's sandbox has no compressor, so this one is written out: enough
// deflate (RFC 1951) for flat pixel art, not a general encoder.
const u32 = (n: number) => [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]

function crc32(bytes: readonly number[]): number {
  let c = -1
  for (const byte of bytes) {
    c ^= byte
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  }
  return ~c
}

function chunk(type: string, data: readonly number[]): number[] {
  const body = [...Array.from(type, c => c.charCodeAt(0)), ...data]
  return [...u32(data.length), ...body, ...u32(crc32(body))]
}

function adler32(bytes: Uint8Array): number {
  let a = 1, b = 0
  for (const byte of bytes) { a = (a + byte) % 65521; b = (b + a) % 65521 }
  return (b << 16) | a
}

// How far back the office repeats itself, in bytes: a flat run; the cubicles to the left; one and two pixel rows up;
// the cubicles of the row above, from 3 to the right to 3 to the left; two rows of cubicles up.
// Without the diagonal ones, some offices of 12 outgrow the chunk. Deflate reaches 32768.
const ROW = DESKS_PER_ROW * CUBICLE + 1 // a pixel row, with its filter byte
const ABOVE = CUBICLE * ROW // the same cubicle, one row of cubicles up
export const DISTANCES = [
  1, CUBICLE, 2 * CUBICLE, 3 * CUBICLE, ROW, 2 * ROW, ...[-3, -2, -1, 0, 1, 2, 3].map(n => ABOVE + n * CUBICLE), 2 * ABOVE,
]

// One fixed-Huffman block. A run of 3 or more bytes that repeats at one of DISTANCES is a copy: the longest.
function deflate(bytes: Uint8Array): number[] {
  const out: number[] = []
  let used = 8 // bits taken in the last byte
  const bit = (b: number) => {
    if (used === 8) { out.push(0); used = 0 }
    out[out.length - 1]! |= b << used++
  }
  const number = (v: number, n: number) => { for (let i = 0; i < n; i++) bit((v >> i) & 1) } // low bit first
  const code = (v: number, n: number) => { while (n--) bit((v >> n) & 1) } // high bit first
  const symbol = (s: number) => {
    if (s < 144) code(48 + s, 8)
    else if (s < 256) code(400 + s - 144, 9)
    else if (s < 280) code(s - 256, 7)
    else code(192 + s - 280, 8)
  }
  const copy = (length: number, distance: number) => {
    const l = length - 3, le = Math.max(0, 29 - Math.clz32(l)) // extra bits
    symbol(257 + 4 * le + (l >> le))
    number(l & ((1 << le) - 1), le)
    const d = distance - 1, de = Math.max(0, 30 - Math.clz32(d))
    code(2 * de + (d >> de), 5)
    number(d & ((1 << de) - 1), de)
  }

  number(1, 1) // the last block
  number(1, 2) // fixed Huffman
  for (let i = 0; i < bytes.length;) {
    let length = 0, distance = 0
    for (const d of DISTANCES) {
      let n = 0 // up to 257: deflate's longest, 258, has a code of its own. Before the first byte nothing matches
      while (n < 257 && i + n < bytes.length && bytes[i + n - d] === bytes[i + n]) n++
      if (n > length) { length = n; distance = d }
    }
    if (length < 3) { symbol(bytes[i++]!); continue }
    copy(length, distance)
    i += length
  }
  symbol(256)
  return out
}

// `undefined` when the picture has more than the 256 colours a palette holds. Alpha is dropped: a Canvas is always opaque.
export function encodePng({ width, height, rgba }: Canvas): Uint8Array | undefined {
  const palette = new Map<number, number>()
  const rows = new Uint8Array((width + 1) * height) // each row leads with filter 0, none
  for (let i = 0; i < width * height; i++) {
    const rgb = (rgba[i * 4]! << 16) | (rgba[i * 4 + 1]! << 8) | rgba[i * 4 + 2]!
    if (!palette.has(rgb)) palette.set(rgb, palette.size)
    rows[i + Math.floor(i / width) + 1] = palette.get(rgb)!
  }
  if (palette.size > 256) return undefined
  return Uint8Array.from([
    137, 80, 78, 71, 13, 10, 26, 10,
    ...chunk('IHDR', [...u32(width), ...u32(height), 8, 3, 0, 0, 0]), // 8-bit indexed
    ...chunk('PLTE', [...palette.keys()].flatMap(c => [c >> 16, (c >> 8) & 255, c & 255])),
    ...chunk('IDAT', [0x78, 0x01, ...deflate(rows), ...u32(adler32(rows))]),
    ...chunk('IEND', []),
  ])
}
