import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// separate stands round a red track by the river, after the satellite and club photos up to 2026, see memory/ogosta.md
export const RING = 50.6
/** the bends turn round (±a, centerZ) */
const shape: BowlShape = { a: 38.2, b: 0, r0: RING, centerZ: 1.5 }
const SEAT = 0.5
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

const main: TierProfile = { d0: -1.5, apron: 1.6, h0: 1.2, fascia: 1.2, rows: 12, rowDepth: 0.77, rise: 0.32, aisle: 0.6, openBack: true }
/** the two blocks beside the middle and the ones under the box run one row further back */
const middle: TierProfile = { ...main, rows: 13 }
/** the old concrete terrace on columns in the north-west bend */
const bend: TierProfile = { d0: 0, apron: 1.2, h0: 1.5, fascia: 1.5, rows: 11, rowDepth: 0.79, rise: 0.38, aisle: 0.5, openBack: true }
/** the steel stand in the south bend */
const steel: TierProfile = { ...bend, d0: -0.4, apron: 1, h0: 1.3, fascia: 1.3, rows: 12, rowDepth: 0.85, rise: 0.36 }
const far: TierProfile = { d0: -5.3, apron: 1.1, h0: 0.9, fascia: 0.9, rows: 5, rowDepth: 0.91, rise: 0.33, aisle: 0.65, openBack: true }
export const TIERS = { main, middle, bend, steel, far }

/** along x: the stairs of the main stand, blocks I to VII from the south and VIII to XIV after the box */
export const STAIRS = { south: [-59.2, -53.5, -46.4, -39.2, -31.8, -24.6, -17.3, -8.7], north: [9.7, 17.7, 25.1, 32.4, 39.7, 46.9, 54.3, 61.2] } as const
/** the players' way out, and the glazed box on posts over the rows from `row` up */
export const TUNNEL = [-2.2, 2] as const
export const BOX = { x: [-6.5, 6.2], z: [-58.7, -53.7], row: 7 } as const
/** the first rows north of the way out are a bare platform */
export const PLATFORM_ROWS = 3
/** stairs of the low stand opposite */
export const FAR_STAIRS = [59.8, 46.5, 33.2, 19.9, 6.6, -6.7, -20.2, -33.5, -46.9, -60] as const
/** block edges in degrees clockwise, 0 at +x, round the bend's own middle; `cover` is the club banner spread over the bare steps, `entrance` the old way in */
export const CURVES = { northWest: [-59, -54.7, -44.8, -35.3, -20.9], cover: [-20, -11.5], bareEnd: 17.6, entrance: [-35, -30.5], south: [216, 225.3, 234.6, 240] } as const
/** rows the old way in cuts */
export const ENTRANCE_ROWS = 7
export const MASTS = { lamps: 31, feet: [[-73.3, -50.3], [76.3, -48], [73.3, 48.7], [-72.2, 48.7]] as const } as const

/** the kerb inside the track; its bends turn round (±x, z) */
export const KERB = { x: 41.5, z: 0.2, r: 37.5 } as const
const lawn = Array.from({ length: 50 }, (_, i): [number, number] => {
  const side = i < 25 ? 1 : -1
  const t = (i % 25 / 24 - 0.5) * Math.PI
  return [side * (KERB.x + KERB.r * Math.cos(t)), KERB.z + side * KERB.r * Math.sin(t)]
})

const BLUE = 0x2b50cf
const LIGHT = 0x3f8fdc
const WHITE = 0xf2f3f5
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const H = ['##..##', '##..##', '##..##', '######', '##..##']
const A = ['..##..', '.#..#.', '##..##', '######', '##..##']
const F = ['########', '##.##.##', '##.##.##', '########', '...##...']
const K = ['##..##', '##.###', '####..', '#####.', '##..##']
const DOT = ['..', '..', '##', '##', '..']
/** ФК • МОНТАНА • ФК, read seat by seat off the satellite and two photos: 24 seats a row, each glyph with its first seat, highest row first */
const LETTERS: Record<string, [column: number, rows: string[]][]> = {
  'V-3': [[7, F], [17, K]],
  'V-4': [[2, DOT], [8, ['##...##', '###.###', '#######', '##.#.##', '##...##']], [17, ['######', '##..##', '##..##', '##..##', '######']]],
  'V-5': [[2, H], [9, ['######', '..##..', '..##..', '..##..', '..##..']], [16, A]],
  'V-6': [[1, H], [9, A], [18, DOT]],
  'V-7': [[1, F], [11, K]],
}

const START: Partial<Record<SlotId, number>> = { NE: -90, NW: 180 }
type Ends = [number | undefined, number | undefined]
/** one block between two angles; it may run on over the end of its slot */
const turn = (slot: SlotId, tier: number, from: number, to: number, stand: string, label: number, ends: Ends, rest: Partial<Deck> = {}): Deck => {
  const s = (deg: number) => (deg - START[slot]!) / 90
  return { tier, start: s(from), end: s(to), cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false, ...rest }
}
const straight = (tier: number, start: number, end: number, stand: string, label: number, ends?: Ends): Deck =>
  ({ tier, start, end, cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false })
/** places on the bare steps: half a metre each */
const places = (from: number, to: number, t: TierProfile) =>
  ({ standingCapacity: Math.round((to - from) * Math.PI / 180 * (RING + t.d0 + t.rows * t.rowDepth / 2) * t.rows / 0.5) })
/** every block of a list of stairs, the outer ends without one */
const row = (at: readonly number[], first: number) => at.slice(1).map((x, i) => {
  const beside = first === 1 ? i === at.length - 2 : i === 0
  return straight(beside ? 1 : 0, north(at[i]), north(x), 'A', first + i, [i === 0 && first === 1 ? 0.2 : undefined, i === at.length - 2 && first > 1 ? 0.2 : undefined])
})
const { northWest: NW, south: SOUTH, bareEnd, cover, entrance } = CURVES
const inBend = (along: number, depth: number) => along / (RING + depth) * 180 / Math.PI - 45

export const ogosta: StadiumSpec = {
  id: 'ogosta',
  name: '„Огоста“',
  city: 'Монтана',
  club: clubs.montana,
  seed: 1921,
  shape,
  // the box is the stadium's own scenery: only the cameras read this one
  roof: { inner: 4, outer: 9.5, hInner: 7.4, hOuter: 7.4 },
  tiers: [main, middle, bend, steel, far],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 5 },
    { id: 'VIPS', within: 'A', price: 10 },
    { id: 'VIPN', within: 'A', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'G', name: 'Сектор Г', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 5, guests: ['G-1', 'G-2', 'G-3'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      turn('NW', 3, SOUTH[0], SOUTH[1], 'G', 1, [0.2, 0.5], places(SOUTH[0], SOUTH[1], steel)),
      turn('NW', 3, SOUTH[1], SOUTH[2], 'G', 2, [0.5, 0.5]),
      turn('NW', 3, SOUTH[2], SOUTH[3], 'G', 3, [0.5, 0.2]),
    ],
    N: [
      ...row(STAIRS.south, 1),
      straight(1, north(STAIRS.south[7]), north(TUNNEL[0]), 'VIPS', 1, [undefined, 0.2]),
      straight(1, north(TUNNEL[1]), north(STAIRS.north[0]), 'VIPN', 2, [0.2, undefined]),
      ...row(STAIRS.north, 8),
    ],
    NE: [
      turn('NE', 2, NW[0], NW[1], 'B', 1, [0.2, 0.5]),
      turn('NE', 2, NW[1], NW[2], 'B', 2, [0.5, 0.5]),
      turn('NE', 2, NW[2], NW[3], 'B', 3, [0.5, 0.5]),
      turn('NE', 2, NW[3], NW[4], 'B', 4, [0.5, 0.5]),
      turn('NE', 2, NW[4], bareEnd, 'B', 5, [0.5, 0.2], places(NW[4], bareEnd, bend)),
    ],
    S: FAR_STAIRS.slice(1).map((x, i) => straight(4, south(FAR_STAIRS[i]), south(x), 'V', i + 1)),
  },
  dressing: {
    // fences, shelters, the tunnel and the masts are the stadium's own scenery
    openAir: true, ownFence: true, signFaces: ['plain', 'condensed', 'tall', 'round', 'soft', 'serif'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: KERB.x + KERB.r, z: KERB.r + KERB.z, outline: lawn },
    look: {
      aisle: '#b3aa98', bareWalls: true, weathered: true, trim: '#1c4fa8', club: '#1c4fa8', screen: '#12305f',
      seats: { pad: '#2456b8', back: '#1a4391' }, shelter: { color: '#2b57a6', opacity: 1 },
    },
  },
  soldOut: ['A-3', 'B-3'],
  omitSeat: ({ blockId, row, along, depth }) => {
    if (blockId === 'VIPS-1') return row >= BOX.row && along > BOX.x[0] - SEAT / 2
    if (blockId === 'VIPN-2') return row <= PLATFORM_ROWS || (row >= BOX.row && along < BOX.x[1] + SEAT / 2)
    if (blockId === 'B-4') return row <= ENTRANCE_ROWS + 1 && inBend(along, depth) < entrance[1] + 0.6
    return blockId === 'B-5' && inBend(along, depth) > cover[0] - 1 && inBend(along, depth) < cover[1] + 0.3
  },
  paint: ({ blockId, stand, row, along, rand }) => {
    const glyphs = LETTERS[blockId]
    if (glyphs) {
      const i = Number(blockId.slice(2)) - 1
      const column = Math.floor((along + (FAR_STAIRS[i] + FAR_STAIRS[i + 1]) / 2) / SEAT + 12.01)
      if (glyphs.some(([first, rows]) => rows[far.rows - row]?.[column - first] === '#')) return worn(WHITE, rand)
    }
    // the first and last block of the main stand got new darker seats
    const light = stand === 'G' || stand.startsWith('VIP') || (stand === 'A' && !['A-1', 'A-14'].includes(blockId))
    return worn(light ? LIGHT : BLUE, rand)
  },
}
