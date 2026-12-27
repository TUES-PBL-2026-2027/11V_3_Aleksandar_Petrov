import type { Cut, SeatContext, StadiumSpec } from '../stadium/build'
import { slotLength } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { inLettering, type Lettering } from './lokomotivLetters'
import { A_STAIRS, A_TUNNEL, DUGOUTS, V_ENDS, V_PORTALS } from './lokomotivSofiaSite'
import { clubs } from './clubs'

export * from './lokomotivSofiaSite'

// a low main stand under its hall (-z) and a long curved cantilever stand (+z) round an old track, see memory/lokomotiv-sofia.md
const shape: BowlShape = {
  a: 47.5, b: 0, r0: 44.1, northHalfLength: 53,
  bends: { SE: { x: 47.3, r0: 49 }, SW: { x: -47.8, r0: 47.1 } },
}

/** Сектор А: front wall at z -54.4, last row about -72 */
export const aTerrace: TierProfile = { d0: 11.1, h0: 0.8, apron: 0.8, rows: 23, rowDepth: 0.74, rise: 0.27, fascia: 0.8, aisle: 0.65, openBack: true, aislePaint: '#d8b818' }
/** the middle of Сектор А stops under the hospitality level */
export const aCentre: TierProfile = { ...aTerrace, rows: 13 }
export const aUpper: TierProfile = { d0: 21.6, h0: 4.8, rows: 8, rowDepth: 0.75, rise: 0.3, fascia: 0.6, aisle: 0.6, openBack: true }
/** Сектор В: front wall at z +44.1, about 21 m deep; white stairs only at the portals */
export const V_PROFILE: TierProfile = { d0: 1.1, h0: 0.9, apron: 1.1, rows: 24, rowDepth: 0.82, rise: 0.4, fascia: 0.9, aisle: 0.1, openBack: true }

const RED = 0xcf242c
const CHARCOAL = 0x22252b

const glyph = (text: string, centre: number): Lettering => ({ text, origin: centre - 4.5, pitch: 9, width: 9, height: 11, bottom: 3, stroke: 1.8 })
/** `Л О [bars] К О`, left to right from the pitch */
export const A_LETTERS = [glyph('Л', -41.4), glyph('О', -21.5), glyph('К', 21.2), glyph('О', 41.4)]
/** `1929 ЛОКОМОТИВ 1929` in `u` metres; the middle portal splits the word after the М */
export const V_LETTERS: Lettering[] = [
  { text: '1929', origin: -62.3, pitch: 3.75, width: 3.1, height: 8.2, bottom: 6.6, stroke: 1.15 },
  { text: 'ЛОКОМ', origin: -42.4, pitch: 8.2, width: 6.6, height: 12, bottom: 4, stroke: 1.6 },
  { text: 'ОТИВ', origin: 3.4, pitch: 9.6, width: 7, height: 12, bottom: 4, stroke: 1.6 },
  { text: '1929', origin: 49.9, pitch: 3.75, width: 3.1, height: 8.2, bottom: 6.6, stroke: 1.15 },
]
/** dark seat bays beside the outer portals and at the south end of the seats, in `u` */
const V_DARK = [[-68.5, -64], [66.5, 69.5], [74, 87]]

// angles are measured where the letters are, about halfway up the stand
const REF = 11
const length = (slot: SlotId) => slotLength(shape, slot, REF)
/** metres along Сектор В from x = 0, left to right from the pitch */
export const uOf = (slot: SlotId, along: number, depth: number) => {
  if (slot === 'S') return along - (shape.bends!.SE!.x + shape.bends!.SW!.x) / 2
  const s = 0.5 + along / slotLength(shape, slot, depth)
  return slot === 'SE' ? -shape.bends!.SE!.x - (1 - s) * length('SE') : -shape.bends!.SW!.x + s * length('SW')
}

const paint = ({ stand, slot, along, depth }: SeatContext) => {
  if (stand === 'V') {
    const u = uOf(slot, along, depth)
    if (V_LETTERS.some((l) => inLettering(l, u, depth - V_PROFILE.d0))) return CHARCOAL
    return V_DARK.some(([from, to]) => u > from && u < to) ? CHARCOAL : RED
  }
  if (A_LETTERS.some((l) => inLettering(l, along, depth - aTerrace.d0))) return CHARCOAL
  const off = Math.abs(along - A_TUNNEL.x)
  return stand === 'A' && off > 3.6 && off < 7.2 ? CHARCOAL : RED
}

/** a run of Сектор А between two x positions */
const a = (x: number[], labels: number[], profile = aTerrace, stand = 'A') => ({
  tier: 0, profile, priceFactor: 1, vomitories: false as const,
  start: (x[0] + 53) / 106, end: (x[x.length - 1] + 53) / 106,
  cuts: labels.map((label, i): Cut => [stand, label, x[i + 1] - x[i]]),
})
const [s0, s1, s2, , , s5, s6, s7] = A_STAIRS
const half = aTerrace.aisle!
const v = (labels: number[], widths: number[]) => labels.map((label, i): Cut => ['V', label, widths[i]])
const degrees = (id: string) => V_PORTALS.find((p) => p.id === id)!.degrees
const [seFrom, p3] = [V_ENDS.SE.to, degrees('P3')]
const [p7, swTo] = [degrees('P7'), V_ENDS.SW.from]

export const lokomotivSofia: StadiumSpec = {
  id: 'lokomotiv-sofia',
  name: '„Локомотив“',
  city: 'София',
  club: clubs.lokomotivSofia,
  seed: 1929,
  shape,
  roof: { inner: 5, outer: 19, hInner: 30, hOuter: 30 },
  tiers: [aTerrace, V_PROFILE],
  seatWidth: 0.52,
  stands: [
    { id: 'A', name: 'Сектор А', price: 10 },
    { id: 'L', within: 'A', price: 20 },
    { id: 'VIP', within: 'A', price: 40 },
    { id: 'V', name: 'Сектор В', price: 10, closed: true },
    { id: 'G', name: 'Сектор Г', price: 20 },
    { id: 'GUESTS', within: 'G', price: 20, guests: ['G-1'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      { ...a([s0 - half, s1, s2], [1, 2]), ends: [2 * half, undefined] },
      { ...a([s2, A_TUNNEL.x, s5], [3, 4], aCentre), notch: { front: A_TUNNEL.half, back: A_TUNNEL.half, rows: A_TUNNEL.rows } },
      { ...a([s5, s6, s7 + half], [5, 6]), ends: [undefined, 2 * half] },
      a([s2, A_TUNNEL.x], [1], aUpper, 'L'),
      a([A_TUNNEL.x, s5], [2], aUpper, 'VIP'),
    ],
    SE: [
      { tier: 1, priceFactor: 1, start: V_ENDS.SE.from / 90, end: seFrom / 90, standingCapacity: 1300, cuts: [['G', 1, 1]], vomitories: false, ends: [0, 0] },
      { tier: 1, priceFactor: 1, start: seFrom / 90, cuts: v([1, 2], [p3 - seFrom, 90 - p3]), vomitories: [1] },
    ],
    S: [{ tier: 1, priceFactor: 1, cuts: v([3, 4, 5, 6, 7, 8], [15.3, 16, 16, 16, 16, 15.8]), vomitories: [0, 3] }],
    SW: [{ tier: 1, priceFactor: 1, end: (swTo - 90) / 90, cuts: v([9, 10], [p7 - 90, swTo - p7]), vomitories: [0, 1] }],
  },
  dressing: {
    sectorCameraBounds: { x: [-85, 85], z: [-60, 40] },
    views: { 'A-3': { yaw: 16, tilt: 24 }, 'A-4': { yaw: -16, tilt: 24 } },
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [], tunnelSlot: 'N', signFaces: ['block', 'slab', 'round'],
    dugoutSlot: 'N', dugoutLength: DUGOUTS.length, dugoutFrom: DUGOUTS.from, dugoutSeats: { rows: 1, pitch: 0.6 },
    // the shelters stand on the old track, this far from the touchline
    dugoutSetback: -34 - DUGOUTS.front, boardsOff: 4, boardsEnds: 4,
    look: {
      aisle: { N: '#d8b818', SE: '#c9c6bd', S: '#c9c6bd', SW: '#c9c6bd' },
      bareWalls: true, weathered: true, trim: '#8b949c', club: '#b81c26', screen: '#8f151d',
      seats: { pad: '#7d161c', back: '#5e1015' },
      shelter: { color: '#c4202a', opacity: 0.45, clear: true, frame: '#9d1a22' },
    },
  },
  soldOut: ['A-6'],
  // the central stairs and the tunnel mouth stay clear of chairs
  omitSeat: ({ stand, along, depth }) => {
    if (stand !== 'A' || depth >= aUpper.d0) return false
    const off = Math.abs(along - A_TUNNEL.x)
    return off > A_TUNNEL.half && off < A_TUNNEL.half + A_TUNNEL.stair
  },
  paint,
}
