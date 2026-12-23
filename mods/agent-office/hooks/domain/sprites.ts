import type { DeskItem, FloorItem, WallItem } from './decor'

// The art: colours and pixel grids. '.' is transparent; 'S' is the shirt and
// 'm' the screen, both coloured by the caller.

// Eight saturated, distinct shirt colours (also the legend badges).
export const SHIRTS: readonly number[] = [
  0xe53935, 0x1e88e5, 0x43a047, 0xfdd835, 0x8e24aa, 0xfb8c00, 0x00acc1, 0xec407a,
]

export const COLOURS = {
  carpet: 0x4a6378, carpetDot: 0x40576b,
  wall: 0x8d93a1, wallTop: 0xc9cdd6, wallShadow: 0x3a4f62,
  desk: 0xb98552, deskTop: 0xd2a06a, deskFront: 0x7c5230,
  screenOff: 0x16181d, screenDim: 0x23364c, screenLit: 0x2d6fb4, screenText: 0xa8dcff,
  steam: 0xdce6ee,
  daySky: 0x7ec4ec, nightSky: 0x141c3a, dawnSky: 0xe8a66a, duskSky: 0xc2607a,
  sun: 0xffe14d, moon: 0xf3efd9,
  daySkyline: 0x5b6b80, nightSkyline: 0x262c40, unlitWindow: 0x1a1d26, litWindow: 0xffd27a,
  cat: 0xd9823b, catStripe: 0xa85a24, wonder: 0xeadfc8, snore: 0xf4f8ff,
  bezel: 0xd5dae0, bezelDark: 0x8c949e, keyboard: 0x3a3f48, keys: 0xc4cad2, mouse: 0xeef1f4,
}

export const PALETTE: Record<string, number> = {
  M: 0x2a2c33, // monitor, chair and bubble outline
  H: 0x3c414d, h: 0x5a6070, // chair
  A: 0x4a2f1b, K: 0xf1c27d, // hair, skin
  P: 0x4caf50, p: 0x2e7d32, o: 0xc0603a, // plant
  u: 0xf2f2f2, r: 0x6d3b1e, // mug, coffee
  B: 0xffffff, R: 0xe53935, // bubble
  L: COLOURS.bezel, l: COLOURS.bezelDark, // monitor
  G: COLOURS.keyboard, g: COLOURS.keys, w: COLOURS.mouse,
  C: 0x5f9e3a, c: 0xff7eb6, // cactus and its flower
  y: 0x2f6b5e, Y: 0xfff3a0, // lamp shade, sticky note / lamp glow
  b: 0x3d5a98, n: 0xb23a48, t: 0xd9c27e, // books, pennant
  F: 0x5a3a22, f: 0x9fd3f0, // picture frame, sky
  k: 0x6b7480, X: 0x9aa3ad, // bin, filing cabinet
  Q: 0x7e57c2, q: 0x5e35b1, // beanbag
  T: COLOURS.cat, d: COLOURS.catStripe, W: COLOURS.wonder, Z: COLOURS.snore, // cat, ? bubble, snore
}

// Slim silver monitor; same footprint as before so the screen sits where it did.
export const MONITOR = [
  '.LLLLLLLLLLLL.',
  'LmmmmmmmmmmmmL',
  'LmmmmmmmmmmmmL',
  'LmmmmmmmmmmmmL',
  'LmmmmmmmmmmmmL',
  'LmmmmmmmmmmmmL',
  '.LLLLLLLLLLLL.',
  '......ll......',
  '....llllll....',
]

export const KEYBOARD = [
  'gggggggggg',
  'GGGGGGGGGG',
]

export const MOUSE = ['w', 'w']

export const CHAIR = [
  '..HHHHHH..',
  '.HhhhhhhH.',
  '.HhhhhhhH.',
  '.HhhhhhhH.',
  '.HhhhhhhH.',
  '..HHHHHH..',
  '....HH....',
  '.HHHHHHHH.',
  '.M......M.',
]

// Back view, typing: hands on the keyboard, one up and one down.
export const TYPING = [
  [
    '.K..AAAA....',
    '.S.AAAAAA.K.',
    '.S.AAAAAA.S.',
    '.S.AAAAAA.S.',
    '.SS.KKKK.SS.',
    '.SSSSSSSSSS.',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
  ],
  [
    '....AAAA..K.',
    '.K.AAAAAA.S.',
    '.S.AAAAAA.S.',
    '.S.AAAAAA.S.',
    '.SS.KKKK.SS.',
    '.SSSSSSSSSS.',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
    'SSSSSSSSSSSS',
  ],
]

// Back view, leaning back: head tipped back, arms resting, mug in one hand.
export const LEANING = [
  '....AAAA....',
  '...AAAAAA...',
  '...AAAAAA...',
  '.SS.KKKK.SSu',
  'SSSSSSSSSSSS',
  'SSSSSSSSSSSK',
  'KSSSSSSSSSS.',
  'SSSSSSSSSSSS',
]

export const PLANT = [
  '.P.p.',
  'PpPPp',
  '.PpP.',
  'pPPpP',
  '.pPp.',
  '.ooo.',
  '.ooo.',
]

export const MUG = [
  'uuu.',
  'urru',
  'uuuu',
  'uuu.',
]

// Steam over a hot mug, swaying left/right between frames.
export const STEAM = [
  ['.s..', '..s.', '.s..'],
  ['..s.', '.s..', '..s.'],
]

export const BUBBLE = [
  '.MMMMM.',
  'MBBRBBM',
  'MBBRBBM',
  'MBBRBBM',
  'MBBBBBM',
  'MBBRBBM',
  '.MMMMM.',
  '.MM....',
]

// R9 a calm … : low and cream, unlike the tall red-on-white ! BUBBLE.
export const WAIT_BUBBLE = [
  '.WWWWW.',
  'WWWWWWW',
  'WMWMWMW',
  'WWWWWWW',
  '.WWWWW.',
  '.W.....',
]

// R14 decor, keyed by the names in decor.ts. Desk items sit on the desk's left
// end, wall items pin to the top partition, floor items stand right of the chair.
export const DECOR: Record<Exclude<DeskItem | WallItem | FloorItem, 'none'>, readonly string[]> = {
  plant: PLANT,
  cactus: ['..c..', '..C..', 'C.C..', 'CCC.C', '..CCC', '.ooo.', '.ooo.'],
  lamp: ['.yyy.', 'yyyyy', '.YYY.', '..l..', '..l..', '..l..', '.lll.'],
  books: ['.....', '.....', '.bbb.', 'nnnn.', '.tttt', 'bbbb.', 'nnnnn'],
  photo: ['.....', '.....', 'FFFFF', 'FfffF', 'FPpPF', 'FFFFF', '.F.F.'],
  note: ['YYY', 'YYY', 'YY.'],
  picture: ['FFFFF', 'FfffF', 'FpPpF', 'FFFFF'],
  pennant: ['nnnnn', '.nnn.', '..n..'],
  ficus: ['.P.p.P.', 'PpPPpPp', '.PPpPP.', 'pPpPPpP', '.PpPpP.', '..PpP..', '...r...', '...r...', '..ooo..', '..ooo..', '..ooo..'],
  bin: ['kkkkk', '.kBk.', '.kkk.', '.kkk.', '.kkk.'],
  cabinet: ['XXXXXX', 'XXllXX', 'XXXXXX', 'MMMMMM', 'XXXXXX', 'XXllXX', 'XXXXXX', 'MMMMMM', 'XXXXXX', 'XXllXX', 'XXXXXX'],
  beanbag: ['..QQQ..', '.QQQQQ.', 'QQqQQQQ', 'QqQQQQQ', '.qqqqq.'],
}

// R19 a calm ? : ginger on cream, smaller than the red-on-white ! BUBBLE.
export const WONDER_BUBBLE = [
  '.WWW.',
  'WTTTW',
  'WWWTW',
  'WWTWW',
  'WWWWW',
  'WWTWW',
  '.WWW.',
]

// R26 the napping cat's snore: a small z, a medium z, a big Z.
export const ZZZ = [
  ['ZZZ', '.Z.', 'Z..', 'ZZZ'],
  ['ZZZZ', '..Z.', '.Z..', 'Z...', 'ZZZZ'],
  ['ZZZZZ', '...Z.', '..Z..', '.Z...', 'ZZZZZ'],
]

// R18 the office cat, ginger 'T' with darker stripes 'd', facing right (mirrored to face left).
export const CAT: Record<'walk-0' | 'walk-1' | 'nap' | 'wonder', readonly string[]> = {
  'walk-0': [
    'T......T.T',
    'T......TTT',
    '.TdTdTdTMT',
    '.TTTTTTTT.',
    '.T.T..T.T.',
    'T...T.T...',
  ],
  'walk-1': [
    'T......T.T',
    'T......TTT',
    '.TdTdTdTMT',
    '.TTTTTTTT.',
    '..TT..TT..',
    '..T.T..T.T',
  ],
  nap: [
    '.....T.T',
    '.TdTdTTT',
    'TTTTTTdT',
    'dTTTTTT.',
  ],
  wonder: [ // R19 sitting up, looking at the wall
    '......T.T.',
    '......TTT.',
    '......TMT.',
    '.....TdTT.',
    '.....TdTT.',
    'TTTTTTTTT.',
  ],
}
