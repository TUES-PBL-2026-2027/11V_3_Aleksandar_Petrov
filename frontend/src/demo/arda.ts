import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one ring of terraces round a black track, drawn after the club's own seat chart and the satellite, see memory/arda.md
const RING = 55.6
/** the bends are flatter than half circles: each turns round its own point, and the two of an end meet at z = 0 */
export const BEND = { x: 31, r: 60.7 }
const shape: BowlShape = { a: BEND.x, b: 0, r0: RING, bends: {
  NW: { x: -BEND.x, r0: BEND.r }, SW: { x: -BEND.x, r0: BEND.r }, NE: { x: BEND.x, r0: BEND.r }, SE: { x: BEND.x, r0: BEND.r },
} }
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

const ring: TierProfile = { d0: 0, apron: 2.4, h0: 1.1, fascia: 1.1, rows: 13, rowDepth: 0.74, rise: 0.38, aisle: 0.95, openBack: true }
/** the straight east side has one row less */
const east: TierProfile = { ...ring, rows: 12 }
const main: TierProfile = { ...ring, rows: 17, rise: 0.42, aisle: 0.7 }
const mainShort: TierProfile = { ...main, rows: 13 }
const CONCRETE = '#cbc6ba'
/** the boxes over the tunnel, and the last rows behind blocks 4 and 5 */
const box: TierProfile = { ...main, aislePaint: CONCRETE, apron: 0.4, d0: 7.4, h0: 5.4, fascia: 0.5, rows: 5, rowDepth: 1.05, rise: 0.36 }
const lodge: TierProfile = { ...main, apron: 0.5, d0: 10.5, h0: 7.2, fascia: 0.7, rows: 3, rowDepth: 0.8, rise: 0.3 }
/** bare concrete benches */
const benches: TierProfile = { ...ring, rows: 13, aisle: 0.5, aislePaint: CONCRETE }
export const TIERS = { ring, east, main, box, lodge, benches }

/** edges of the main stand's parts along x: seats, the inner stairs' middles, the tunnel between blocks 5 and 6 */
export const MAIN = { from: -17, stairs: [-9.8, 15.35], to: 20.4, tunnel: [-1.9, 7.2], wideStair: [20.4, 22.5] } as const
/** along x: the two boxes, each three pairs of seats with two narrow stairs between them */
export const BOXES = [[-4.9, 1], [4.6, 10.5]] as const
/** clear floor at both ends of a box, which leaves ten places a row: a pair, a stair of two, a pair, a stair of two, a pair */
const BOX_ENDS: [number, number] = [0.4, 0.4]
/** the narrow stairs' middle, measured from the middle of a box */
export const BOX_STAIR = 1
/** the wide yellow stairs beside the main stand, up to `rows` rows, and the paved landings behind them */
export const SIDE_STAIRS = { south: [-22.2, -17.3], north: [28.7, 32.1], rows: 9 } as const
/** the way down to the pitch under the commentators' cabin */
export const RAMP = { x: [23.8, 28.1] } as const
export const CABIN = { x: [20.1, 30.4], z: [-63.4, -68] } as const
/** block edges in degrees, clockwise with 0 at +x, each round its own bend's middle */
export const CURVES = {
  north: [337.3, 358.5], fans: [8.1, 29], east: [32.5, 49.1, 72.1, 95.8], southEast: [84.9, 108.2, 131.4, 155.2, 172.4],
  southWest: [188.4, 199.7, 223.1, 246.5, 262.9], west: [271, 293.9, 316.9, 334],
} as const
/** the stairs of the east side */
const EAST = [24.3, -0.4, -25.1]
export const ROOF = { x: [-13.6, 19.2], z: [-60.4, -77.2], under: [11.2, 10.2] }
/** lamps of the four masts, and their feet */
export const MASTS = { lamps: 38, feet: [[-74.2, -59.8], [75.4, -58], [73, 58.8], [-73.9, 58.5]] as const }
/** the video board stands on two posts behind block 12 and faces the middle of the pitch */
export const BOARD = { at: [-109.3, -22.9], width: 9, height: 6 } as const

const SKY = 0x4b93e2
const NAVY = 0x2a6cc6
const COVER = 0x17318f
const WHITE = 0xf2f5f7
const worn = (colour: number, rand: () => number) => {
  const f = 0.94 + rand() * 0.09
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const A = ['........#........', '.......###.......', '......##.##......', '.....##...##.....', '....##.....##....', '...###########...', '..#############..', '.##...........##.', '##.............##']
/** white seats, counted on the satellite: rows from the top, each glyph with its first column in a block of `seats` */
const LETTERS: Record<string, { seats: number; glyphs: [column: number, rows: string[]][] }> = {
  'V-19': { seats: 47, glyphs: [
    [3, ['#########', '#########', ...Array<string>(7).fill('##.....##')]],
    [20, ['...####...', '..######..', '.##.##.##.', '##..##..##', '##..##..##', '##..##..##', '.##.##.##.', '..######..', '...####...']],
    [36, ['##...##.', '##..##..', '##.##...', '####....', '####....', '##.##...', '##..##..', '##...##.', '##....##']],
  ] },
  'V-18': { seats: 45, glyphs: [
    [3, A],
    [29, ['#########..', '##########.', '##.......##', '##.......##', '##.......##', '##########.', '#########..', '##.........', '##.........']],
  ] },
  'V-17': { seats: 45, glyphs: [
    [4, ['.#########.', '.#########.', '.##.....##.', '.##.....##.', '.##.....##.', '.#########.', '###########', '##.......##', '##.......##']],
    [25, A],
  ] },
  'V-16': { seats: 48, glyphs: [
    [4, ['.###', '####', '####', '..##', '..##', '..##', '..##', '..##', '..##']],
    [15, ['.####.', '######', '##..##', '##..##', '######', '.#####', '....##', '######', '.####.']],
    [26, ['..####.', '.######', '##..##.', '...##..', '..##...', '.##....', '##.....', '#######', '#######']],
    [38, ['....##.', '...###.', '..####.', '.##.##.', '##..##.', '#######', '#######', '....##.', '....##.']],
  ] },
}
/** rows of the east side below the letters */
const UNDER = 2
const SEAT = 0.5

const START: Partial<Record<SlotId, number>> = { SE: 0, SW: 90, NW: 180, NE: 270 }
/** a run of blocks between edges given in degrees */
const turn = (slot: SlotId, edges: readonly number[], blocks: [stand: string, label: number][], rest: Partial<Deck> = {}): Deck => {
  const s = (deg: number) => (deg - START[slot]!) / 90
  return {
    tier: 0, start: s(edges[0]), end: s(edges[edges.length - 1]), priceFactor: 1, vomitories: false,
    cuts: blocks.map(([stand, label], i): Cut => [stand, label, edges[i + 1] - edges[i]]), ...rest,
  }
}
const straight = (start: number, end: number, cuts: Cut[], rest: Partial<Deck> = {}): Deck =>
  ({ tier: 0, start, end, cuts, priceFactor: 1, vomitories: false, ...rest })
const onMain = (from: number, to: number, cuts: Cut[], rest: Partial<Deck>) => straight(north(from), north(to), cuts, { ends: [0, 0], ...rest })
const { stairs, tunnel } = MAIN

export const arda: StadiumSpec = {
  id: 'arda',
  name: '„Арена Арда“',
  city: 'Кърджали',
  club: clubs.arda,
  seed: 1924,
  shape,
  roof: { inner: 4.8, outer: 21.6, hInner: ROOF.under[0], hOuter: ROOF.under[1] },
  tiers: [ring, east, main, box, lodge, benches],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'L', within: 'A', price: 12 },
    { id: 'VIP', within: 'A', price: 30 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'G', name: 'Сектор Г', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['G-1', 'G-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      straight(north(-39.1), north(SIDE_STAIRS.south[0]), [['A', 8, 1]], { ends: [undefined, 0] }),
      onMain(MAIN.from, tunnel[0], [['L', 7, stairs[0] - MAIN.from], ['L', 6, tunnel[0] - stairs[0]]], { tier: 2 }),
      onMain(tunnel[1], MAIN.to, [['L', 5, stairs[1] - tunnel[1]], ['L', 4, MAIN.to - stairs[1]]], { tier: 2, profile: mainShort }),
      onMain(...BOXES[0], [['VIP', 1, 1]], { tier: 3, ends: BOX_ENDS }),
      onMain(...BOXES[1], [['VIP', 2, 1]], { tier: 3, ends: BOX_ENDS }),
      onMain(BOXES[1][1] + 0.1, MAIN.to, [['L', 3, 1]], { tier: 4 }),
    ],
    NE: [
      turn('NE', CURVES.west, [['A', 3], ['A', 2], ['A', 1]], { ends: [0, 3.1] }),
      turn('NE', CURVES.north, [['G', 1]], { tier: 5, standingCapacity: 635 }),
    ],
    SE: [
      turn('SE', CURVES.fans, [['G', 2]], { tier: 5, standingCapacity: 635 }),
      turn('SE', CURVES.east.slice(0, 3), [['V', 21], ['V', 20]], { ends: [3, undefined] }),
      turn('SE', CURVES.east.slice(2), [['V', 19]], { tier: 1 }),
    ],
    S: [straight(south(EAST[0]), south(EAST[2]), [['V', 18, EAST[0] - EAST[1]], ['V', 17, EAST[1] - EAST[2]]], { tier: 1 })],
    SW: [
      turn('SW', CURVES.southEast.slice(0, 2), [['V', 16]], { tier: 1 }),
      turn('SW', CURVES.southEast.slice(1), [['V', 15], ['B', 14], ['B', 13]], { ends: [undefined, 0] }),
    ],
    NW: [turn('NW', CURVES.southWest, [['B', 12], ['B', 11], ['A', 10], ['A', 9]], { ends: [0, undefined] })],
  },
  dressing: {
    sectorCameraBounds: { x: [-90, 90], z: [-52, 52] },
    // fences, shelters, the tunnel and the board are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    signFaces: ['condensed'],
    look: {
      aisle: '#f2bf26', bareWalls: true, weathered: false, concrete: CONCRETE, trim: '#1c3f94', club: '#1c4fa8', screen: '#0f2f78',
      seats: { pad: '#e9edf0', back: '#cfd5da' }, shelter: { color: '#e8edf0', opacity: 0.6 },
    },
  },
  soldOut: ['B-13', 'A-2'],
  omitSeat: ({ stand, blockId, row, along }) => {
    // the boxes take the upper corners beside the tunnel
    if (blockId === 'L-6') return row > 9 && along > BOXES[0][0] - 0.3
    if (blockId === 'L-5') return row > 9 && along < BOXES[1][1] + 0.1
    if (blockId === 'L-1') return Math.abs(along - stairs[1]) < 0.7 + SEAT / 2
    if (stand !== 'VIP') return false
    const [from, to] = BOXES[blockId === 'VIP-1' ? 0 : 1]
    return Math.abs(Math.abs(along - (from + to) / 2) - BOX_STAIR) < SEAT
  },
  paint: ({ stand, blockId, row, blockPosition, depth, slot, rand }) => {
    if (stand === 'VIP') return worn(COVER, rand)
    if (blockId === 'L-1') return worn(row === 3 ? WHITE : NAVY, rand)
    if (stand === 'L') return worn(NAVY, rand)
    const word = LETTERS[blockId]
    if (word) {
      const edges = blockId === 'V-19' ? CURVES.east.slice(2) : CURVES.southEast
      const length = blockId === 'V-18' ? EAST[0] - EAST[1] : blockId === 'V-17' ? EAST[1] - EAST[2]
        : (shape.bends![slot]!.r0 + depth) * (edges[1] - edges[0]) * Math.PI / 180
      const column = Math.floor((blockPosition - 0.5) * length / SEAT + word.seats / 2 + 0.01)
      if (word.glyphs.some(([first, rows]) => rows[rows.length - (row - UNDER)]?.[column - first] === '#')) return worn(WHITE, rand)
    }
    return worn(SKY, rand)
  },
}
