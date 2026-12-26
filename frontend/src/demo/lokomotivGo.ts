import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// a wide old oval round a clay track, dug into the slope: black and white blocks beside a red roofed stand, wooden benches all round the rest, after the satellite and photos up to 2026, see memory/lokomotiv-go.md
/** every bend's own circle: it turns round (x, z) and its low front wall is r away from that */
export const BENDS = {
  NW: { x: -35.5, z: 1, r0: 54 }, NE: { x: 33, z: 6, r0: 59 }, SE: { x: 29, z: -11.2, r0: 64.5 }, SW: { x: -35.5, z: -2.7, r0: 56 },
} as const
/** the front walls of the two straights */
export const WALL = { main: -53, far: 53.3 } as const
const shape: BowlShape = { a: 35.5, b: 0, r0: 53.15, centerZ: 0.15, bends: BENDS }
export const north = (x: number) => slotAt(shape, 'N', x)
export const south = (x: number) => slotAt(shape, 'S', -x)

const SEAT = 0.5
const YELLOW = '#f0b821'
/** the open terraces start behind a walk 2.2 m wide; they lose row after row towards the gates */
const terrace: TierProfile = { d0: 2.2, apron: 0.2, h0: 0.8, fascia: 0.45, rows: 17, rowDepth: 0.67, rise: 0.35, aisle: 0.7, openBack: true }
const upTo = (rows: number): TierProfile => ({ ...terrace, rows })
/** under the roof: nine white rows left of the players' stair, seven black ones right of it */
const roofed: TierProfile = { ...terrace, d0: 5.6, apron: 0.5, h0: 1.4, fascia: 1.4, rows: 9, aisle: 0.2 }
const short: TierProfile = { ...roofed, rows: 7 }
export const TIERS = { t17: terrace, t15: upTo(15), t14: upTo(14), t12: upTo(12), t11: upTo(11), t9: upTo(9), t8: upTo(8), t7: upTo(7), roofed, short }
const at = (tier: keyof typeof TIERS) => Object.keys(TIERS).indexOf(tier)

/** along x: the outer stairs beside the two seated blocks on the main side, where they end at the roofed stand, and its own two blocks */
export const MAIN = { stairs: [-41.9, 42], sides: [-14.3, 13.5], roofed: [[-13.7, -2], [2.2, 13.2]] } as const
/** along x: the two ends of the gap in the far terrace, a planted passage between two yellow stairs */
export const GAP = [6.3, -7.2] as const
/** degrees clockwise from +x round each bend's own middle: where the blocks meet at a yellow stair, and where they end at the gates */
export const CURVES = {
  NW: [187.2, 210.4, 237.5, 264.9],
  NE: [-81.5, -57.7, -31.9, -10.8],
  SE: [14.5, 44.8, 75],
  SW: [101.3, 137.1, 173.8],
} as const
/** the lawn inside the clay track: half circles round (x, z), and how wide the clay is */
export const LAWN = { left: -42.5, right: 42, z: 0.2, r: 36.8, track: 7.5 } as const
const lawn = [LAWN.right, LAWN.left].flatMap((x, side) => Array.from({ length: 33 }, (_, i): [number, number] => {
  const t = (i / 32 - 0.5 + side) * Math.PI
  return [x + LAWN.r * Math.cos(t), LAWN.z + LAWN.r * Math.sin(t)]
}))
/** the four lattice masts: feet and the height of the middle of their lamps; the two on the main side are the taller ones */
export const MASTS = [[-65.5, 45, -69.5], [68.3, 45, -70], [64.6, 39, 68.7], [-66, 39, 67]] as const

const BLACK = 0x2b2c30
const WHITE = 0xe9ecee
const worn = (colour: number, rand: () => number) => {
  const f = 0.92 + rand() * 0.11
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}
const WHITES = ['A-1', 'B-1', 'V-1', 'V-3']

const START: Partial<Record<SlotId, number>> = { NE: -90, SE: 0, SW: 90, NW: 180 }
const deck = (tier: keyof typeof TIERS, start: number, end: number, stand: string, label: number, ends?: Deck['ends'], rest: Partial<Deck> = {}): Deck =>
  ({ tier: at(tier), start, end, cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false, ...rest })
/** one block between two angles; it may run on over the end of its slot */
const turn = (slot: keyof typeof BENDS, tier: keyof typeof TIERS, from: number, to: number, stand: string, label: number, ends?: Deck['ends'], rest: Partial<Deck> = {}) =>
  deck(tier, (from - START[slot]!) / 90, (to - START[slot]!) / 90, stand, label, ends, rest)
/** wooden benches: half a metre a place */
const places = (metres: number, tier: keyof typeof TIERS) => ({ standingCapacity: Math.round(metres * TIERS[tier].rows / 0.5) })
const bench = (slot: keyof typeof BENDS, tier: keyof typeof TIERS, from: number, to: number, label: number, ends: Deck['ends'] = [0.7, 0.7]) =>
  turn(slot, tier, from, to, 'G', label, ends, places((to - from) * Math.PI / 180 * (BENDS[slot].r0 + 4.5), tier))
const straight = (from: number, to: number, label: number, ends: Deck['ends']) => deck('t7', south(from), south(to), 'G', label, ends, places(from - to, 't7'))
const { NW, NE, SE, SW } = CURVES

export const lokomotivGo: StadiumSpec = {
  id: 'lokomotiv-go',
  name: '„Локомотив“',
  city: 'Горна Оряховица',
  club: clubs.lokomotivGo,
  seed: 1932,
  shape,
  roof: { inner: 59.5, outer: 73, hInner: 11.6, hOuter: 9.4 },
  tiers: Object.values(TIERS),
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 6 },
    { id: 'V', name: 'Сектор В', price: 6 },
    { id: 'G', name: 'Сектор Г', price: 6 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 6, guests: ['G-1', 'G-2', 'G-3'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      bench('NW', 't8', NW[0], NW[1], 9, [0.2, 0.7]),
      bench('NW', 't11', NW[1], NW[2], 10),
      turn('NW', 't15', NW[2], NW[3], 'B', 1, undefined, { topInset: [5.5, 11, 16.4] }),
    ],
    N: [
      deck('t17', north(MAIN.stairs[0]), north(MAIN.sides[0]), 'B', 2, [undefined, 1.7], { topInset: [7, 15] }),
      deck('roofed', north(MAIN.roofed[0][0]), north(MAIN.roofed[0][1]), 'A', 1),
      deck('short', north(MAIN.roofed[1][0]), north(MAIN.roofed[1][1]), 'A', 2),
      deck('t17', north(MAIN.sides[1]), north(MAIN.stairs[1]), 'V', 1, [2, undefined], { topInset: [7.8, 17.4], insetAt: 'end' }),
    ],
    NE: [
      turn('NE', 't14', NE[0], NE[1], 'V', 2, undefined, { topInset: [8.2, 17], insetAt: 'end' }),
      turn('NE', 't12', NE[1], NE[2], 'V', 3, undefined, { topInset: [9.7, 17.4], insetAt: 'end' }),
      turn('NE', 't9', NE[2], NE[3], 'V', 4, undefined, { topInset: [6.7, 13.9], insetAt: 'end' }),
    ],
    SE: [bench('SE', 't8', SE[0], SE[1], 1), bench('SE', 't7', SE[1], SE[2], 2), bench('SE', 't7', SE[2], 90, 3, [0.7, 0])],
    S: [straight(29, GAP[0], 4, [0, 1.5]), straight(GAP[1], -35.5, 5, [2.4, 0])],
    SW: [bench('SW', 't7', 90, SW[0], 6, [0, 0.7]), bench('SW', 't7', SW[0], SW[1], 7), bench('SW', 't7', SW[1], SW[2], 8, [0.7, 0.2])],
  },
  dressing: {
    // fences, shelters, benches, boards and the video screen are the stadium's own scenery
    sectorCameraBounds: { x: [-86, 86], z: [-50, 50] },
    openAir: true, ownFence: true, signFaces: ['plain', 'condensed'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: LAWN.right + LAWN.r + 0.6, z: LAWN.r + 0.2, outline: lawn },
    look: {
      aisle: YELLOW, bareWalls: true, weathered: false, concrete: '#ece6d8', trim: '#8f8a80', club: '#b3202a', screen: '#17181b',
      seats: { pad: '#2b2c30', back: '#1f2023' }, shelter: { color: '#e6e2d3', opacity: 1, frame: '#e9ebec' },
    },
  },
  soldOut: ['V-2', 'B-1'],
  // the highest rows stop short where the terraces step down towards the gates
  omitSeat: ({ blockId, row, blockPosition }) => {
    const cut = CUTS[blockId]
    if (!cut) return false
    const short = cut.inset[row - 1 - (cut.rows - cut.inset.length)] ?? 0
    return (cut.fromEnd ? 1 - blockPosition : blockPosition) * cut.length < short
  },
  paint: ({ blockId, rand }) => worn(WHITES.includes(blockId) ? WHITE : BLACK, rand),
}

/** the same cuts for the seats, per block: metres each of its highest rows stops short */
const CUTS: Record<string, { inset: number[]; rows: number; length: number; fromEnd: boolean }> = {}
for (const [slot, decks] of Object.entries(lokomotivGo.ring) as [SlotId, Deck[]][]) {
  for (const d of decks) {
    if (!d.topInset) continue
    const t = Object.values(TIERS)[d.tier]
    const whole = slot === 'N' ? BENDS.NE.x - BENDS.NW.x : (BENDS[slot as keyof typeof BENDS].r0 + t.d0) * Math.PI / 2
    CUTS[`${d.cuts[0][0]}-${d.cuts[0][1]}`] = { inset: d.topInset, rows: t.rows, length: whole * (d.end! - d.start!), fromEnd: d.insetAt === 'end' }
  }
}
