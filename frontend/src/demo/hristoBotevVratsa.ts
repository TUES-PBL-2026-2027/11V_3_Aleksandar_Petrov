import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one concrete oval on earth banks round a new red track, after the satellite and photos up to october 2026, see memory/hristo-botev-vratsa.md
export const RING = 55
/** the bends turn round (±a, 0) */
const shape: BowlShape = { a: 34, b: 0, r0: RING }
const A = shape.a
const SEAT = 0.54
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

const YELLOW = '#e8c62f'
const STONE = '#b9ad98'
/** green seats on the building's side */
const west: TierProfile = { d0: 0, apron: 2.1, h0: 1.6, fascia: 1.6, rows: 16, rowDepth: 0.83, rise: 0.35, aisle: 1.95, aislePaint: YELLOW, openBack: true }
/** red seats in front of the building, a walkway behind them, then the seats under the roof */
const lodge: TierProfile = { ...west, rows: 11 }
const superLodge: TierProfile = { ...west, d0: 12.2, apron: 3, h0: 5.9, fascia: 0.5, rows: 4, rowDepth: 0.9, rise: 0.4 }
const east: TierProfile = { ...west, rows: 20 }
/** the three lowest steps of the south bend carry no seats */
const bend: TierProfile = { ...west, rows: 19 }
const bare: TierProfile = { ...west, rows: 21, aislePaint: STONE }
const bareNorth: TierProfile = { ...west, rows: 17, rowDepth: 0.88, aislePaint: STONE }
export const TIERS = { west, lodge, superLodge, east, bend, bare, bareNorth }
export const BARE_STEPS = 3

/** along x: the players' tunnel, the outer ends of the red seats and the seats under the roof, all round x = 0.4 */
export const MIDDLE = 0.4
export const TUNNEL = [-2.1, 2.9] as const
export const LODGE = [-19.3, 20.1] as const
export const SUPER = [-11, 11.8] as const
/** block edges in degrees clockwise, 0 at +x, round the bend's own middle; the stairs stand on them */
export const CURVES = { west: [214, 250, 270], northWest: [-90, -65, -35], gate: [-4.6, 6], east: [44, 90], south: [90, 131.5, 179.5, 214] } as const
/** metres of yellow stair beside a block edge */
const S = 1.95
/** half of the wide stair under the video board */
export const BOARD_STAIR = 3.6
/** the video board stands behind that stair */
export const BOARD = { deg: 179.5, radius: 74, y: 12.6, width: 5.8, height: 4 } as const
/** the building: front of its roof and its back wall in metres behind the front row, outer ends of the roof along x */
export const HOUSE = { d: [9.6, 22.6], x: [-17, 17.8], under: 11, top: 12.4 } as const
export const MASTS = { lamps: 27, feet: [[-57.1, -46], [57.4, -46.2], [58.2, 44.4], [-57.8, 44.2]] as const } as const

/** the kerb inside six lanes; its bends turn round (±x, 0) */
export const KERB = { x: 42.2, r: 36.5, lanes: 6 } as const
/** the lawn ends in a straight line behind both goals, everything past it is red */
export const LAWN = 56
const edge = (x: number) => Math.sqrt(KERB.r ** 2 - Math.max(0, Math.abs(x) - KERB.x) ** 2)
const LAWN_X = [-LAWN, -53, -50, -46, -KERB.x, KERB.x, 46, 50, 53, LAWN]
const lawn = [...LAWN_X.map((x): [number, number] => [x, -edge(x)]), ...[...LAWN_X].reverse().map((x): [number, number] => [x, edge(x)])]

const RED = 0xd2232a
const WHITE = 0xf1f1ee
const GREEN = 0x1f9a55
/** the older seats beside the building, with the replaced ones among them */
const MIXED = [0x2c7a4b, 0x2c7a4b, 0x2c7a4b, 0x2f8450, 0x2f8450, 0x34b565, 0x1f7f86]
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const FULL = '#########'
const SIDES = '##.....##'
const LEFT = '##.......'
const CUT = '########.'
const GLYPHS: Record<string, string[]> = {
  Б: [FULL, FULL, LEFT, LEFT, CUT, FULL, SIDES, SIDES, FULL, CUT],
  О: ['.#######.', FULL, SIDES, SIDES, SIDES, SIDES, SIDES, SIDES, FULL, '.#######.'],
  Т: ['########', '########', ...Array<string>(8).fill('...##...')],
  Е: [FULL, FULL, LEFT, LEFT, CUT, CUT, LEFT, LEFT, FULL, FULL],
  В: [CUT, FULL, SIDES, SIDES, FULL, FULL, SIDES, SIDES, FULL, CUT],
  Р: [CUT, FULL, SIDES, SIDES, FULL, CUT, LEFT, LEFT, LEFT, LEFT],
  А: ['.#######.', FULL, SIDES, SIDES, FULL, FULL, SIDES, SIDES, SIDES, SIDES],
  // its tail hangs one row lower
  Ц: [...Array<string>(8).fill('##.....##.'), '##########', '##########', '........##'],
  1: ['..##', '.###', '####', ...Array<string>(7).fill('..##')],
  9: ['.#######.', FULL, SIDES, SIDES, FULL, '.########', '.......##', '.......##', FULL, CUT],
  2: [CUT, FULL, '.......##', '.......##', '.########', CUT, LEFT, LEFT, FULL, FULL],
}
const spell = (word: string) => Array.from({ length: 11 }, (_, row) =>
  [...word].map((c) => GLYPHS[c][row] ?? '.'.repeat(GLYPHS[c][0].length)).join('..'))
/** a word in white seats: its rows from the top, the row of its lowest full line, and its first column from the left end of the row or its middle in degrees */
interface Word { rows: string[]; base: number; first?: number; deg?: number }
/** БОТЕВ and ВРАЦА are counted seat by seat on photos; the south bend carries an advertiser's name in the same letters, replaced by the club's */
const WORDS: Record<string, Word> = {
  'V-1': { rows: spell('БОТЕВ'), base: 6, first: 3 },
  'V-2': { rows: spell('ВРАЦА'), base: 6, first: 1 },
  'G-1': { rows: spell('БОТЕВ'), base: 7, deg: 154 },
  'G-2': { rows: spell('1921'), base: 7, deg: 198.5 },
}

const START: Partial<Record<SlotId, number>> = { NE: -90, SE: 0, SW: 90, NW: 180 }
type Ends = [number | undefined, number | undefined]
/** one block between two angles; it may run on over the end of its slot */
const turn = (slot: SlotId, tier: number, from: number, to: number, stand: string, label: number, ends: Ends, rest: Partial<Deck> = {}): Deck => {
  const s = (deg: number) => (deg - START[slot]!) / 90
  return { tier, start: s(from), end: s(to), cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false, ...rest }
}
const straight = (tier: number, start: number, end: number, stand: string, label: number, ends: Ends): Deck =>
  ({ tier, start, end, cuts: [[stand, label, 1] satisfies Cut], ends, priceFactor: 1, vomitories: false })
/** places on the bare steps: half a metre each */
const places = (from: number, to: number, t: TierProfile) =>
  ({ standingCapacity: Math.round((to - from) * Math.PI / 180 * (RING + t.rows * t.rowDepth / 2) * t.rows / 0.5) })
const { west: W, northWest: NW, gate: GATE, east: E, south: SOUTH } = CURVES

export const hristoBotevVratsa: StadiumSpec = {
  id: 'hristo-botev-vratsa',
  name: '„Христо Ботев“',
  city: 'Враца',
  club: clubs.botevVratsa,
  seed: 1921,
  shape,
  // the roof is the building's own: only the cameras read this one
  roof: { inner: HOUSE.d[0], outer: HOUSE.d[1], hInner: HOUSE.under, hOuter: HOUSE.under },
  tiers: [west, lodge, superLodge, east, bend, bare, bareNorth],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'VIP', within: 'A', price: 20 },
    { id: 'SVIP', within: 'A', price: 40 },
    { id: 'B', name: 'Сектор Б', price: 6 },
    { id: 'V', name: 'Сектор В', price: 6 },
    { id: 'G', name: 'Сектор Г', price: 6 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 6, guests: ['B-1', 'B-2', 'B-3'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [turn('NW', 0, W[0], W[1], 'A', 1, [S, S]), turn('NW', 0, W[1], W[2], 'A', 2, [S, 0])],
    N: [
      straight(0, 0, north(LODGE[0]), 'A', 3, [0, 2.2]),
      straight(1, north(LODGE[0]), north(TUNNEL[0]), 'VIP', 1, [2.2, 2.8]),
      straight(1, north(TUNNEL[1]), north(LODGE[1]), 'VIP', 2, [2.2, 2.2]),
      straight(0, north(LODGE[1]), 1, 'A', 4, [2.2, 0]),
      straight(2, north(SUPER[0]), north(MIDDLE), 'SVIP', 3, [1.5, 0.9]),
      straight(2, north(MIDDLE), north(SUPER[1]), 'SVIP', 4, [0.9, 1.5]),
    ],
    NE: [
      turn('NE', 0, NW[0], NW[1], 'A', 5, [0, 4.3]),
      // the slanted way in cuts a wedge out of this block
      turn('NE', 0, NW[1], NW[2], 'A', 6, [0, 0.4], { notch: { front: 5.6, back: 0.6, rows: 9 } }),
      turn('NE', 6, NW[2], GATE[0], 'B', 1, [0.4, 0], places(NW[2], GATE[0], bareNorth)),
    ],
    SE: [
      turn('SE', 5, GATE[1], E[0], 'B', 2, [0, 1.7], places(GATE[1], E[0], bare)),
      turn('SE', 5, E[0], E[1], 'B', 3, [1.7, 3], places(E[0], E[1], bare)),
    ],
    S: [straight(3, 0, south(0.2), 'V', 1, [0.3, 2.9]), straight(3, south(0.2), 1, 'V', 2, [2.5, 1.2])],
    SW: [
      turn('SW', 5, SOUTH[0], SOUTH[1], 'V', 3, [2, S], places(SOUTH[0], SOUTH[1], bare)),
      turn('SW', 4, SOUTH[1], SOUTH[2], 'G', 1, [S, BOARD_STAIR]),
      turn('SW', 4, SOUTH[2], SOUTH[3], 'G', 2, [BOARD_STAIR, S]),
    ],
  },
  dressing: {
    // fences, shelters, the tunnel and the board are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    signFaces: ['plain'],
    turf: { x: LAWN, z: KERB.r, outline: lawn },
    look: {
      aisle: STONE, bareWalls: true, weathered: false, concrete: '#c4b69e', trim: '#0f6b3c', club: '#0f6b3c', screen: '#0b3d25',
      seats: { pad: '#1f7a45', back: '#17603a' }, shelter: { color: '#cfe3d6', opacity: 0.55 },
    },
  },
  soldOut: ['A-5', 'B-2'],
  omitSeat: ({ stand, row }) => stand === 'G' && row <= BARE_STEPS,
  paint: ({ blockId, stand, slot, row, along, depth, rand }) => {
    const word = WORDS[blockId]
    if (word) {
      const { rows, base, first, deg } = word
      let column: number
      if (first !== undefined) column = Math.floor((along - ROW_START[blockId]) / SEAT + 0.01) - first
      else {
        // degrees are clockwise, which is left to right as seen from the pitch
        const middle = (deg! - START[slot]! - 45) * Math.PI / 180 * (RING + depth)
        column = Math.floor((along - middle) / SEAT + rows[0].length / 2)
      }
      if (rows[base + 9 - row]?.[column] === '#') return worn(WHITE, rand)
    }
    if (stand === 'A') return worn(MIXED[Math.floor(rand() * MIXED.length)], rand)
    return worn(stand === 'G' ? GREEN : RED, rand)
  },
}

/** where the rows of the red blocks start, left to right as seen from the pitch: 56 seats centred between their stairs */
const ROW = 56 * SEAT
const ROW_START: Record<string, number> = {
  'V-1': (-A + 0.3 - 0.2 - 2.9 - ROW) / 2,
  'V-2': (-0.2 + 2.5 + A - 1.2 - ROW) / 2,
}
