import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import type { TierProfile } from '../stadium/types'

// Stadion Hristo Botev ("Koleja", Plovdiv): rebuilt 2023-2026, numbers from memory/hristo-botev.md and OSM
const MAIN: TierProfile = { d0: 0, h0: 1.7, rows: 24, rowDepth: 0.84, rise: 0.48, fascia: 1.7 }
const A_LOWER: TierProfile = { d0: 0, h0: 1.7, rows: 15, rowDepth: 0.84, rise: 0.48, fascia: 1.7 }
const A_VIP: TierProfile = { d0: 14.4, h0: 9.8, rows: 6, rowDepth: 0.92, rise: 0.54, fascia: 1.4 }

const YELLOW = [0xe0a512, 0xd89d10, 0xe6ad18]
const BLACK = 0x1a1c20
const RED = 0xa81d22

// per-block East stand ("Трибуна Изток") glyphs for "БОТЕВ 1912" so no letter is sliced by an aisle or vomitory
const GLYPHS: Record<string, string[]> = {
  'V-1': [
    '#########',
    '##.......',
    '##.......',
    '########.',
    '##.....##',
    '##.....##',
    '##.....##',
    '########.',
  ],
  'V-2': [
    '..#####..',
    '.##...##.',
    '##.....##',
    '##.....##',
    '##.....##',
    '##.....##',
    '.##...##.',
    '..#####..',
  ],
  'V-3': [
    '#######..######',
    '...#.....##....',
    '...#.....##....',
    '...#.....#####.',
    '...#.....##....',
    '...#.....##....',
    '...#.....##....',
    '...#.....######',
  ],
  'V-4': [
    '#######..',
    '##....##.',
    '##....##.',
    '#######..',
    '##.....##',
    '##.....##',
    '##.....##',
    '########.',
  ],
  'V-5': [
    '..##....#####..',
    '.###...##...##.',
    '..##...##...##.',
    '..##....######.',
    '..##........##.',
    '..##........##.',
    '..##.......##..',
    '.####...####...',
  ],
  'V-6': [
    '..##....#####..',
    '.###...##...##.',
    '..##........##.',
    '..##.......##..',
    '..##......##...',
    '..##.....##....',
    '..##....##.....',
    '.####..#######.',
  ],
}

// South stand ("Трибуна Юг") Bultras crest on a black field: yellow laurel wreath + yellow shield + crimson emblem
// K = black, Y = yellow, R = red
const SOUTH_CREST = [
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
  'KKKKKKKKYYKKKKKKKKKKKKKKKKKKKYYKKKKKKKK',
  'KKKKKYYYYKKKKKKKKKKKKKKKKKKKKKYYYYKKKKK',
  'KKKKYYYKKKKKKYYYYYYYYYYYYYKKKKKKYYYKKKK',
  'KKKYYYKKKKKKKYYYYYYYYYYYYYKKKKKKKYYYKKK',
  'KKYYYKKKKKKKKYYKKKKKKKKKYYKKKKKKKKYYYKK',
  'KKYYYKKKKKKKKYYKKRRRRRKKYYKKKKKKKKYYYKK',
  'KYYYKKKKKKKKKYYKRRRRRRRKKYKKKKKKKKKYYYK',
  'KYYYKKKKKKKKKYYKRRRKKRRKYYKKKKKKKKKYYYK',
  'KYYYKKKKKKKKKYYKRRRRRRKKYYKKKKKKKKKYYYK',
  'KYYYKKKKKKKKKYYKRRRRRRRKKYKKKKKKKKKYYYK',
  'KYYYKKKKKKKKKYYKRRRKKRRRYYKKKKKKKKKYYYK',
  'KKYYYKKKKKKKKYYKRRRRRRRKKYKKKKKKKKYYYKK',
  'KKYYYKKKKKKKKKYYKRRRRRKKYKKKKKKKKKYYYKK',
  'KKKYYYKKKKKKKKYYKKKKKKKYYKKKKKKKKYYYKKK',
  'KKKKYYYKKKKKKKKYYKKKKKYYKKKKKKKKYYYKKKK',
  'KKKKKYYYKKKKKKKKYYYYYYYKKKKKKKKYYYKKKKK',
  'KKKKKKYYYYYKKKKKKKKKKKKKKKKKYYYYYKKKKKK',
  'KKKKKKKKKYYYYYYYKKKKKKKYYYYYYYKKKKKKKKK',
  'KKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKKK',
]

function eastMosaic(blockId: string, blockPosition: number, row: number) {
  const glyph = GLYPHS[blockId]
  const r = row - 5
  if (!glyph || r < 0 || r >= 16) return null
  const u = (blockPosition - 0.14) / 0.72
  if (u < 0 || u >= 1) return null
  const col = Math.floor(u * glyph[0].length)
  const glyphRow = glyph.length - 1 - Math.floor(r / 2)
  return glyph[glyphRow][col] === '#' ? BLACK : null
}

function southMosaic(row: number, along: number) {
  // rows 3..22 of 24, spanning along -19..+19 m behind the South goal (matching aerial-esri.jpg & south-crop.jpg)
  const r = row - 3
  if (r < 0 || r >= SOUTH_CREST.length) return null
  const col = Math.floor(((along + 19) / 38) * SOUTH_CREST[0].length)
  if (col < 0 || col >= SOUTH_CREST[0].length) return null
  const ch = SOUTH_CREST[SOUTH_CREST.length - 1 - r][col]
  if (ch === 'K') return BLACK
  if (ch === 'R') return RED
  return null
}

const deck = (cuts: Cut[], vomitories: Deck['vomitories'], tier = 0, priceFactor = 1): Deck[] => [
  { tier, priceFactor, cuts, vomitories },
]

export const hristoBotev: StadiumSpec = {
  id: 'hristo-botev',
  name: '„Христо Ботев“',
  city: 'Пловдив',
  seed: 1912,
  logo: '/assets/logos/botev-plovdiv.svg',
  // tight English-style closed bowl: 9.5 m behind goals, 8 m behind touchlines, 12 m corner radius
  shape: { a: 50, b: 30, r0: 12 },
  roof: { inner: -0.5, outer: 25.5, hInner: 18.8, hOuter: 21.8 },
  tiers: [MAIN, A_LOWER, A_VIP],
  seatWidth: 0.5,
  stands: [
    { id: 'A', name: 'Централна трибуна', price: 15 },
    { id: 'V', name: 'Трибуна Изток', price: 12 },
    { id: 'B', name: 'Трибуна Юг', price: 10 },
    { id: 'G', name: 'Трибуна Север', price: 10 },
  ],
  // N (-Z) = West/Central Stand (A), S (+Z) = East Stand (V), E (+X) = North Stand (G), W (-X) = South Stand (B)
  // SE (+X, +Z) = real NE corner = fenced Away Sector (G-7, G-8)
  ring: {
    N: [
      { tier: 1, priceFactor: 1, vomitories: false, cuts: [
        ['A', 1, 1], ['A', 2, 1], ['A', 3, 1, true], ['A', 4, 1, true], ['A', 5, 1, true], ['A', 6, 1], ['A', 7, 1],
      ] },
      { tier: 2, priceFactor: 1.5, vomitories: false, cuts: [
        ['A', 8, 1], ['A', 1, 1.5, true, 'lodge'], ['A', 2, 2, true, 'lodge'], ['A', 3, 1.5, true, 'lodge'], ['A', 9, 1],
      ] },
    ],
    NE: deck([['G', 1, 0.45], ['G', 2, 0.55]], [1]),
    E: deck([['G', 3, 1], ['G', 4, 1, true], ['G', 5, 1, true], ['G', 6, 1]], [1, 2, 3]),
    SE: deck([['G', 7, 0.55], ['G', 8, 0.45]], [1]),
    S: deck([['V', 1, 1], ['V', 2, 1], ['V', 3, 1, true], ['V', 4, 1, true], ['V', 5, 1], ['V', 6, 1]], [1, 2, 3, 4, 5]),
    SW: deck([['B', 1, 0.45], ['B', 2, 0.55]], [1]),
    W: deck([['B', 3, 1], ['B', 4, 1, true], ['B', 5, 1, true], ['B', 6, 1]], [1, 2, 3]),
    NW: deck([['B', 7, 0.55], ['B', 8, 0.45]], [1]),
  },
  soldOut: ['A-1', 'B-8', 'G-5'],
  dressing: {
    boxStand: 'A',
    tunnelSlot: 'N',
    ribbonSlots: [],
    videoCorners: ['NE', 'SW'],
    gates: [
      { slot: 'S', s: 0.25 }, { slot: 'S', s: 0.75 },
      { slot: 'W', s: 0.5 }, { slot: 'E', s: 0.5 },
    ],
    awayBlocks: ['G-7', 'G-8'],
    dugoutLength: 8,
  },
  ticketPrice: (stand, label, base, kind) => {
    if (stand !== 'A') return base
    if (kind === 'lodge') return label === 2 ? 75 : 50
    if (label === 4 || label === 8 || label === 9) return 25
    if (label === 3 || label === 5) return 20
    return 15
  },
  paint: ({ slot, blockId, blockPosition, row, along, rand }) => {
    if (blockId === 'A-lodge-2') return BLACK
    if (slot === 'S') {
      const m = eastMosaic(blockId, blockPosition, row)
      if (m !== null) return m
    }
    if (slot === 'W') {
      const m = southMosaic(row, along)
      if (m !== null) return m
    }
    // North Stand (E) features alternating vertical yellow and black stripes; away corner stays dark/black-accented
    if (slot === 'E') {
      const band = Math.floor((along + 32) / 5.5)
      if (band % 2 === 1 && row >= 3 && row <= 22) return BLACK
    }
    if (slot === 'SE' && row >= 4 && row <= 21) return BLACK
    return YELLOW[Math.floor(rand() * YELLOW.length)]
  },
}
