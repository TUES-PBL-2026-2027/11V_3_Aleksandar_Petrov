import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one long seated stand on the hillside and two parts of bare steps round the bend beside it, after the satellite and photos of 2022 to 2026, see memory/pirin.md
/** the first row on the straight stands at z = -RING; the bend turns round (BEND.x, BEND.r0 - RING) */
export const RING = 41.6
export const BEND = { x: 48, r0: 34.6 } as const
const shape: BowlShape = { a: 67.2, b: 0, r0: RING, bends: { NE: BEND } }
const SEAT = 0.555
export const north = (x: number) => slotAt(shape, 'N', x)

const main: TierProfile = { d0: 0, apron: 0.9, h0: 2.1, fascia: 2.1, rows: 28, rowDepth: 0.735, rise: 0.4, aisle: 1.18, openBack: true }
/** the middle block is split by a walkway: seven rows, then the main stand's own rows from the thirteenth up */
const WALKWAY = 12
const low: TierProfile = { ...main, d0: 1.6, apron: 2.5, h0: 2.9, fascia: 2.9, rows: 7 }
const high: TierProfile = { ...main, d0: WALKWAY * main.rowDepth, apron: 0, h0: main.h0 + WALKWAY * main.rise, fascia: 1.6, rows: main.rows - WALKWAY }
const steps: TierProfile = { d0: 2.8, apron: 0.8, h0: 1.9, fascia: 1.9, rows: 10, rowDepth: 0.72, rise: 0.45, aisle: 0.9, openBack: true }
const far: TierProfile = { ...steps, d0: 4.7, apron: 1.2, rows: 16 }
export const TIERS = { main, low, high, steps, far }

/** the yellow stairs up the main stand: their middles along x; the two at its ends are `first` and `last` metres wide */
export const STAIRS = { x: [-67.2, -33.65, -11.2, 12.35, 35.9, 61.4], first: 2.7, last: 3.1 } as const
/** the bend, degrees clockwise from +x round its own middle: the two parts of steps and the yellow stairs beside them */
export const CURVE = { start: -68.8, stair: [-44, -41], end: -19.5, lastStair: -16 } as const
/** the towers and the height of the middle of their lamps, the two on the hill first */
export const MASTS = { lamps: [51, 53, 46, 46], feet: [[-70, -49], [75, -58], [77, 49], [-75, 43]] } as const
/** the low white wall round the field, clockwise from the left end of the main stand's rubber strip */
export const WALL: readonly (readonly [x: number, z: number])[] = [
  [-61.8, -37.1], [-71.6, -29.4], [-78.4, -22.6], [-82.8, -13.3], [-84.6, -2.9], [-83.3, 9.5], [-79.9, 18.9], [-74.7, 26.1], [-64.4, 34.4], [-52.5, 38.6],
  [-15, 39.6], [-9, 41.6], [15, 41.6], [21, 39.4], [54.8, 38.6], [66.2, 33.4], [75.6, 26.1], [81.8, 15.7], [84.9, 3.3], [83.9, -10.2], [81.8, -16.9], [75.6, -25.7], [68.3, -31.9], [60, -36.6], [54.8, -37.9],
]
/** the natural grass ends here; past it the ground is artificial turf */
export const TURF_END = 55
/** and here, before the main stand's rubber strip */
export const STRIP = -34.6
const lawn: [number, number][] = [
  [-59, STRIP], ...WALL.slice(1, 15).map(([x, z]): [number, number] => [x, z]), [TURF_END, 38.5], [TURF_END, STRIP],
]

/** the first block's highest rows start further along, three seats a row */
const CORNER = Array.from({ length: 11 }, (_, i) => STAIRS.first + 3 * SEAT * (i + 1))
const cornerRow = (row: number) => row - (main.rows - CORNER.length)

const GREEN = 0x07502f
const WHITE = 0xe9edec
const worn = (colour: number, rand: () => number) => {
  const f = 0.92 + rand() * 0.12
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const FULL = '#'.repeat(17)
const SIDES = '#####.......#####'
const rows = (n: number, line: string) => Array<string>(n).fill(line)
const TOP_ROW = 24
/** ПИРИН counted seat by seat on the satellite and the photos: seats left of the letter, its rows from row 24 down */
const LETTERS: Record<string, [left: number, rows: string[]]> = {
  'A-1': [25, [...rows(3, FULL), ...rows(16, SIDES)]],
  'A-2': [8, [
    ...rows(5, '#####........#####'), '#####.......######', '#####......#######', '#####.....########', '#####....###.#####', '#####...###..#####', '#####..###...#####', '#####.###....#####',
    '########.....#####', '#######......#####', '######.......#####', ...rows(4, '#####........#####'),
  ]],
  'A-3': [10, [...rows(3, FULL), ...rows(3, SIDES), ...rows(3, FULL), ...rows(3, '#####............')]],
  'A-4': [10, [
    ...rows(5, SIDES), '#####......######', '#####.....#######', '#####....########', '#####...###.#####', '#####..###..#####', '#####.###...#####',
    '########....#####', '#######.....#####', '######......#####', ...rows(4, SIDES),
  ]],
  'A-5': [10, [...rows(8, SIDES), ...rows(3, FULL), ...rows(7, SIDES)]],
}
/** the foot of the Р under the walkway: rows 7 to 4 */
const FOOT = { left: LETTERS['A-3'][0], rows: [4, 7] }
/** where a block's first seat stands along x, as the builder centres its rows */
const firstSeat = (i: number) => {
  const { x, first, last } = STAIRS
  const [from, to] = [x[i] + (i ? main.aisle! : first), x[i + 1] - (i < 4 ? main.aisle! : last)]
  return from + (to - from) % SEAT / 2
}
const BLOCK_START: Record<string, number> = Object.fromEntries([0, 1, 2, 3, 4].map((i) => [`A-${i + 1}`, firstSeat(i)]))
BLOCK_START['A-6'] = BLOCK_START['A-3']

const block = (tier: number, i: number, label: number, rest: Partial<Deck> = {}): Deck => ({
  tier, start: north(STAIRS.x[i]), end: north(STAIRS.x[i + 1]), cuts: [['A', label, 1]], priceFactor: 1, vomitories: false,
  ends: [i ? undefined : STAIRS.first, i < 4 ? undefined : STAIRS.last], ...rest,
})
/** bare steps: half a metre a place */
const bench = (t: TierProfile, tier: number, from: number, to: number, label: number, ends: Deck['ends']): Deck => ({
  tier, start: (from + 90) / 90, end: (to + 90) / 90, cuts: [['B', label, 1]], priceFactor: 1, vomitories: false, ends,
  standingCapacity: Math.round((to - from) * Math.PI / 180 * (BEND.r0 + t.d0 + t.rows * t.rowDepth / 2) * t.rows / 0.5),
})

export const pirin: StadiumSpec = {
  id: 'pirin',
  name: '„Христо Ботев“',
  city: 'Благоевград',
  club: clubs.pirin,
  seed: 1922,
  shape,
  // there is no roof: only the cameras read this one
  roof: { inner: 22, outer: 24, hInner: 16, hOuter: 16 },
  tiers: [main, low, high, steps, far],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 5 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 8, guests: ['B-1', 'B-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      block(0, 0, 1, { topInset: CORNER }),
      block(0, 1, 2),
      block(2, 2, 3),
      block(0, 3, 4),
      block(0, 4, 5),
      block(1, 2, 6),
    ],
    NE: [
      bench(steps, 3, CURVE.start, CURVE.stair[0], 1, [0.3, 0.3]),
      bench(far, 4, CURVE.stair[1], CURVE.end, 2, [0.3, 0.3]),
    ],
  },
  dressing: {
    // fences, shelters and the masts are the stadium's own scenery
    openAir: true, ownFence: true, signFaces: ['plain', 'tall'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: 86, z: 42, outline: lawn },
    look: {
      aisle: '#e3b51c', bareWalls: true, weathered: false, concrete: '#f6f3ea', trim: '#0f5a3c', club: '#0f5a3c', screen: '#0b3d2a',
      seats: { pad: '#0f5a3c', back: '#0c4630' }, shelter: { color: '#1f6a45', opacity: 1 },
    },
  },
  soldOut: ['A-6'],
  omitSeat: ({ blockId, row, along }) => blockId === 'A-1' && cornerRow(row) > 0 && along < STAIRS.x[0] + CORNER[cornerRow(row) - 1],
  paint: ({ blockId, row, along, rand }) => {
    const col = Math.floor((along - BLOCK_START[blockId]) / SEAT)
    const [left, glyph] = LETTERS[blockId] ?? []
    const letter = blockId === 'A-6'
      ? row >= FOOT.rows[0] && row <= FOOT.rows[1] && col >= FOOT.left && col < FOOT.left + 5
      : glyph?.[TOP_ROW - row - (blockId === 'A-3' ? WALKWAY : 0)]?.[col - left!] === '#'
    return worn(letter ? WHITE : GREEN, rand)
  },
}
