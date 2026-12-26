import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// four stands close to the pitch, three of them under one roof, after the satellite, the club's seating plan and photos up to 2025, see memory/lovech.md
export const CENTER_Z = -2.85
/** where the two roofed corners start, and how the open ones beside the main stand curve in */
export const CORNER = { x: 55.5, r0: 7.5, open: 23 } as const
const shape: BowlShape = {
  a: 60.5, b: 43.95, r0: 2.5, centerZ: CENTER_Z,
  bends: {
    SE: { x: CORNER.x, r0: CORNER.r0 }, SW: { x: -CORNER.x, r0: CORNER.r0 },
    NE: { x: 54.5, r0: CORNER.open }, NW: { x: -55.4, r0: CORNER.open },
  },
}
const SEAT = 0.5
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)
const east = (z: number) => slotAt(shape, 'E', z - CENTER_Z)
const west = (z: number) => slotAt(shape, 'W', CENTER_Z - z)

const main: TierProfile = { d0: 0.6, apron: 0.6, h0: 1, fascia: 1, rows: 10, rowDepth: 0.75, rise: 0.31, aisle: 0.6, openBack: true }
const box: TierProfile = { ...main, rows: 6 }
/** the open little stands beside the main one */
const side: TierProfile = { ...main, rows: 8, rowDepth: 0.72 }
/** two rows behind the glass of the first floor */
const gallery: TierProfile = { d0: 5, h0: 5.4, fascia: 0.5, rows: 2, rowDepth: 0.95, rise: 0.4, aisle: 0.5 }
const long: TierProfile = { d0: 0.6, apron: 0.6, h0: 1.1, fascia: 1.1, rows: 14, rowDepth: 0.78, rise: 0.36, aisle: 1.1, openBack: true }
/** both ends and the roofed corners stand on a high wall */
const end: TierProfile = { d0: 0.5, apron: 0.5, h0: 2.2, fascia: 2.2, rows: 10, rowDepth: 0.8, rise: 0.36, aisle: 0.6, openBack: true }
export const TIERS = { main, box, side, gallery, long, end }

/** along x: the side blocks, the two boxes and the players' way out between them */
export const MAIN = { south: [-55.7, -20.7], north: [21.3, 55.8], boxes: [[-15.7, -3.2], [3.8, 15.3]], tunnel: [-1.4, 1], gallery: [[-55.7, -23.2], [23.6, 55.8]] } as const
/** the glazed building in the middle and the wings with the galleries; `canopy` hangs over the side blocks */
export const HOUSE = { x: [-17.6, 16.4], z: [-54.6, -68.4], h: 13, wing: { z: [-54, -60.2], h: 9.4 }, canopy: { z: [-49.3, -54], h: 4.8 } } as const
/** stairs of Сектор В from +x to -x */
export const LONG_STAIRS = [55.3, 33, 11.7, -9.6, -30.9, -53.2] as const
/** along z: both ends, their entrance in the middle, and where the orange seats turn green */
export const ENDS = { z: [-34.5, 36.1], entrance: [0.8, 6.2], turns: [-17.5, 19.5] } as const
/** one white roof over В and both ends: its front edges and backs, seen from the pitch */
export const ROOF = { long: [47.5, 64], end: [65, 79.4], z: -35.2, front: 9, back: 7.6 } as const
export const MASTS = { lamps: 34, feet: [[-74, -51], [66, -48.5], [70, 62], [-70, 62]] as const } as const

const ORANGE = 0xe8702a
const GREEN = 0x0f8268
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

/** Litex in orange seats, read seat by seat off two photos: each letter with its first of the row's 38 seats, from row 12 down to row 4 */
const LITEX: [column: number, rows: string[]][] = [
  [2, ['##', '##', '##', '##', '##', '##', '###', '.#####', '..####']],
  [9, ['##', '##', '..', '##', '##', '##', '##', '##', '##']],
  [13, ['##', '######', '######', '##', '##', '##', '###', '.#####', '..####']],
  [20, ['', '..######', '.#######', '###...##', '##...###', '##..###', '###', '.#######', '..######']],
  [29, ['', '##....##', '##....##', '.##..##', '..####', '..####', '.##..##', '##....##', '##....##']],
]
const LETTERS = { top: 12, columns: 38 }

const START: Partial<Record<SlotId, number>> = { NE: -90, SE: 0, SW: 90, NW: 180 }
type Ends = [number | undefined, number | undefined]
const deck = (tier: number, start: number, stop: number, stand: string, label: number, ends?: Ends): Deck =>
  ({ tier, start, end: stop, cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false })
/** one block between two angles, clockwise from +x */
const turn = (slot: SlotId, tier: number, from: number, to: number, stand: string, label: number, ends?: Ends) =>
  deck(tier, (from - START[slot]!) / 90, (to - START[slot]!) / 90, stand, label, ends)

export const lovech: StadiumSpec = {
  id: 'lovech',
  name: '„Градски стадион“',
  city: 'Ловеч',
  club: clubs.lovech,
  seed: 1921,
  shape,
  // the roofs are the stadium's own scenery: only the cameras read this one
  roof: { inner: 2, outer: 16.4, hInner: ROOF.front, hOuter: ROOF.back },
  tiers: [main, box, side, gallery, long, end],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 5 },
    { id: 'L', within: 'A', price: 10 },
    { id: 'VIP', within: 'A', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'G', name: 'Сектор Г', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 5, guests: ['G-1', 'G-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [turn('NW', 2, 235.6, 268, 'A', 3, [0.3, 0.2])],
    N: [
      deck(0, north(MAIN.south[0]), north(MAIN.south[1]), 'A', 1, [0.3, 0.3]),
      ...MAIN.boxes.map(([from, to], i) => deck(1, north(from), north(to), 'L', i + 1, [0.05, 0.05])),
      deck(0, north(MAIN.north[0]), north(MAIN.north[1]), 'A', 2, [0.3, 0.3]),
      ...MAIN.gallery.map(([from, to], i) => deck(3, north(from), north(to), 'VIP', MAIN.boxes.length + i + 1, [0.1, 0.1])),
    ],
    NE: [turn('NE', 2, -86, -50, 'A', 4, [0.2, 0.3])],
    E: [
      deck(5, east(ENDS.z[0]), east(ENDS.entrance[0]), 'B', 1, [0.8, 0.2]),
      deck(5, east(ENDS.entrance[1]), east(ENDS.z[1]), 'B', 2, [0.2, 0.8]),
    ],
    SE: [turn('SE', 5, 0, 90, 'V', 1, [0.8, 0.3])],
    S: LONG_STAIRS.slice(1).map((x, i) => deck(4, south(LONG_STAIRS[i]), south(x), 'V', i + 2)),
    SW: [turn('SW', 5, 90, 180, 'V', 7, [0.3, 0.8])],
    W: [
      deck(5, west(ENDS.z[1]), west(ENDS.entrance[1]), 'G', 1, [0.8, 0.2]),
      deck(5, west(ENDS.entrance[0]), west(ENDS.z[0]), 'G', 2, [0.2, 0.8]),
    ],
  },
  dressing: {
    // fences, shelters, the tunnel and the masts are the stadium's own scenery
    openAir: true, ownFence: true, signFaces: ['plain', 'round'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: 59.5, z: 43.6 },
    look: {
      aisle: '#8f8c86', bareWalls: true, weathered: false, trim: '#e8702a', club: '#0f6b57', screen: '#0b3d33',
      seats: { pad: '#0f8268', back: '#0b6450' }, shelter: { color: '#2f7d52', opacity: 1 },
    },
  },
  soldOut: ['V-3', 'G-2'],
  // a mast stands in the middle of this one
  omitSeat: ({ blockId, along, depth }) => {
    if (blockId !== 'A-4') return false
    const angle = along / (CORNER.open + depth) - Math.PI / 4
    const r = CORNER.open + depth
    return Math.hypot(54.5 + r * Math.cos(angle) - MASTS.feet[1][0], CENTER_Z - 23.45 + r * Math.sin(angle) - MASTS.feet[1][1]) < 2.6
  },
  paint: ({ blockId, stand, slot, row, along, rand }) => {
    if (blockId === 'V-3' || blockId === 'V-5') {
      const i = Number(blockId.slice(2)) - 2
      const column = Math.floor((along + (LONG_STAIRS[i] + LONG_STAIRS[i + 1]) / 2) / SEAT + LETTERS.columns / 2 + 0.01)
      return worn(LITEX.some(([first, rows]) => rows[LETTERS.top - row]?.[column - first] === '#') ? ORANGE : GREEN, rand)
    }
    if (slot === 'S') return worn(ORANGE, rand)
    if (stand === 'B' || stand === 'G') {
      const z = CENTER_Z + (slot === 'E' ? along : -along)
      return worn(z < ENDS.turns[0] || (z > ENDS.entrance[0] && z < ENDS.turns[1]) ? ORANGE : GREEN, rand)
    }
    return worn(blockId === 'A-1' || blockId === 'A-2' ? ORANGE : GREEN, rand)
  },
}
