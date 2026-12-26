import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one ring round a running track, high under the main stand and sinking to a few rows opposite it, see memory/beroe.md
const RING = 55.4
const shape: BowlShape = { a: 37, b: 0, r0: RING, bends: {
  NW: { x: -38.2, r0: RING }, SW: { x: -38.2, r0: RING }, NE: { x: 35.6, r0: RING }, SE: { x: 35.6, r0: RING },
} }
const SEAT = 0.5
const ROW = 0.86
const RISE = 0.36
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

/** the walk between the front wall and the first row is the apron */
const ring: TierProfile = { d0: 0, apron: 3, h0: 1.5, fascia: 1.5, rows: 16, rowDepth: ROW, rise: RISE, aisle: 0.6, openBack: true }
/** the ring with another number of rows */
const cut = (rows: number): TierProfile => ({ ...ring, rows })
/** lowest rows left out for the press pits at halfway, and where the sprint straight runs into the terrace */
export const PIT_ROWS = 5
export const SPRINT_ROWS = 5
const without = (rows: number, total: number): TierProfile => {
  const h0 = ring.h0 + rows * RISE
  return { ...ring, d0: rows * ROW, apron: 0, h0, fascia: h0, rows: total - rows }
}
/** second terrace of the main stand, behind a walk; the middle of it ends lower for the desks and the black seats */
const upper: TierProfile = { ...ring, d0: 15.4, apron: 1.5, h0: 7.7, fascia: 0.75, rows: 22, rise: 0.45 }
const middle: TierProfile = { ...upper, rows: 15 }
const vip: TierProfile = { ...upper, d0: upper.d0 + 16 * ROW, apron: 0.7, h0: upper.h0 + 15 * upper.rise + 0.6, fascia: 0.9, rows: 6 }
/** bare terrace under the scoreboard */
const bare: TierProfile = { ...ring, d0: 12.2, apron: 0.4, h0: 7, fascia: 3, rows: 19, rowDepth: 1, rise: 0.48 }
export const TIERS = { ring, upper, middle, vip, bare }

/** stairs of the main stand; the tunnel opens between the fourth and the fifth */
export const MAIN_STAIRS = [-38.2, -28, -18.2, -6.4, 2.6, 13.6, 23.1, 35.6]
/** ends of the second terrace, past the first and the last stair */
export const UPPER_ENDS = [-45.7, 41]
/** half width of the open way out, and how many rows it cuts on from the pits */
export const TUNNEL = { x: (MAIN_STAIRS[3] + MAIN_STAIRS[4]) / 2, half: 1.9, rows: 7 }
/** the ring stops here on both sides of the building opposite the main stand */
export const FAR_ENDS = [-25, 24.5]

/** a stretch of the ring: degrees clockwise from the start of its bend, its rows, and whether a stair closes it */
type Arc = [to: number, rows: number, stair: boolean]
const arcs = (from: number, list: Arc[], stand: string, label: number, stair = true): Deck[] => list.map(([to, rows, end], i) => {
  const [start, open] = i ? [list[i - 1][0], list[i - 1][2]] : [from, stair]
  return {
    tier: 0, start: start / 90, end: to / 90, profile: cut(rows), cuts: [[stand, label + i, 1]], priceFactor: 1, vomitories: false,
    ends: [open ? undefined : 0.05, end ? undefined : 0.05],
  }
})
/** degrees of the gate through the east curve, and of the bare terrace on both sides of the long axis */
export const GATE = { north: 87.3, south: 2.7 }
export const BARE = { south: 76.5, north: 13.7, gap: 1.1 }
export const CURVES: Record<'NW' | 'NE' | 'SE' | 'SW', Arc[]> = {
  NW: [[11, 8, false], [23.9, 10, true], [35, 13, false], [45.4, 16, true], [57, 17, false], [69.2, 18, true], [79, 18, false], [90, 16, true]],
  NE: [[8, 16, false], [16, 18, true], [32.5, 18, false], [38.7, 18, true], [50, 17, false], [62.6, 14, true], [75, 11, false], [GATE.north, 9, true]],
  SE: [[15, 6, false], [27.8, 6, true], [42, 5, false], [56.7, 5, true], [68, 5, false], [78.9, 5, true], [90, 6, false]],
  SW: [[16, 5, false], [31.5, 5, true], [46, 5, false], [60.5, 5, true], [74, 6, false], [90, 6, true]],
}
/** lamps of the four masts, and the feet of the masts */
export const MASTS = { lamps: 49, feet: [[-54.4, -86.3], [50.7, -86.4], [53.4, 92], [-52.7, 92.3]] as const, ground: [6.5, 6.5, 2.5, 2.5] }
/** the main roof as x and z, with the heights of its underside at the front and the back */
export const ROOF = { x: [-51.3, 43.5], z: [-69, -91], under: [24, 20.6], fascia: 1.6, back: -106.5 }

const WHITE = 0xf3f4f0
const GREEN = 0x1a7d4a
const DEEP = 0x14603f
const MINT = 0x5f9a7a
const TEAL = 0x3f7f78
const BLACK = 0x1b1c20

const mix = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, bit) => c | Math.round((a >> bit & 255) * (1 - t) + (b >> bit & 255) * t) << bit, 0)
/** a little sun and age on every seat */
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.12
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

/** white letters, 17 rows from the top: the upper seven on the second terrace, the rest on the ring from its seventh row up */
const LETTERS = {
  Б: ['###########.', '###########.', '###########.', '###########.', '####........', '####........', '####........', '###########.', '############', '############', '####....####', '####....####', '####....####', '############', '############', '############', '###########.'],
  Е: ['############', '############', '############', '############', '####........', '####........', '####........', '##########..', '##########..', '##########..', '####........', '####........', '####........', '############', '############', '############', '############'],
  Р: ['###########.', '############', '############', '############', '####....####', '####....####', '####....####', '############', '############', '###########.', '####........', '####........', '####........', '####........', '####........', '####........', '####........'],
  О: ['.##########.', '############', '############', '############', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '####....####', '############', '############', '############', '.##########.'],
}
/** which letter stands between which pair of stairs */
const WORD = [undefined, LETTERS.Б, LETTERS.Е, LETTERS.Р, LETTERS.О, LETTERS.Е]
const LOW_ROWS = 6
const isLetter = (x: number, line: number) => {
  const i = MAIN_STAIRS.findIndex((from, k) => x >= from && x < MAIN_STAIRS[k + 1])
  const letter = WORD[i]
  if (!letter) return false
  const middleOf = (MAIN_STAIRS[i] + MAIN_STAIRS[i + 1]) / 2
  return letter[line]?.[Math.floor((x - middleOf) / SEAT + letter[0].length / 2)] === '#'
}

/** the ring's own picture: white blocks framed in green, a green band along the lower middle */
const framed = (row: number, fromStair: number) => {
  if (fromStair < 1.9) return WHITE
  if (fromStair < 3.4) return GREEN
  return row <= 3 || row > 9 ? WHITE : GREEN
}
const bends: Partial<Record<SlotId, Arc[]>> = CURVES
/** metres to the nearest stair along a bend */
const toStair = (slot: SlotId, along: number, depth: number) => {
  const radius = RING + depth
  const metres = along + radius * Math.PI / 4
  return Math.min(...bends[slot]!.filter((arc) => arc[2]).map(([to]) => Math.abs(metres - radius * to * Math.PI / 180)))
}

const run = (tier: number, edges: number[], label: number, rest: Partial<Deck> = {}): Deck => ({
  tier, start: north(edges[0]), end: north(edges[edges.length - 1]), priceFactor: 1, vomitories: false,
  cuts: edges.slice(1).map((x, i): Cut => ['A', label + i, x - edges[i]]), ...rest,
})
const S = MAIN_STAIRS
const [firstNE, secondNE, thirdNE, sprint, ...restNE] = arcs(0, CURVES.NE, 'B', 1)
const standing = (start: number, end: number, label: number, places: number): Deck =>
  ({ tier: 4, start: start / 90, end: end / 90, cuts: [['G', label, 1]], priceFactor: 1, vomitories: false, standingCapacity: places })

export const beroe: StadiumSpec = {
  id: 'beroe',
  name: '„Берое“',
  city: 'Стара Загора',
  club: clubs.beroe,
  seed: 1959,
  shape,
  // the main stand has a roof of its own: only the cameras read this one
  roof: { inner: 13.5, outer: 36, hInner: 24, hOuter: 21 },
  tiers: [ring, upper, middle, vip, bare],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 8 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'G', name: 'Сектор Г', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['G-11', 'G-12'] },
  ],
  ticketPrice: (stand, label, base) => (stand === 'A' && label >= 21 ? 25 : base),
  ring: {
    N: [
      run(0, S.slice(0, 3), 1),
      run(0, S.slice(2, 4), 3, { profile: without(PIT_ROWS, ring.rows) }),
      run(0, S.slice(3, 5), 4, { profile: without(PIT_ROWS, ring.rows), notch: { front: TUNNEL.half, back: TUNNEL.half, rows: TUNNEL.rows } }),
      run(0, S.slice(4, 6), 5, { profile: without(PIT_ROWS, ring.rows) }),
      run(0, S.slice(5), 6),
      run(1, [UPPER_ENDS[0], ...S.slice(0, 2)], 11),
      run(2, S.slice(1, 7), 13),
      run(1, [...S.slice(6), UPPER_ENDS[1]], 18),
      run(3, S.slice(2, 7), 21),
    ],
    NE: [firstNE, secondNE, thirdNE, { ...sprint, profile: without(SPRINT_ROWS, 18) }, ...restNE],
    SE: arcs(GATE.south, CURVES.SE, 'V', 1),
    S: [
      { tier: 0, start: 0, end: south(FAR_ENDS[1]), profile: cut(6), cuts: [['V', 8, 1]], priceFactor: 1, vomitories: false, ends: [0.05, 0.5] },
      { tier: 0, start: south(FAR_ENDS[0]), end: 1, profile: cut(5), cuts: [['V', 9, 1]], priceFactor: 1, vomitories: false, ends: [0.5, 0.05] },
    ],
    SW: [...arcs(0, CURVES.SW.slice(0, 4), 'V', 10, false), ...arcs(60.5, CURVES.SW.slice(4), 'G', 1), standing(BARE.south, 90 - BARE.gap, 11, 480)],
    NW: [...arcs(0, CURVES.NW, 'G', 3), standing(BARE.gap, BARE.north, 12, 480)],
  },
  dressing: {
    sectorCameraBounds: { x: [-88, 88], z: [-52, 52] },
    // fences, shelters, the tunnel and the scoreboard are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: 55.3, z: 36.4 },
    signFaces: ['plain', 'round'],
    look: {
      aisle: '#d9c23c', bareWalls: true, weathered: false, concrete: '#cfc8ba', trim: '#2f8a5b', club: '#12804a', screen: '#0f5a37',
      seats: { pad: '#2b9a62', back: '#12804a' }, shelter: { color: '#1a9b74', opacity: 0.8 },
    },
  },
  soldOut: ['A-13', 'G-7'],
  // nobody sits over the players' tunnel
  omitSeat: ({ blockId, row, along }) => blockId === 'A-4' && row <= TUNNEL.rows && Math.abs(along - TUNNEL.x) < TUNNEL.half + SEAT / 2,
  paint: ({ stand, blockId, slot, row: own, along, depth, rand }) => {
    // blocks without their lowest rows still count from the front of the ring
    const row = depth < upper.d0 ? Math.floor(depth / ROW) + 1 : own
    if (slot === 'N') {
      const second = depth > upper.d0
      if (stand === 'A' && Number(blockId.slice(2)) >= 21) return worn(BLACK, rand)
      if (!second && along > 33) return worn(framed(row, along - 33 + 0.4), rand)
      if (isLetter(along, second ? LOW_ROWS - row + 1 : 7 + ring.rows - row)) return worn(WHITE, rand)
      // the sun has bleached everything the roof doesn't cover
      return worn(second ? mix(MINT, GREEN, Math.min(1, Math.max(0, (row - 3) / 9))) : MINT, rand)
    }
    if (slot === 'S') return worn(rand() < 0.08 ? WHITE : DEEP, rand)
    const stair = toStair(slot, along, depth)
    if (blockId === 'G-1' || blockId === 'G-2') return worn(stair < 1.2 ? WHITE : DEEP, rand)
    if (blockId === 'G-3' || blockId === 'G-4') return worn(row <= 4 ? WHITE : rand() < 0.3 ? WHITE : GREEN, rand)
    if (blockId === 'B-7' || blockId === 'B-8') return worn(stair < 1.9 ? WHITE : row <= 4 ? WHITE : row > 9 ? WHITE : TEAL, rand)
    if (stand === 'V') return worn(stair < 1.2 || (row > 1 && row <= 4) ? WHITE : GREEN, rand)
    return worn(framed(row, stair), rand)
  },
}
