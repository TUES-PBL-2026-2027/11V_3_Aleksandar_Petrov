import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// metres from the pitch centre, with the clubhouse at negative z
const SOUTH = -40.5
const NORTH = 42
const RADIUS = 48.5
export const SHAPE: BowlShape = { a: NORTH, b: 0, r0: RADIUS, centerZ: -1, bends: {
  NW: { x: SOUTH, r0: RADIUS }, SW: { x: SOUTH, r0: RADIUS },
  NE: { x: NORTH, r0: RADIUS }, SE: { x: NORTH, r0: RADIUS },
} }

const bare: TierProfile = { d0: 0, apron: 1.2, h0: 0.65, fascia: 0.65, rows: 15, rowDepth: 0.78, rise: 0.29, aisle: 0.8, aislePaint: '#b7b2a1', openBack: true }
const seated: TierProfile = { ...bare, aislePaint: undefined, rows: 13, rowDepth: 0.9, rise: 0.33 }
const covered: TierProfile = { ...seated, d0: 1.8, apron: 0, h0: 1.3, fascia: 1.3, rows: 10, rowDepth: 0.8 }
export const TIERS = { bare, seated, covered }

export const WEST_SEATS = [[SOUTH, -21], [-19, -1.6], [1.6, 18.8], [22.8, NORTH]] as const
/** middles of the two stairs inside the covered stand, and the width of the ones at its outer ends */
const INNER_STAIRS = [-4.8, 6] as const
const OUTER_STAIR = 1.5
export const EAST_SEATS = [NORTH, 24.5, 0.4, -24.4, SOUTH] as const
// clockwise degrees within each corner, cut at stairs or changes in use
export const CURVES = { NW: [0, 29, 61, 85.5, 90], NE: [0, 12, 41, 87.6], SE: [1.6, 83, 90], SW: [0, 33, 61, 90] } as const
export const MASTS = { lamps: 27, feet: [[-48, -46.6], [48.6, -46.1], [48.4, 44.6], [-47.8, 45.3]] as const, washHeight: 12, lampsAcross: 5, lampRows: 4 }
export const ROOF = { x: [-12.7, 12.1], z: [-74.8, -55.9], under: 7.7, crest: 9.5 }
export const CLUBHOUSE = { x: [-19.5, 20], z: [-74, -51.5], upperFront: -61, cameraTowers: [-36.5, 37.2], towerHeight: 8.5 }
export const TUNNEL = { x: 0, z: [-56, -44.6], rampWidth: 3.2, height: 2.4 }
export const BOARD = { x: 102.3, z: -1, width: 4.7, height: 3.8, bottom: 6.8 }
export const INFIELD = { trackInner: 38.2, technical: { x: [-18, 18], z: [-45.6, -37] }, shelters: [[-17.5, -2.7], [2.7, 17.5]], shelterZ: -46.3, shelterDepth: 2.8, shelterHeight: 2.2 }
/** the grass inside the old track: two half circles and the straights between them */
const LAWN = { x: 40, r: 37 }
const LAWN_EDGE = Array.from({ length: 50 }, (_, i): [number, number] => {
  const side = i < 25 ? 1 : -1
  const t = (i % 25 / 24 - 0.5) * Math.PI
  return [side * (LAWN.x + LAWN.r * Math.cos(t)), side * LAWN.r * Math.sin(t)]
})
export const YARD = { frontFenceHeight: 1.7, rimWalk: 2.8, rearGateZ: -78, boardRunout: 109 }
export const SEAT_COLOURS = { yellow: 0xe9bb19, green: 0x167b47, vip: 0x303a39 }

const tierIndex = { bare: 0, seated: 1, covered: 2 }
type Profile = keyof typeof tierIndex
const deck = (start: number, end: number, stand: string, label: number, profile: Profile): Deck => ({
  start, end, tier: tierIndex[profile], cuts: [[stand, label, 1]],
  priceFactor: 1, vomitories: false,
  ...(profile === 'bare' ? { standingCapacity: 0 } : {}),
})
const straight = (slot: 'N' | 'S', from: number, to: number, stand: string, label: number, profile: Profile) => {
  const sign = slot === 'N' ? 1 : -1
  return deck(slotAt(SHAPE, slot, sign * from), slotAt(SHAPE, slot, sign * to), stand, label, profile)
}
const arc = (slot: keyof typeof CURVES, i: number, stand: string, label: number, profile: Profile) =>
  deck(CURVES[slot][i] / 90, CURVES[slot][i + 1] / 90, stand, label, profile)
const joined = (part: Deck, ends: Deck['ends']): Deck => ({ ...part, ends })
const STANDARD = 10
const YELLOW_BLOCKS = ['A-1', 'A-2', 'A-3', 'A-4', 'V-1', 'V-2', 'V-4']
const COVERED_BLOCKS = ['A-3', 'A-4', 'A-5', 'A-6']

export const druzhba: StadiumSpec = {
  id: 'druzhba',
  name: '„Дружба“',
  city: 'Добрич',
  club: clubs.dobrudzha,
  seed: 1919,
  shape: SHAPE,
  roof: { inner: 0, outer: 0, hInner: ROOF.under, hOuter: ROOF.crest },
  tiers: [bare, seated, covered],
  seatWidth: 0.5,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: STANDARD },
    { id: 'VIP', within: 'A', price: 20 },
    { id: 'V', name: 'Сектор В', price: STANDARD },
    { id: 'C', name: 'Южна Дъга', price: STANDARD, closed: true },
    { id: 'D', name: 'Северна Дъга', price: STANDARD, closed: true },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['V-6'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      arc('NW', 0, 'C', 3, 'bare'),
      arc('NW', 1, 'C', 4, 'bare'),
      arc('NW', 2, 'C', 5, 'bare'),
      joined(arc('NW', 3, 'A', 1, 'seated'), [undefined, 0]),
    ],
    N: [
      joined(straight('N', ...WEST_SEATS[0], 'A', 2, 'seated'), [0, undefined]),
      { ...straight('N', ...WEST_SEATS[1], 'A', 3, 'covered'), ends: [OUTER_STAIR, 0],
        cuts: [['A', 3, INNER_STAIRS[0] - WEST_SEATS[1][0]], ['A', 4, WEST_SEATS[1][1] - INNER_STAIRS[0]]] },
      { ...straight('N', ...WEST_SEATS[2], 'A', 5, 'covered'), ends: [0, OUTER_STAIR],
        cuts: [['A', 5, INNER_STAIRS[1] - WEST_SEATS[2][0]], ['A', 6, WEST_SEATS[2][1] - INNER_STAIRS[1]]] },
      joined(straight('N', ...WEST_SEATS[3], 'A', 7, 'seated'), [undefined, 0]),
      {
        ...straight('N', ROOF.x[0], ROOF.x[1], 'VIP', 1, 'covered'),
        profile: { ...covered, d0: 9.9, apron: 0, h0: 5.3, fascia: 0.55, rows: 2, rowDepth: 0.95, rise: 0.32 },
      },
    ],
    NE: [
      joined(arc('NE', 0, 'A', 8, 'seated'), [0, undefined]),
      arc('NE', 1, 'D', 1, 'bare'),
      arc('NE', 2, 'D', 2, 'bare'),
    ],
    SE: [
      arc('SE', 0, 'D', 3, 'bare'),
      joined(arc('SE', 1, 'V', 1, 'seated'), [undefined, 0]),
    ],
    S: EAST_SEATS.slice(0, -1).map((from, i) =>
      joined(straight('S', from, EAST_SEATS[i + 1], 'V', 2 + i, 'seated'),
        [i === 0 ? 0 : undefined, i === EAST_SEATS.length - 2 ? 0 : undefined])),
    SW: [
      joined(arc('SW', 0, 'V', 6, 'seated'), [0, undefined]),
      arc('SW', 1, 'C', 1, 'bare'),
      arc('SW', 2, 'C', 2, 'bare'),
    ],
  },
  soldOut: ['A-2', 'V-4'],
  omitSeat: ({ stand, row, blockId }) => stand !== 'VIP' && row <= (COVERED_BLOCKS.includes(blockId) ? 2 : 5),
  paint: ({ stand, blockId }) => stand === 'VIP' ? SEAT_COLOURS.vip : YELLOW_BLOCKS.includes(blockId)
    ? SEAT_COLOURS.yellow : SEAT_COLOURS.green,
  dressing: {
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    signFaces: ['tall', 'plain'],
    sectorCameraBounds: { x: [-87, 89], z: [-46, 44] },
    turf: { x: LAWN.x + LAWN.r, z: LAWN.r, outline: LAWN_EDGE },
    look: {
      aisle: '#e1be30', concrete: '#e0ddd4', bareWalls: true, weathered: false,
      trim: '#365347', club: '#1b7546', screen: '#163324',
      seats: { pad: '#254d3a', back: '#236443' }, shelter: { color: '#365a44', opacity: 0.85 },
    },
  },
}
