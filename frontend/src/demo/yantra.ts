import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one long stand of two tiers on the hillside, running out round both bends of a red track, after the satellite and photos up to 2026, see memory/yantra.md
/** the first row on the straight stands at z = -RING; each bend turns round (x, r0 - RING) */
export const RING = 55
export const BENDS = { NW: { x: -35.3, r0: 53.6 }, NE: { x: 40.8, r0: 50.3 } } as const
const shape: BowlShape = { a: 35.3, b: 0, r0: RING, bends: BENDS }
const SEAT = 0.565
const north = (x: number) => slotAt(shape, 'N', x)

const low: TierProfile = { d0: 0, apron: 1.7, h0: 1.5, fascia: 1.5, rows: 14, rowDepth: 0.71, rise: 0.33, aisle: 0.9, openBack: true }
const high: TierProfile = { d0: 11.3, h0: 6.9, fascia: 1, rows: 13, rowDepth: 0.71, rise: 0.38, aisle: 0.9, openBack: true }
/** over the middle block the upper tier starts three rows further back */
const middle: TierProfile = { ...high, d0: high.d0 + 3 * high.rowDepth, h0: high.h0 + 3 * high.rise, fascia: 1 + 3 * high.rise, rows: 10 }
const upTo = (t: TierProfile, rows: number): TierProfile => ({ ...t, rows, aisle: 0.5 })
/** the old bare benches thin out round the bends */
const lowTen = upTo(low, 10)
const lowSix = upTo(low, 6)
const highBare = upTo(high, 8)
export const TIERS = { low, high, middle, lowTen, lowSix, highBare }

/** the yellow stairs of the straight, along x; the first is where the south bend starts */
export const STAIRS = [-35.3, -10, 11.3, 37] as const
/** degrees clockwise from +x round each bend's own middle: where the bare benches change, and the ends of the new seats (`seats`: low and high tier) */
export const CURVES = {
  NW: { bare: [157.5, 185, 205], stair: 238.8, seats: [243.5, 244.3], high: 215 },
  NE: { seats: [-60.3, -62], high: -45, bare: [-31, 2.7], cover: [2.7, 6.5], end: 26 },
} as const
export const MASTS = { lamps: 31, feet: [[-71.5, -68.5], [72.5, -71.5], [72.5, 68.3], [-72.7, 68.6]] as const } as const

/** the lawn's edge: straight at the south end, round (x, z) at the other */
export const KERB = { south: -55, x: 40, z: -0.5, r: 38 } as const
const lawn: [number, number][] = [
  ...Array.from({ length: 33 }, (_, i): [number, number] => {
    const t = (i / 32 - 0.5) * Math.PI
    return [KERB.x + KERB.r * Math.cos(t), KERB.z + KERB.r * Math.sin(t)]
  }),
  [-45, 37.4], [-51, 36.7], [KERB.south, 35.6], [KERB.south, -35.4], [-51, -36.9], [-45, -38],
]

const DARK = 0x24443f
const GREEN = 0x3fae4e
const WHITE = 0xe9edec
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const SIDES = '###....###'
const STEM = '###.......'
/** ЯНТРА counted seat by seat on two photos: the letter's middle along x, its rows from row 12 down to row 2 */
const LETTERS: [x: number, rows: string[]][] = [
  [-30.1, ['..#######.', '.#########', SIDES, SIDES, SIDES, '.#########', '..########', '...##..###', '..##...###', '.###...###', '###....###']],
  [-15.1, [...Array<string>(5).fill('###...###'), '#########', '#########', ...Array<string>(4).fill('###...###')]],
  [0.5, ['#############', '#############', ...Array<string>(9).fill('.....###.....')]],
  [16.7, ['.#######..', '#########.', SIDES, SIDES, SIDES, '#########.', '########..', STEM, STEM, STEM, STEM]],
  [31.6, ['.########.', '##########', SIDES, SIDES, SIDES, '##########', '##########', SIDES, SIDES, SIDES, SIDES]],
]
const TOP_ROW = 12

const START: Partial<Record<SlotId, number>> = { NE: -90, NW: 180 }
type Ends = [number | undefined, number | undefined]
const deck = (tier: number, start: number, end: number, stand: string, label: number, ends?: Ends, rest: Partial<Deck> = {}): Deck =>
  ({ tier, start, end, cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false, ...rest })
/** one block between two angles; it may run on over the end of its slot */
const turn = (slot: 'NW' | 'NE', tier: number, from: number, to: number, stand: string, label: number, ends: Ends, rest: Partial<Deck> = {}) =>
  deck(tier, (from - START[slot]!) / 90, (to - START[slot]!) / 90, stand, label, ends, rest)
/** the old bare benches: half a metre a place */
const bench = (slot: 'NW' | 'NE', t: TierProfile, tier: number, from: number, to: number, stand: string, label: number) =>
  turn(slot, tier, from, to, stand, label, [0.3, 0.3], { standingCapacity: Math.round((to - from) * Math.PI / 180 * (BENDS[slot].r0 + t.d0 + t.rows * t.rowDepth / 2) * t.rows / 0.5) })
const { NW, NE } = CURVES

export const yantra: StadiumSpec = {
  id: 'yantra',
  name: '„Христо Ботев“',
  city: 'Габрово',
  club: clubs.yantra,
  seed: 1919,
  shape,
  // there is no roof: only the cameras read this one
  roof: { inner: 22, outer: 24, hInner: 16, hOuter: 16 },
  tiers: [low, high, middle, lowTen, lowSix, highBare],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 4 },
    { id: 'V', name: 'Сектор В', price: 4 },
    { id: 'G', name: 'Сектор Г', price: 4 },
    { id: 'D', name: 'Сектор Д', price: 4 },
    { id: 'GUESTS', within: 'G', price: 4, guests: ['G-1', 'G-2', 'G-3', 'G-4'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      bench('NW', lowSix, 4, NW.bare[0], NW.bare[1], 'G', 1),
      bench('NW', lowTen, 3, NW.bare[1], NW.bare[2], 'G', 2),
      bench('NW', low, 0, NW.bare[2], NW.seats[0], 'G', 3),
      bench('NW', highBare, 5, NW.high, NW.seats[1], 'G', 4),
      turn('NW', 0, NW.seats[0], 270, 'B', 1, [0.1, undefined]),
      turn('NW', 1, NW.seats[1], 270, 'B', 3, [0.1, undefined]),
    ],
    N: [
      deck(0, 0, north(STAIRS[1]), 'B', 2),
      deck(1, 0, north(STAIRS[1]), 'B', 4),
      deck(0, north(STAIRS[1]), north(STAIRS[2]), 'A', 1),
      deck(2, north(STAIRS[1]), north(STAIRS[2]), 'A', 2),
      deck(0, north(STAIRS[2]), north(STAIRS[3]), 'V', 1),
      deck(1, north(STAIRS[2]), north(STAIRS[3]), 'V', 4),
      deck(0, north(STAIRS[3]), 1, 'V', 2, [undefined, 0]),
      deck(1, north(STAIRS[3]), 1, 'V', 5, [undefined, 0]),
    ],
    NE: [
      turn('NE', 0, -90, NE.seats[0], 'V', 3, [0, 0.9]),
      turn('NE', 1, -90, NE.seats[1], 'V', 6, [0, 0.1]),
      bench('NE', highBare, 5, NE.seats[1], NE.high, 'D', 4),
      bench('NE', low, 0, NE.seats[0], NE.bare[0], 'D', 1),
      bench('NE', lowTen, 3, NE.bare[0], NE.bare[1], 'D', 2),
      bench('NE', lowSix, 4, NE.cover[1], NE.end, 'D', 3),
    ],
  },
  dressing: {
    // fences, shelters and the masts are the stadium's own scenery
    openAir: true, ownFence: true, signFaces: ['plain'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: KERB.x + KERB.r, z: KERB.r + 0.5, outline: lawn },
    look: {
      aisle: '#e3b51c', bareWalls: true, weathered: true, trim: '#0f5a34', club: '#0f5a34', screen: '#0b3d25',
      seats: { pad: '#24443f', back: '#1b3531' }, shelter: { color: '#1f6a45', opacity: 1 },
    },
  },
  soldOut: ['B-3', 'V-3'],
  paint: ({ blockId, stand, slot, row, along, rand }) => {
    if (slot === 'N' && ['B-2', 'A-1', 'V-1'].includes(blockId)) {
      const letter = LETTERS.some(([x, rows]) => rows[TOP_ROW - row]?.[Math.floor((along - x) / SEAT + rows[0].length / 2)] === '#')
      return worn(letter ? WHITE : DARK, rand)
    }
    // the middle upper block is the brightest
    const [white, green] = blockId === 'A-2' ? [0.17, 0.36] : [0.06, 0.18]
    const roll = rand()
    return worn(stand === 'G' || stand === 'D' || roll > green ? DARK : roll < white ? WHITE : GREEN, rand)
  },
}
