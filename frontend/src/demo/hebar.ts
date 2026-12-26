import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// a small new main stand, the long lettered stand opposite and bare steps round the south bend, after the satellite and photos of 2023 to 2026, see memory/hebar.md
/** the kerbs of both straight stands lie at z = ±RING; the bend turns round (BEND, 0) */
export const RING = 40.2
export const BEND = 36.8
const bend = { x: BEND, r0: RING }
const shape: BowlShape = { a: 65, b: 0, r0: RING, bends: { NE: bend, SE: bend } }
const SEAT = 0.58
export const north = (x: number) => slotAt(shape, 'N', x)
export const south = (x: number) => slotAt(shape, 'S', -x)

const main: TierProfile = { d0: 2.3, apron: 0.1, h0: 0.5, fascia: 0.5, rows: 8, rowDepth: 0.72, rise: 0.41, aisle: 0.85, openBack: true }
/** the block under the video screen is one row lower */
const screen: TierProfile = { ...main, rows: 7 }
const far: TierProfile = { d0: 8.1, apron: 0.1, h0: 2.4, fascia: 0.36, rows: 14, rowDepth: 0.774, rise: 0.36, aisle: 0.95, openBack: true }
const steps: TierProfile = { d0: 12, apron: 0.7, h0: 0.95, fascia: 0.95, rows: 8, rowDepth: 0.73, rise: 0.38, aisle: 0.7, openBack: true }
export const TIERS = { main, screen, far, steps }

/** the main stand along x: the two open wings, the middles of its yellow stairs, half the players' passage and the ends of the roofed part */
export const MAIN = { wings: [[-41.4, -22.75], [22.2, 41]], stairs: [-31.9, -10.3, 10.3, 31.6], passage: 1.3, roofed: [-19.6, 19.6] } as const
/** the far stand from its +x end: its two ends and the middles of the three yellow stairs between its blocks, which start on the walk at z = FOOT */
export const FAR = { ends: [60.8, -62.9], stairs: [25, -4.5, -33.3] } as const
export const FOOT = 45.1
/** its highest rows stop short of both ends, in metres, the lowest of them first */
const SLANT = [1, 2, 3, 4, 5].map((n) => n * SEAT)
/** the bend, degrees clockwise from +x round its middle: its two ends and the middles of two narrow stairs */
export const CURVE = { ends: [-57, 59.7], stairs: [-16.7, 20.4] } as const
/** the four single masts and the height of the middle of their lamps */
export const MASTS = { lamps: 34.5, feet: [[-67.5, -39], [66, -42], [66, 37.8], [-65.5, 40]] } as const
/** the grass between the two pieces of artificial turf behind the goals */
export const LAWN = { x: 57.3, z: 38.4 } as const

const GREEN = 0x0c8a52
const DARK = 0x1d4a3a
const WHITE = 0xeef1ef
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

/** the letters of the far stand, counted seat by seat on the satellite, highest row first */
const GLYPHS: Record<string, string[]> = {
  П: ['#####', '#####', '##.##', '##.##', '##.##', '##.##', '##.##', '##.##'],
  А: ['.###.', '#####', '##.##', '##.##', '#####', '#####', '##.##', '##.##'],
  З: ['.###.', '#####', '##.##', '...##', '..##.', '##.##', '#####', '.###.'],
  Р: ['####.', '#####', '##.##', '##.##', '#####', '####.', '##...', '##...'],
  Д: ['..###..', '.#####.', '.##.##.', '.##.##.', '.##.##.', '.##.##.', '.##.##.', '#######', '##...##'],
  Ж: ['##.##.##', '##.##.##', '##.##.##', '########', '########', '##.##.##', '##.##.##', '##.##.##'],
  И: ['##..##', '##..##', '##..##', '##.###', '######', '###.##', '##..##', '##..##'],
  К: ['##.##', '##.##', '####.', '###..', '###..', '####.', '##.##', '##.##'],
  Х: ['###..###', '.##..##.', '..####..', '...##...', '...##...', '..####..', '.##..##.', '###..###'],
  Е: ['#####', '#####', '##...', '#####', '####.', '##...', '#####', '#####'],
  Б: ['#####', '#####', '##...', '####.', '#####', '##.##', '#####', '####.'],
  Ъ: ['###....', '###....', '..##...', '..#####', '..#####', '..##.##', '..#####', '..####.'],
  О: ['.###.', '#####', '##.##', '##.##', '##.##', '##.##', '#####', '.###.'],
  Щ: ['##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '##.##.##.', '#########', '#########', '.......##'],
  Н: ['##.##', '##.##', '##.##', '#####', '#####', '##.##', '##.##', '##.##'],
  '1': ['...#', '..##', '.###', '####', '..##', '..##', '..##', '..##', '..##', '..##'],
  '9': ['#####', '#####', '##.##', '##.##', '#####', '#####', '...##', '...##', '#####', '#####'],
  '8': ['#####', '#####', '##.##', '##.##', '.###.', '#####', '##.##', '##.##', '#####', '#####'],
  '•': ['', '', '', '###', '###', '###', '###'],
}
/** per block: seats left of each letter, the row its top is in, and the white steps beside the stairs, seats a row from the second row up */
const STEPS = [2, 3, 4, 5, 5, 5, 5, 5, 5, 4, 3, 2]
interface Line { text: [glyph: string, left: number][]; top: number; seats: number; left: number[]; right: number[] }
const every = (n: number) => STEPS.map(() => n)
const LINES: Record<string, Line> = {
  'B-1': { text: [['П', 2], ['А', 8], ['З', 14], ['А', 20], ['Р', 26], ['Д', 31], ['Ж', 39], ['И', 48], ['К', 55]], top: 11, seats: 60, left: every(1), right: every(0) },
  'B-2': { text: [['Х', 9], ['Е', 18], ['Б', 24], ['Ъ', 30], ['Р', 38]], top: 11, seats: 47, left: STEPS, right: every(1) },
  'B-3': { text: [['•', 5], ['1', 10], ['9', 15], ['1', 21], ['8', 26], ['•', 33]], top: 12, seats: 46, left: every(1), right: STEPS },
  'B-4': { text: [['О', 3], ['Б', 9], ['Щ', 15], ['И', 25], ['Н', 32], ['А', 38]], top: 11, seats: 49, left: every(1), right: every(3) },
}
/** the main stand's seats from its left end to the players' passage; the other half mirrors it */
const INNER = ['WWWGGGWWWWGGGG', 'WWWGGGWWWGGGWW']
const WING = ['WWGGGWWWWGGGWW', 'WWGGGWWWWGGGWW', 'WWGWGWWWWGWGWW', 'WWGGWWWWWWGGWW', 'WWGGWWWWWWGGWW', 'WWGWGWWWWGWGWW', 'WWGGGWWWWGGGWW', 'WWGWWWWWWWWGWW']

const blockA = (tier: number, label: number, from: number, to: number, ends: Deck['ends']): Deck => (
  { tier, start: north(from), end: north(to), cuts: [['A', label, 1]], priceFactor: 1, vomitories: false, ends }
)
const bounds = [FAR.ends[0], ...FAR.stairs, FAR.ends[1]]
const blockB = (i: number, rest: Partial<Deck> = {}): Deck => ({
  tier: 2, start: south(bounds[i]), end: south(bounds[i + 1]), cuts: [['B', i + 1, 1]], priceFactor: 1, vomitories: false,
  ends: [i ? undefined : 0.02, i < 3 ? undefined : 0.02], ...rest,
})
/** bare steps: half a metre a place */
const blockV = (label: number, from: number, to: number): Deck => ({
  tier: 3, start: from < 0 ? (from + 90) / 90 : from / 90, end: from < 0 ? (to + 90) / 90 : to / 90, cuts: [['V', label, 1]], priceFactor: 1, vomitories: false,
  standingCapacity: Math.round((to - from) * Math.PI / 180 * (RING + steps.d0 + steps.rows * steps.rowDepth / 2) * steps.rows / 0.5),
})
const [leftWing, rightWing] = MAIN.wings
const [s1, s2, s3, s4] = MAIN.stairs
const [bendStart, bendEnd] = CURVE.ends

/** a seat's place in its row: `from` and `to` are where the row's seats may stand, and the builder centres them there */
const column = (along: number, from: number, to: number) => Math.floor((along - from - (to - from) % SEAT / 2) / SEAT)
const { aisle: gap } = main
const ROWS_A: Record<string, [from: number, to: number]> = {
  'A-1': [leftWing[0] + 0.15, s1 - gap!], 'A-2': [s1 + gap!, leftWing[1] - 0.15],
  'A-3': [MAIN.roofed[0] + 0.15, s2 - gap!], 'A-4': [s2 + gap!, -MAIN.passage - 0.02],
}
const mainSeat = (id: string, row: number, along: number) => {
  const label = Number(id.slice(2))
  const mirrored = label > 4
  const own = `A-${mirrored ? 9 - label : label}`
  const line = own === 'A-3' ? INNER[0] : own === 'A-4' ? INNER[1] : WING[row - 1]
  return line[Math.min(line.length - 1, Math.max(0, column(mirrored ? -along : along, ...ROWS_A[own])))]
}
const farWhite = (id: string, row: number, along: number) => {
  const i = Number(id.slice(2)) - 1
  const { text, top, seats, left, right } = LINES[id]
  if (row === 1 || row === far.rows) return true
  const cut = SLANT[row - 1 - (far.rows - SLANT.length)] ?? 0
  // the white border of the last block follows its slanted end
  const col = column(along, -bounds[i] + (i ? far.aisle! : 0.02), -bounds[i + 1] - (i < 3 ? far.aisle! : 0.02))
  const edge = i === 3 ? seats - Math.round(cut / SEAT) : seats
  if (col < left[row - 2] || col >= edge - right[row - 2]) return true
  return text.some(([glyph, at]) => GLYPHS[glyph][top - row]?.[col - at] === '#')
}

export const hebar: StadiumSpec = {
  id: 'hebar',
  name: '„Георги Бенковски“',
  city: 'Пазарджик',
  club: clubs.hebar,
  seed: 1918,
  shape,
  roof: { inner: 43.3, outer: 52.3, hInner: 7.6, hOuter: 6.6 },
  tiers: [main, screen, far, steps],
  seatWidth: SEAT,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['B-1'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      blockA(0, 1, leftWing[0], s1, [0.15, undefined]),
      blockA(0, 2, s1, leftWing[1], [undefined, 0.15]),
      blockA(1, 3, MAIN.roofed[0], s2, [0.15, undefined]),
      blockA(0, 4, s2, -MAIN.passage, [undefined, 0.02]),
      blockA(0, 5, MAIN.passage, s3, [0.02, undefined]),
      blockA(0, 6, s3, MAIN.roofed[1], [undefined, 0.15]),
      blockA(0, 7, rightWing[0], s4, [0.15, undefined]),
      blockA(0, 8, s4, rightWing[1], [undefined, 0.15]),
    ],
    NE: [blockV(1, bendStart, CURVE.stairs[0]), blockV(2, CURVE.stairs[0], 0)],
    SE: [blockV(3, 0, CURVE.stairs[1]), blockV(4, CURVE.stairs[1], bendEnd)],
    S: [blockB(0, { topInset: SLANT }), blockB(1), blockB(2), blockB(3, { topInset: SLANT, insetAt: 'end' })],
  },
  dressing: {
    // fences, shelters, boards and the video screen are the stadium's own scenery
    openAir: true, ownFence: true, signFaces: ['round'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: LAWN,
    look: {
      aisle: { N: '#eab52a', S: '#d9b13a', NE: '#8f8b83', SE: '#8f8b83' }, bareWalls: true, weathered: false, concrete: '#f1efe8', trim: '#0c7a49', club: '#0c7a49', screen: '#0b3d2a',
      seats: { pad: '#0c8a52', back: '#0a6d41' }, shelter: { color: '#dfe6e4', opacity: 0.35, clear: true, frame: '#5f6568' },
    },
  },
  soldOut: ['B-4'],
  omitSeat: ({ blockId, row, along }) => {
    const cut = SLANT[row - 1 - (far.rows - SLANT.length)] ?? 0
    return blockId === 'B-1' ? along < -FAR.ends[0] + cut : blockId === 'B-4' && along > -FAR.ends[1] - cut
  },
  paint: ({ stand, blockId, row, along, rand }) => {
    if (stand === 'V') return worn(DARK, rand)
    if (stand === 'A') return worn(mainSeat(blockId, row, along) === 'W' ? WHITE : GREEN, rand)
    return worn(farWhite(blockId, row, along) ? WHITE : DARK, rand)
  },
}
