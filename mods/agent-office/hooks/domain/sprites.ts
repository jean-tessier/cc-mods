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
