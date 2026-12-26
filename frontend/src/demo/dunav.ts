import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one ring of terraces round an eight-lane track, sunk into the ground except on the east, see memory/dunav.md
const RING = 54.9
const WEST = -32.7
const EAST = 37
const shape: BowlShape = { a: EAST, b: 0, r0: RING, bends: {
  NW: { x: WEST, r0: RING }, SW: { x: WEST, r0: RING }, NE: { x: EAST, r0: RING }, SE: { x: EAST, r0: RING },
} }
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

/** seats stand on every second step of the old benches */
const ring: TierProfile = { d0: 0, apron: 1.6, h0: 1.2, fascia: 1.2, rows: 10, rowDepth: 1.45, rise: 0.44, aisle: 0.8, openBack: true }
/** the rebuilt sector under the roof, behind a wall of its own */
const covered: TierProfile = { ...ring, h0: 2.3, fascia: 2.3, rows: 9, rowDepth: 1.3, rise: 0.38 }
/** the closed south end still has its bare benches */
const bare: TierProfile = { ...ring, rows: 20, rowDepth: 0.725, rise: 0.22 }
export const TIERS = { ring, covered, bare }

/** ends of the covered sector and of the straight blocks beside it */
export const COVERED = [-15.2, 16.6]
export const BESIDE = [[-42, -17.2], [18.4, 42.6]]
/** the wide way out through the east stand: half width at the front wall and at its back */
export const TUNNEL = { front: 7, back: 5 }
export const EAST_STAIRS = [-33.5, 36.4]
/** degrees clockwise from the start of each bend: block edges, the openings on the long axis lie between them */
export const CURVES = { NW: [4.9, 31.5, 58, 80.5], NE: [6, 32.4, 58, 86.6], SE: [5.3, 34.4, 64.5, 90], SW: [0, 31, 42.5, 58, 85] } as const
/** where the sprint straight runs into the terrace: half widths and rows, in the middle of the first two NE blocks */
export const SPRINT = { front: 8, back: 3.5, rows: 2 }
/** lamps of the four masts, and the feet of the masts */
export const MASTS = { lamps: 40, feet: [[-74.2, -57.3], [72.7, -55.6], [69.6, 58.9], [-68.5, 57.8]] as const }
/** the roof as x and z, and the underside at the front and the back */
export const ROOF = { x: [-15.8, 17.2], z: [-56.5, -71.5], under: [9, 7.6] }
/** the board over the south opening */
export const BOARD = { x: -105, width: 11 }

const SKY = 0x0f86ff
const PALE = 0x86bdec
const NAVY = 0x2850a8
const WHITE = 0xf0f3f5
const worn = (colour: number, rand: () => number) => {
  const f = 0.95 + rand() * 0.08
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

/** the white letters of РУСЕ, rows from the top; one blue row above them and one below */
const LETTERS: Record<string, string[]> = {
  'A-2': ['############.', '#############', '####.....####', '####.....####', '#############', '############.', '####.........', '####.........'],
  'A-3': ['####.....####', '.####...####.', '..####..####.', '....########.', '.....######..', '......####...', '.....####....', '.....####....'],
  'A-4': ['#############', '#############', '####.........', '####.........', '####.........', '####.........', '#############', '#############'],
  'A-5': ['#############', '#############', '####.........', '########.....', '########.....', '####.........', '#############', '#############'],
}
const SEAT = 0.6

/** a stretch of a bend between two of its stairs */
const arc = (slot: keyof typeof CURVES, i: number, cut: Cut, rest: Partial<Deck> = {}): Deck => ({
  tier: 0, start: CURVES[slot][i] / 90, end: CURVES[slot][i + 1] / 90, cuts: [cut], priceFactor: 1, vomitories: false, ...rest,
})
const straight = (start: number, end: number, cut: Cut, rest: Partial<Deck> = {}): Deck =>
  ({ tier: 0, start, end, cuts: [cut], priceFactor: 1, vomitories: false, ...rest })
const closed = { tier: 2, standingCapacity: 700 }
const BEND = Math.PI / 180

export const dunav: StadiumSpec = {
  id: 'dunav',
  name: '„Дунав“',
  city: 'Русе',
  club: clubs.dunav,
  seed: 1949,
  shape,
  roof: { inner: 1.6, outer: 16.6, hInner: 9, hOuter: 7.6 },
  tiers: [ring, covered, bare],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 12 },
    { id: 'VIP', within: 'A', price: 15 },
    { id: 'B', name: 'Сектор Б', price: 12 },
    { id: 'V', name: 'Сектор В', price: 12 },
    { id: 'G', name: 'Сектор Г', price: 12 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 12, guests: ['G-12', 'G-13', 'G-14'] },
    { id: 'D', name: 'Стари пейки', price: 12, closed: true },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [arc('NW', 0, ['D', 17, 1], closed), arc('NW', 1, ['A', 1, 1]), arc('NW', 2, ['A', 2, 1])],
    N: [
      straight(north(BESIDE[0][0]), north(BESIDE[0][1]), ['A', 3, 1]),
      straight(north(COVERED[0]), north(COVERED[1]), ['VIP', 1, 1], { tier: 1 }),
      straight(north(BESIDE[1][0]), north(BESIDE[1][1]), ['A', 4, 1]),
    ],
    NE: [
      {
        tier: 0, start: CURVES.NE[0] / 90, end: CURVES.NE[2] / 90, priceFactor: 1, vomitories: false, notch: SPRINT,
        cuts: [['A', 5, CURVES.NE[1] - CURVES.NE[0]], ['B', 6, CURVES.NE[2] - CURVES.NE[1]]],
      },
      arc('NE', 2, ['B', 7, 1]),
    ],
    SE: [arc('SE', 0, ['V', 8, 1]), arc('SE', 1, ['V', 9, 1]), arc('SE', 2, ['V', 10, 1])],
    S: [
      straight(south(EAST_STAIRS[1]), south(TUNNEL.front), ['V', 11, 1]),
      straight(south(-TUNNEL.front), south(EAST_STAIRS[0]), ['G', 12, 1]),
    ],
    SW: [arc('SW', 0, ['G', 13, 1]), arc('SW', 1, ['G', 14, 1]), arc('SW', 2, ['D', 15, 1], closed), arc('SW', 3, ['D', 16, 1], closed)],
  },
  dressing: {
    signFaces: ['plain', 'condensed'],
    sectorCameraBounds: { x: [-84, 88], z: [-50, 50] },
    // fences, shelters, the tunnel and the scoreboard are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: 54.2, z: 36.3 },
    look: {
      aisle: '#e3c22a', bareWalls: true, weathered: false, concrete: '#c4bcac', trim: '#1f4fa3', club: '#1f5fc4', screen: '#123a86',
      seats: { pad: '#22314f', back: '#1b2740' }, shelter: { color: '#2a63b8', opacity: 0.85 },
    },
  },
  soldOut: ['V-9', 'A-1'],
  // the sprint pocket, and the foot of the mast beside its stair
  omitSeat: ({ blockId, slot, row, along, depth }) => {
    if (slot !== 'NE') return false
    const metres = along + (RING + depth) * Math.PI / 4
    const middle = (RING + depth) * (CURVES.NE[0] + CURVES.NE[2]) / 2 * BEND
    if (row <= SPRINT.rows && Math.abs(metres - middle) < SPRINT.front - (SPRINT.front - SPRINT.back) * (row - 0.5) / SPRINT.rows + 0.4) return true
    return blockId === 'B-6' && row >= 7 && metres < (RING + depth) * CURVES.NE[1] * BEND + 5
  },
  paint: ({ blockId, row, blockPosition, depth, slot, rand }) => {
    if (blockId === 'VIP-1') return worn(NAVY, rand)
    if (blockId === 'A-1') return worn(rand() < 0.25 ? WHITE : PALE, rand)
    const letter = LETTERS[blockId]
    if (letter) {
      const span = slot === 'N' ? BESIDE[blockId === 'A-3' ? 0 : 1] : undefined
      const [from, to] = slot === 'NW' ? CURVES.NW.slice(2) : CURVES.NE
      const length = span ? span[1] - span[0] : (RING + depth) * (to - from) * BEND
      const column = Math.floor((blockPosition - 0.5) * length / SEAT + letter[0].length / 2 + 0.01)
      if (letter[ring.rows - 1 - row]?.[column] === '#') return worn(WHITE, rand)
    }
    return worn(SKY, rand)
  },
}
