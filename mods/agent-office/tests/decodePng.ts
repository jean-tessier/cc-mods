// A minimal PNG reader for the tests, written from RFC 1950, 1951 and 2083, sharing nothing with hooks/domain/png.ts.
// It reads what the mod writes: 8-bit indexed, unfiltered rows, one fixed-Huffman block. Anything else throws.
const LENGTH = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258]
const LENGTH_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
const DISTANCE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577]
const DISTANCE_BITS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13]

const must = (ok: boolean, what: string) => { if (!ok) throw new Error(`bad PNG: ${what}`) }
const u32 = (b: Uint8Array, at: number) => new DataView(b.buffer, b.byteOffset).getUint32(at)

function crc32(b: Uint8Array): number {
  let c = 0xffffffff
  for (const x of b) for (let k = 0; k < 8; k++) c = (c ^ (x >> k)) & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1
  return ~c >>> 0
}

function inflate(z: Uint8Array): Uint8Array {
  must((z[0]! & 15) === 8 && ((z[0]! << 8) | z[1]!) % 31 === 0, 'zlib header')
  const out: number[] = []
  let at = 16
  const bit = () => (z[at >> 3]! >> (at++ & 7)) & 1
  const bits = (n: number) => { let v = 0; for (let i = 0; i < n; i++) v |= bit() << i; return v }
  const code = (n: number, v = 0) => { for (let i = 0; i < n; i++) v = (v << 1) | bit(); return v }
  const symbol = () => {
    const seven = code(7)
    if (seven < 24) return 256 + seven
    const eight = code(1, seven)
    if (eight < 192) return eight - 48
    return eight < 200 ? 280 + eight - 192 : 144 + code(1, eight) - 400
  }
  must(bits(1) === 1 && bits(2) === 1, 'one fixed-Huffman block')
  for (let s = symbol(); s !== 256; s = symbol()) {
    if (s < 256) { out.push(s); continue }
    const length = LENGTH[s - 257]! + bits(LENGTH_BITS[s - 257]!)
    const d = code(5), back = DISTANCE[d]! + bits(DISTANCE_BITS[d]!)
    must(back <= out.length, 'distance')
    for (let i = 0; i < length; i++) out.push(out[out.length - back]!)
  }
  let a = 1, b = 0
  for (const x of out) { a = (a + x) % 65521; b = (b + a) % 65521 }
  const end = (at + 7) >> 3
  must(u32(z, end) === b * 65536 + a && z.length === end + 4, 'Adler-32')
  return Uint8Array.from(out)
}

export function decodePng(png: Uint8Array): { width: number; height: number; rgba: Uint8Array } {
  must([137, 80, 78, 71, 13, 10, 26, 10].every((x, i) => png[i] === x), 'signature')
  const chunks: Record<string, Uint8Array> = {}
  for (let at = 8; at < png.length;) {
    const end = at + 8 + u32(png, at)
    const type = String.fromCharCode(...png.subarray(at + 4, at + 8))
    must(crc32(png.subarray(at + 4, end)) === u32(png, end), `CRC of ${type}`)
    chunks[type] = png.subarray(at + 8, end)
    at = end + 4
  }
  const { IHDR, PLTE, IDAT, IEND } = chunks as Record<string, Uint8Array>
  must(IHDR !== undefined && PLTE !== undefined && IDAT !== undefined && IEND !== undefined, 'chunks')
  const width = u32(IHDR!, 0), height = u32(IHDR!, 4)
  must(IHDR!.subarray(8).join() === '8,3,0,0,0', 'IHDR')
  const rows = inflate(IDAT!)
  must(rows.length === (width + 1) * height, 'size')
  const rgba: number[] = []
  rows.forEach((v, i) => {
    if (i % (width + 1) === 0) return must(v === 0, 'filter')
    must(v * 3 < PLTE!.length, 'palette index')
    rgba.push(PLTE![v * 3]!, PLTE![v * 3 + 1]!, PLTE![v * 3 + 2]!, 255)
  })
  return { width, height, rgba: Uint8Array.from(rgba) }
}
