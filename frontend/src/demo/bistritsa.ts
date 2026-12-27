import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// +x the nnw parking end, -x the sse hall, -z Сектор А, +z the ene booth; see memory/bistritsa.md, step 2
/** the front walls, metres from the pitch centre */
export const WALLS = { main: -42.4, ene: 39.2, nnw: 58.2, sse: -58.5 }
/** the curved stand: centre and front radius of its bend. z is 0.4 m in from the measured -33.3 so the front line stays straight */
export const BEND = { x: 49.9, z: -32.9, r: 9.5 }
/** front line of the ene standing terrace */
const TERRACE_FRONT = 40.6

const ROW = { rowDepth: 0.8, rise: 0.38 }
export const AISLE = 0.7
export const mainTier: TierProfile = { d0: 0.8, h0: 0.9, apron: 0.8, rows: 10, ...ROW, fascia: 0.9, aisle: AISLE, openBack: true }
export const curveTier: TierProfile = { ...mainTier, rows: 7 }
export const terraceTier: TierProfile = {
  d0: TERRACE_FRONT + WALLS.main, h0: 0.5, rows: 4, rowDepth: 1.3, rise: 0.4, fascia: 0.5, openBack: true,
}

/** yellow stairs of Сектор А, x of their middles */
export const MAIN_STAIRS = [-35.7, -26.4, -16.4, -6.8, 5.5, 15.1, 24.5, 33.6]
/** the curved stand: x where it starts (the middle of Сектор А's last stair, shared) and its stair on the straight, then the stairs on the bend in degrees (-90 is -z, 0 is +x) */
export const CURVE = { start: MAIN_STAIRS[7], stair: 41, turns: [-58, -13] }
/** x range of the standing terrace */
export const TERRACE = { from: -52, to: -22 }
/** bases of the round masts: M1 to M4 */
export const MASTS: [x: number, z: number][] = [[35.4, -42.8], [-37.3, -41.9], [37.7, 38.35], [-36.5, 39.3]]
export const MAST_HEIGHT = 26
/** first and last row of the ВИП block that are a walkway and the raised seats */
export const VIP = { walkway: 6, raised: 7, seats: 20 }

const shape: BowlShape = { a: 56, b: -WALLS.main - BEND.r, r0: BEND.r, bends: { NE: { x: BEND.x, r0: BEND.r } } }

export const SEAT = 0.477
// brighter than the photos' #1f6c43: seat shading eats dark saturated paint
const GREEN = [0x23955a, 0x279e60, 0x1f8a52]
const WHITE = [0xe4e8ec, 0xdde2e7, 0xebeef1]
const SAGE = 0xc9d2c0

// white seats spelling ВИТОША, top row first, col 0 at the -x stair
const LETTERS: Record<string, string[]> = {
  'A-2': [
    '.........#######..',
    '.........##....###',
    '.........##.....##',
    '.........##....###',
    '.........#######..',
    '.........##....###',
    '.........##.....##',
    '.........##....###',
    '.........########.',
    '..................',
  ],
  'A-3': [
    '....##......##...',
    '....##.....###...',
    '....##....####...',
    '....##...##.##...',
    '....##..##..##...',
    '....##.##...##...',
    '....####....##...',
    '....###.....##...',
    '....##......##...',
    '.................',
  ],
  'VIP-4': [
    '......................',
    '......................',
    '......................',
    '......................',
    '......................',
    '....##.......##.....##',
    '....##.......##.....##',
    '....##........###..###',
    '....##..........####..',
    '......................',
  ],
  'A-5': [
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...##...##...##..',
    '...############..',
    '.................',
  ],
  'A-6': [
    '##########......',
    '##......##......',
    '##......##......',
    '##......##......',
    '##########......',
    '##########......',
    '##......##......',
    '##......##......',
    '##......##......',
    '................',
  ],
}
/** the walled entrance pit of A-1: the front rows and the columns without seats */
export const PIT = { rows: 3, from: 1, to: 14, cols: 16 }

/** x of the middle of Сектор А's block with this number */
export const blockMiddle = (label: number) => (MAIN_STAIRS[label - 1] + MAIN_STAIRS[label]) / 2
const column = (x: number, label: number, cols: number) => Math.floor((x - blockMiddle(label)) / SEAT + cols / 2 + 0.01)

const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)
const turn = (degrees: number) => (degrees + 90) / 90

const main: Deck[] = MAIN_STAIRS.slice(1).map((x, i) => ({
  tier: 0, priceFactor: 1, start: north(MAIN_STAIRS[i]), end: north(x), cuts: [[i === 3 ? 'VIP' : 'A', i + 1, 1] as Cut],
}))
const curve = (start: number, end: number, label: number, ends?: Deck['ends']): Deck =>
  ({ tier: 1, priceFactor: 1, start, end, cuts: [['G', label, 1]], ends })

export const bistritsa: StadiumSpec = {
  id: 'bistritsa',
  name: '„Бистрица“',
  city: 'София',
  club: clubs.cska1948,
  seed: 1948,
  shape,
  roof: { inner: 5, outer: 19, hInner: MAST_HEIGHT, hOuter: MAST_HEIGHT },
  tiers: [mainTier, curveTier, terraceTier],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 15 },
    { id: 'VIP', within: 'A', price: 50 },
    { id: 'G', name: 'Сектор Г', price: 12 },
    { id: 'V', name: 'Сектор В', price: 12 },
    { id: 'GUESTS', within: 'V', price: 20, guests: ['V-1'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    // no stair where Г-2 runs on into the bend as Г-3
    N: [
      ...main,
      curve(north(CURVE.start), north(CURVE.stair), 1),
      curve(north(CURVE.stair), 1, 2, [undefined, 0]),
    ],
    NE: [
      curve(0, turn(CURVE.turns[0]), 3, [0, undefined]),
      curve(turn(CURVE.turns[0]), turn(CURVE.turns[1]), 4),
      curve(turn(CURVE.turns[1]), 1, 5),
    ],
    S: [{ tier: 2, priceFactor: 1, start: south(TERRACE.to), end: south(TERRACE.from), standingCapacity: 300, ends: [0, 0], cuts: [['V', 1, 1]] }],
  },
  dressing: {
    awayFence: { kind: 'mesh', colour: '#1f5138', front: 3, sides: [2.6, 2.6], back: 2.6, top: true, gateAt: 0.95 },
    sectorCameraBounds: { x: [-56, 56], z: [-40, 38] },
    views: { 'G-1': { yaw: 24 }, 'V-1': { yaw: 28 } },
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [], signFaces: ['condensed'],
    // the arched shelters and the tunnel are the stadium's own scenery, so no slot gets the shared ones
    boardsOff: 4, boardsEnds: 3.5, boardsEndsHalf: 34, boardless: ['N'],
    turf: {
      x: -WALLS.sse, z: -WALLS.main,
      outline: [[WALLS.sse, WALLS.main], [WALLS.nnw, WALLS.main], [WALLS.nnw, WALLS.ene], [WALLS.sse, WALLS.ene]],
    },
    look: {
      aisle: '#e0ac24',
      bareWalls: true, weathered: false, concrete: '#fffaf0', boardBack: '#7a1820', trim: '#8b949c', club: '#b81e2c', screen: '#b81e2c',
      seats: { pad: '#b81e2c', back: '#7a1820' },
      shelter: { color: '#26342c', opacity: 1 },
    },
  },
  soldOut: ['A-2', 'G-3'],
  omitSeat: ({ blockId, row, along }) => {
    if (blockId === 'A-1') {
      const col = column(along, 1, PIT.cols)
      return row <= PIT.rows && col >= PIT.from && col <= PIT.to
    }
    if (blockId !== 'VIP-4') return false
    return row === VIP.walkway || (row >= VIP.raised && Math.abs(along - blockMiddle(4)) > VIP.seats / 2 * SEAT)
  },
  paint: ({ stand, row, along, blockId, rand }) => {
    const pick = (shades: number[]) => shades[Math.floor(rand() * shades.length)]
    if (stand === 'VIP' && row >= VIP.raised) return SAGE
    if (stand === 'G') return pick(rand() < 0.22 ? WHITE : GREEN)
    const letters = LETTERS[blockId]?.[mainTier.rows - row]
    if (!letters) return pick(GREEN)
    const label = Number(blockId.split('-')[1])
    return pick(letters[column(along, label, letters.length)] === '#' ? WHITE : GREEN)
  },
}
