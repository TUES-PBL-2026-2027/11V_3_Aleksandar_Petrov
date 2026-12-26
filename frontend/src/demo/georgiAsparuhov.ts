import type { Cut, StadiumSpec } from '../stadium/build'
import { AISLE_HALF, tierBack } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// the old oval, fitted to the drone photo: straights ±21 m, then bends of 61.5 m to the front row. the main stand stands apart, 8.5 m from the touchline
const shape = { a: 21, b: 0, r0: 61.5, northHalfLength: 61 }
const lower: TierProfile = { d0: 42.5 - shape.r0, h0: 1.3, rows: 18, rowDepth: 0.82, rise: 0.55, fascia: 1.3 }
const upper: TierProfile = { ...lower, d0: tierBack(lower) + 1.2, h0: 11.8, rows: 11, rise: 0.58, fascia: 1.1 }
/** the main stand's ends: over the lowest rows they run in diagonally, this far at the front row */
export const MAIN_STAND_CUT = { rows: 10, width: 8 }
/** how far a row of the main stand stops short of the straight end */
export const mainStandInset = (row: number) => MAIN_STAND_CUT.width * Math.max(0, 1 - (row - 1) / MAIN_STAND_CUT.rows)
// B, V and the banners between them are one continuous terrace
export const oldStand: TierProfile = { d0: 0, h0: 1.8, rows: 30, rowDepth: 0.8, rise: 0.25, fascia: 1.8 }
// the seated corner of the old north end, the visitors' sector: steep, a small blue block and a grey one twice as wide
export const cornerStand: TierProfile = { d0: 0, h0: 1.6, rows: 22, rowDepth: 0.75, rise: 0.5, fascia: 1.6 }
const cuts = (stand: string, labels: number[]): Cut[] => labels.map((label) => [stand, label, 1])

// degrees round the bend from the V straight, the same on both sides
const turn = (degrees: number) => degrees / 90
const V_END = turn(40)
const BANNER_END = turn(50)
/** the unseated terrace under a plain blue sheet at each end of V */
export const crestBanners = [
  { slot: 'SW' as const, s0: V_END, s1: BANNER_END, profile: oldStand },
  { slot: 'SE' as const, s0: 1 - BANNER_END, s1: 1 - V_END, profile: oldStand },
]
export const ambulanceBay = { slot: 'SE' as const, s0: 1 - turn(60), s1: 1 - BANNER_END, profile: oldStand }
// B runs on past the end of its bend slot, so its middle block can cross it: seats, three standing blocks, seats
const B_SEATS = turn(10)
const B_STANDING = turn(58)
const B = { seats: BANNER_END, standing: BANNER_END + B_SEATS, last: BANNER_END + B_SEATS + B_STANDING }
// 5,898 for the whole end when all of it stood, at the same crowd density
const standingPlaces = 3694
const blue = [0x1a4fdc, 0x2258e6, 0x1e54e1]
const yellow = 0xf2c300
const navy = [0x1d3c9e, 0x2442a8, 0x2141a4]
const grey = [0xa6aaa9, 0xaeb2b0, 0x9fa3a3]

/** the middle of V, in metres from halfway: two sheets over the lowest rows and the players' notch between them */
export const PLAYER_BANNERS = { inner: 5.2, outer: 19.4, rows: 16 }
/** the open notch the players come out of: half widths at the front wall and at its back, and how many rows it cuts */
export const PLAYER_NOTCH = { front: 4.7, back: 2.9, rows: PLAYER_BANNERS.rows }
/** the two glazed entrances in the middle of the main stand, at the front wall and halfway up the lower tier: half widths and the rows (1-based) they take */
export const MAIN_PORTALS = [{ half: 2.8, rows: [1, 4] }, { half: 2.3, rows: [9, 13] }]
/** the glazed opening with the crest high in the middle of the main stand, over the last rows of the upper tier */
export const CREST_WINDOW = { half: 3.6, from: 9 }
export const AMBULANCE_PASSAGE = { width: 5.2, height: 3.45, front: 6, rear: 32, road: 42 }

export const georgiAsparuhov: StadiumSpec = {
  id: 'georgi-asparuhov',
  name: '„Георги Аспарухов“',
  city: 'София',
  club: clubs.levski,
  seed: 20160423,
  shape,
  roof: { inner: 0, outer: 28, hInner: 50, hOuter: 50 },
  tiers: [lower, upper],
  seatWidth: 0.5,
  stands: [
    { id: 'A', name: 'Сектор А', price: 15 },
    { id: 'B', name: 'Сектор Б', price: 9 },
    { id: 'V', name: 'Сектор В', price: 13 },
    { id: 'G', name: 'Сектор Г', price: 10 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['G-43', 'G-44', 'G-45'] },
  ],
  ring: {
    N: [
      { tier: 0, priceFactor: 1, vomitories: false, endInset: Array.from({ length: MAIN_STAND_CUT.rows }, (_, r) => mainStandInset(r + 1)), cuts: cuts('A', [7, 5, 3, 1, 1914, 2, 4, 6, 8]) },
      { tier: 1, priceFactor: 1, entryClearance: { rows: 2, width: 1.1 }, cuts: cuts('A', [101, 102, 103, 104, 105, 106, 107, 108, 109]) },
    ],
    NE: ([[43, 51, 61, [0.25, undefined]], [44, 61, 71, [undefined, 0], 'end'], [45, 71, 81, [0, undefined], 'start']] as const).map(([label, from, to, ends, seatJoin]) => ({
      tier: 1, profile: cornerStand, vomitories: false, start: turn(from), end: turn(to), priceFactor: 1, ends: [...ends], seatJoin, cuts: cuts('G', [label]),
    })),
    SE: [{ tier: 1, profile: oldStand, start: 1 - V_END, priceFactor: 1, cuts: cuts('V', [22, 14]) }],
    S: [{ tier: 1, profile: oldStand, vomitories: false, notch: PLAYER_NOTCH, priceFactor: 1, cuts: cuts('V', [17]) }],
    SW: [
      { tier: 1, profile: oldStand, end: V_END, priceFactor: 1, cuts: cuts('V', [21, 23]) },
      { tier: 1, profile: oldStand, start: B.seats, end: B.standing, priceFactor: 1, cuts: cuts('B', [5]) },
      { tier: 1, profile: oldStand, start: B.standing, end: B.last, standingCapacity: standingPlaces, priceFactor: 1, cuts: cuts('B', [4, 3, 2]) },
      { tier: 1, profile: oldStand, start: B.last, end: B.last + B_SEATS, priceFactor: 1, cuts: cuts('B', [1]) },
    ],
  },
  dressing: {
    awayFence: { kind: 'mesh', colour: '#b6bdc5', front: 2.4, sides: [2, 2.2] },
    openAir: true, signFaces: ['plain'], boxStand: 'A', tunnelSlot: 'S', videoCorners: [], ribbonSlots: [],
    gates: [{ slot: 'N', s: 0.15 }, { slot: 'N', s: 0.85 }], frontRecesses: [{ slot: 'N', s: 0.5, width: 2 * MAIN_PORTALS[0].half - 0.5 }], dugoutLength: 10.5, dugoutFrom: 4.2, dugoutSetback: 12,
  },
  soldOut: ['A-7', 'V-21'],
  ticketPrice: (stand, label, base) => {
    if (stand !== 'A') return base
    if (label === 1914) return 25
    if (label >= 101) return label === 105 ? 62 : 29
    return label <= 2 ? 21 : label <= 4 ? 17 : base
  },
  omitSeat: ({ slot, row, along, depth }) => (slot === 'S' && row <= PLAYER_BANNERS.rows)
    || (slot === 'N' && depth < tierBack(lower) && (Math.abs(along) > shape.northHalfLength - mainStandInset(row) - 2 * AISLE_HALF
      || MAIN_PORTALS.some(({ half, rows: [from, to] }) => row >= from && row <= to && Math.abs(along) < half)))
    || (slot === 'N' && depth > upper.d0 && row >= CREST_WINDOW.from && Math.abs(along) < CREST_WINDOW.half),
  // V: a few blue rows, a yellow band, then blue with stray yellow seats; the middle block is all mixed
  paint: ({ stand, blockId, slot, row, rand }) => {
    if (stand === 'G') return blockId === 'G-43' ? navy[Math.floor(rand() * navy.length)] : grey[Math.floor(rand() * grey.length)]
    const shade = blue[Math.floor(rand() * blue.length)]
    if (stand !== 'V') return shade
    if (slot !== 'S' && row <= 12) return row <= 5 ? shade : yellow
    return rand() < 0.2 ? yellow : shade
  },
}
