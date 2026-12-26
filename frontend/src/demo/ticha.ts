import type { Cut, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// a horseshoe of low terraces round the lawn, open towards the sports hall; measured on satellite and drone photos, see memory/ticha.md.
// -z is the main stand (Сектор А), +x the curve with the visitors' terrace
export const FAR_END_X = -78.5
const shape: BowlShape = {
  a: 48.5, b: 0, r0: 42,
  bends: { NW: { x: -53.5, r0: 17.6 }, NE: { x: 54.3, r0: 13.6 }, SE: { x: 48.5, r0: 35.5 }, SW: { x: -49.1, r0: 31.7, endX: FAR_END_X } },
}
/** Сектор А: a step without seats, then 11 rows; its front wall stands 44.4 m from halfway */
export const mainTerrace: TierProfile = { d0: 3.15, h0: 1, apron: 0.75, rows: 12, rowDepth: 0.75, rise: 0.3, fascia: 1, aisle: 0.89, openBack: true }
/** Сектор Б: a wide flat walkway, then 10 rows; its front wall stands 42 m from halfway */
export const farTerrace: TierProfile = { d0: 3, h0: 0.9, apron: 3, rows: 10, rowDepth: 0.74, rise: 0.3, fascia: 0.9, aisle: 0.9, openBack: true }
/** the visitors' standing terrace, and its shallow end */
export const guestTerrace: TierProfile = { d0: 1.5, h0: 0.9, apron: 1.5, rows: 11, rowDepth: 0.76, rise: 0.3, fascia: 0.9, openBack: true }
export const guestShallow: TierProfile = { ...guestTerrace, rows: 6 }

/** the stairs of the two long sides, in metres from halfway along x */
export const MAIN_STAIRS = [-53.5, -28.4, -8.6, 8.6, 28.4, 54.3]
export const FAR_STAIRS = [48.5, 24, 0, -24.7, -49.1]
const turn = (degrees: number) => degrees / 90
/** where terraces begin and end on the four bends, as fractions of their slots */
export const BENDS = {
  /** seats of Сектор А end here, the painted steps run on */
  mainLeft: turn(90 - 43),
  /** the three top rows stop at the first, the rest at the second */
  mainRightTop: turn(15), mainRight: turn(27.5),
  guestFrom: turn(5), guestDeep: turn(22), guestTo: turn(55.6),
  farLeft: turn(63),
}
/** the officials' box: half its width, and the rows it takes */
export const BOX = { half: 4.3, wall: 0.2, firstRow: 7 }
const TOP_ROWS = 9

const GREEN = [0x1b9468, 0x1f9d6f, 0x188c62]
const PALE_GREEN = [0x7fb79a, 0x8cc0a5, 0x74ae90]
const WHITE = [0xe4e2dd, 0xdcd9d4, 0xeae8e4]

// the seat letters, top row first; a block is 36 seats wide and the letters take rows 3 to 11 of 12
const LETTERS: Record<string, string[]> = {
  'A-3': [
    '.##..##.######.######.##..##.######.',
    '.##..##.######.######.##..##.######.',
    '.##..##.##.....##..##.##..##.##..##.',
    '.##..##.##.....##..##.##..##.##..##.',
    '.######.######.######.######.##..##.',
    '.######.######.######.######.##..##.',
    '.....##.##.....##.....##..##.##..##.',
    '.....##.######.##.....##..##.######.',
    '.....##.######.##.....##..##.######.',
  ],
  'A-5': [
    '..##....##..######..######..######..',
    '..###..###..######..######..######..',
    '..########..##..##..##..##..##......',
    '..##.##.##..##..##..##..##..##......',
    '..##....##..##..##..######..######..',
    '..##....##..##..##..######..######..',
    '..##....##..##..##..##......##......',
    '..##....##..######..##......######..',
    '..##....##..######..##......######..',
  ],
}
const LETTER_TOP = 11
const SEAT = 0.5

/** the edge of the lawn: under the front rows of the terraces, along the white wall and the wall of the open end */
const LAWN: [number, number][] = [
  [-60, -44.3], [64, -44.3], [72, -36], [74.8, -28.4], [76, -27], [78, -23], [80.5, -17], [82, -11], [83, -6], [84, 0], [83.5, 9],
  [83.3, 19.2], [76.8, 30.3], [67, 38.5], [54.9, 42.9], [48.5, 43.5], [-49.1, 43.5], [-54.8, 42.8], [-65.6, 38.9], [-74.4, 31.5], [-78.5, 25.3],
  [-79, 22.8], [-79, -28.2], [-75, -33], [-68, -40.5],
]

const far = (from: number, to: number, label: number) => ({
  tier: 1, priceFactor: 1, start: slotAt(shape, 'S', -from), end: slotAt(shape, 'S', -to), cuts: [['B', label, 1]] as Cut[],
})

export const ticha: StadiumSpec = {
  id: 'ticha',
  name: '„Тича“',
  city: 'Варна',
  club: clubs.chernoMore,
  seed: 1913,
  shape,
  roof: { inner: 5, outer: 19, hInner: 31, hOuter: 31 },
  tiers: [mainTerrace, farTerrace, guestTerrace],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'B', name: 'Сектор Б', price: 8 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 8, guests: ['B-1', 'B-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [{ tier: 0, priceFactor: 1, start: BENDS.mainLeft, cuts: [['A', 1, 1]] }],
    N: [{ tier: 0, priceFactor: 1, cuts: MAIN_STAIRS.slice(1).map((x, i): Cut => ['A', i + 2, x - MAIN_STAIRS[i]]) }],
    NE: [{ tier: 0, priceFactor: 1, end: BENDS.mainRight, cuts: [['A', 7, 1]] }],
    SE: [
      { tier: 2, profile: guestShallow, priceFactor: 1, start: BENDS.guestFrom, end: BENDS.guestDeep, standingCapacity: 250, cuts: [['B', 1, 1]] },
      { tier: 2, priceFactor: 1, start: BENDS.guestDeep, end: BENDS.guestTo, standingCapacity: 1150, cuts: [['B', 2, 1]] },
      { tier: 1, priceFactor: 1, start: BENDS.guestTo, cuts: [['B', 3, 1]] },
    ],
    S: [far(FAR_STAIRS[0], FAR_STAIRS[1], 4), far(FAR_STAIRS[1], FAR_STAIRS[2], 5), far(FAR_STAIRS[2], FAR_STAIRS[3], 6)],
    SW: [{ tier: 1, priceFactor: 1, end: BENDS.farLeft, cuts: [['B', 7, 1]] }],
  },
  dressing: {
    awayFence: { kind: 'mesh', colour: '#3b4048', sides: [0, 2.4] },
    signFaces: ['plain'],
    sectorCameraBounds: { x: [-75, 79], z: [-39, 39] },
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    dugoutSlot: 'N', dugoutLength: 7.5, dugoutFrom: 13, dugoutSeats: { rows: 1, pitch: 0.6 },
    boardsOff: 6.9, boardsEnds: 3.6, boardsEndsHalf: 35, boardless: ['N'], turf: { x: 84, z: 44.3, outline: LAWN },
    look: {
      aisle: '#e6e8e6',
      bareWalls: true, weathered: false, concrete: '#fffaf0', boardBack: '#c4c8cc', trim: '#8b949c', club: '#12814f', screen: '#12814f',
      seats: { pad: '#dfe2e0', back: '#eef0ee' },
      shelter: { color: '#eceeed', opacity: 1 },
    },
  },
  soldOut: ['A-6', 'B-5'],
  omitSeat: ({ slot, row, along, blockPosition }) => {
    if (slot === 'S' || slot === 'SE' || slot === 'SW') return false
    if (row === 1) return true
    if (slot === 'NE') return row > TOP_ROWS && blockPosition > BENDS.mainRightTop / BENDS.mainRight
    // inside the box the chairs stand clear of its walls, and its front wall takes a row
    if (slot !== 'N' || row < BOX.firstRow || Math.abs(along) > BOX.half + 0.35) return false
    return row === BOX.firstRow || Math.abs(along) > BOX.half - 1.1
  },
  paint: ({ stand, slot, row, along, blockId, blockPosition, rand }) => {
    const pick = (shades: number[]) => shades[Math.floor(rand() * shades.length)]
    if (stand === 'A') {
      const letters = LETTERS[blockId]?.[LETTER_TOP - row]
      if (!letters) return pick(GREEN)
      const middle = (blockId === 'A-3' ? -1 : 1) * (MAIN_STAIRS[3] + MAIN_STAIRS[4]) / 2
      return letters[Math.floor((along - middle) / SEAT + letters.length / 2 + 0.01)] === '#' ? pick(WHITE) : pick(GREEN)
    }
    // the seats of Сектор Б from the standing curve: white, green, white, pale green with white, then white and green past the painted steps
    if (blockId === 'B-4') return rand() < 0.16 ? pick(GREEN) : pick(PALE_GREEN)
    if (blockId === 'B-6') return pick(PALE_GREEN)
    if (slot === 'SW' && blockPosition > 0.62) return rand() < 0.2 ? pick(GREEN) : pick(PALE_GREEN)
    return pick(WHITE)
  },
}
