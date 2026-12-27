import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// two covered stands along the pitch and two bare curves on circles of their own, measured on satellite and drone pictures, see memory/lazur.md
/** both curves turn round points on the pitch's long axis; the stands along the pitch stand well inside that ring, so their `d0` is negative */
const RING = 58
const shape: BowlShape = { a: 30, b: 15, r0: RING - 15, bends: {
  NW: { x: -30.8, r0: RING }, SW: { x: -30.8, r0: RING }, NE: { x: 30, r0: RING }, SE: { x: 30, r0: RING },
} }
const SEAT = 0.46
const ROW = 0.75
const GREY_STAIR = '#a39d92'
const YELLOW_STAIR = '#d8bd3e'
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

/** the walk between the front wall and the first row is the apron */
const main: TierProfile = { d0: 48 - RING, apron: 3.8, h0: 1.7, fascia: 0.9, rows: 13, rowDepth: ROW, rise: 0.4, aisle: 0.95, openBack: true }
/** the middle runs two rows higher */
const middle: TierProfile = { ...main, rows: 15 }
/** rows left out over the way out of the changing rooms */
export const TUNNEL_ROWS = 5
const overTunnel: TierProfile = { ...main, d0: main.d0 + TUNNEL_ROWS * ROW, apron: 0, h0: main.h0 + TUNNEL_ROWS * main.rise, fascia: 0.5, rows: middle.rows - TUNNEL_ROWS }
const far: TierProfile = { ...main, d0: 45.2 - RING, apron: 2.9, h0: 1.1, fascia: 0.5, rows: 22, rise: 0.35 }
const west: TierProfile = { d0: -0.6, apron: 1.7, h0: 1.4, fascia: 0.8, rows: 20, rowDepth: 0.765, rise: 0.35, aisle: 1.3, openBack: true, aislePaint: GREY_STAIR }
const east: TierProfile = { ...west, d0: 0.4, rows: 18, rowDepth: 0.775 }
export const TIERS = { main, middle, overTunnel, far, west, east }

/** x of the edges between the blocks of both long stands, outer stairs included: the way out opens between the fifth and the sixth */
export const NORTH_X = [-64.4, -47, -32, -22.4, -5.8, 6.6, 23.4, 32.6, 48, 64.9]
export const SOUTH_X = [65.4, 47.5, 31.5, 15.8, 0, -16, -31.8, -47.8, -65.4]
/** degrees off the long axis where the curves end, have a stair and leave the gate free */
export const TURNS = { westNorth: 49, westStair: 25.7, westSouth: 43.5, eastNorth: 49.5, eastStair: 28.5, gateNorth: 1.9, gateSouth: 2.6, eastSouth: 43.5 }
/** both roofs as x and z in metres, with the heights of their front and back edges */
export const ROOFS = {
  north: { x: [-66, 67.1], z: [-49, -73], under: [13, 13], fascia: 1.7 },
  south: { x: [-65.8, 66], z: [43, 65], under: [11.7, 10.6], fascia: 1.4 },
}
/** lamp banks of the masts on both roofs: height, and distance from the long axis */
export const MAST_TOP = { y: 30.2, z: 55 }

const AZURE = 0x3a93d4
const SKY = 0x7db8de
const PALE = 0xa6c0de
const TAN = 0xe4c092
const ROYAL = 0x24489f
const PURPLE = 0x5f5c93
const ORANGE = 0xd9973f
/** the same seats bleached by the sun outside the roofs */
const SAND = 0xe2c08a
const GREEN = 0x1f4d3c
const SOUTH_PAINT = [AZURE, ORANGE, GREEN, ORANGE, ORANGE, GREEN, ORANGE, AZURE]
const PAINT: Record<string, number> = { 'A-1': TAN, 'A-2': PALE, 'A-8': PALE, 'A-9': TAN, 'V-1': SAND, 'V-2': SKY, 'V-3': SAND, 'V-4': SKY, 'G-1': SKY, 'G-2': SAND, 'G-3': GREEN, 'G-4': SAND }

/** a little sun and age on every seat */
const worn = (colour: number, rand: () => number) => {
  const f = 0.92 + rand() * 0.14
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const run = (tier: number, at: (x: number) => number, edges: number[], stand: string, label: number, rest: Partial<Deck> = {}): Deck => ({
  tier, start: at(edges[0]), end: at(edges[edges.length - 1]), priceFactor: 1, vomitories: false,
  cuts: edges.slice(1).map((x, i): Cut => [stand, label + i, Math.abs(x - edges[i])]), ...rest,
})
const turn = (tier: number, from: number, to: number, stand: string, label: number, rest: Partial<Deck> = {}): Deck =>
  ({ tier, start: from / 90, end: to / 90, cuts: [[stand, label, 1]], priceFactor: 1, vomitories: false, ...rest })
const back = (degrees: number) => 90 - degrees
const N = NORTH_X

export const lazur: StadiumSpec = {
  id: 'lazur',
  name: '„Лазур“',
  city: 'Бургас',
  club: clubs.chernomorets,
  seed: 1997,
  shape,
  // the two stands have roofs of their own: only the cameras read this one
  roof: { inner: -9, outer: 15, hInner: 13, hOuter: 13 },
  tiers: [main, middle, overTunnel, far, west, east],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Северна трибуна', price: 10 },
    { id: 'B', name: 'Южна трибуна', price: 8 },
    { id: 'V', name: 'Западна трибуна', price: 5 },
    { id: 'G', name: 'Източна трибуна', price: 5 },
    { id: 'GUESTS', within: 'G', price: 5, guests: ['G-3', 'G-4'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      run(0, north, N.slice(0, 3), 'A', 1, { ends: [1.7, 0.3] }),
      run(0, north, N.slice(2, 4), 'A', 3, { ends: [0.3, undefined] }),
      run(1, north, N.slice(3, 5), 'A', 4),
      run(2, north, N.slice(4, 6), 'A', 5, { ends: [0.4, 0.4] }),
      run(1, north, N.slice(5, 7), 'A', 6),
      run(0, north, N.slice(6, 8), 'A', 7, { ends: [undefined, 0.3] }),
      run(0, north, N.slice(7), 'A', 8, { ends: [0.3, 1.7] }),
    ],
    S: [run(3, south, SOUTH_X, 'B', 1, { ends: [1.9, 1.9] })],
    SW: [turn(4, back(TURNS.westSouth), back(TURNS.westStair), 'V', 1, { ends: [0.4, undefined] }), turn(4, back(TURNS.westStair), 90, 'V', 2)],
    NW: [turn(4, 0, TURNS.westStair, 'V', 3), turn(4, TURNS.westStair, TURNS.westNorth, 'V', 4, { ends: [undefined, 0.5] })],
    NE: [turn(5, back(TURNS.eastNorth), back(TURNS.eastStair), 'G', 1, { ends: [1.6, undefined] }), turn(5, back(TURNS.eastStair), back(TURNS.gateNorth), 'G', 2, { ends: [undefined, 2.6] })],
    SE: [
      // wooden benches with crush barriers, no chairs
      turn(5, TURNS.gateSouth, TURNS.eastStair, 'G', 3, { ends: [2.4, undefined], standingCapacity: 850 }),
      turn(5, TURNS.eastStair, TURNS.eastSouth, 'G', 4, { ends: [undefined, 0.4] }),
    ],
  },
  dressing: {
    sectorCameraBounds: { x: [-85, 85], z: [-46, 42] },
    // roofs, fences, shelters and boards are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [], signFaces: ['plain'],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: 57.7, z: 39.2 },
    look: {
      aisle: YELLOW_STAIR, bareWalls: true, weathered: false, concrete: '#e9e2d3', trim: '#dfe3e6', club: '#1b4f9c', screen: '#1b4f9c',
      seats: { pad: '#8fc4e6', back: '#1b4f9c' }, shelter: { color: '#2f7fc4', opacity: 1 },
    },
  },
  soldOut: ['A-5', 'V-3'],
  paint: ({ stand, blockId, row, blockPosition, rand }) => {
    if (stand === 'B') return worn(SOUTH_PAINT[Number(blockId.slice(2)) - 1], rand)
    const plain = PAINT[blockId]
    if (plain !== undefined) return worn(plain, rand)
    // the row right over the way out and the last one are pale, purple between them
    if (blockId === 'A-5') return worn(row <= 2 || row > 8 ? SKY : PURPLE, rand)
    if (row <= TUNNEL_ROWS) return worn(AZURE, rand)
    const inner = blockId === 'A-4' ? blockPosition > 0.52 : blockId === 'A-6' && blockPosition < 0.48
    return worn(inner ? (row === TUNNEL_ROWS + 1 ? SKY : PURPLE) : ROYAL, rand)
  },
}
