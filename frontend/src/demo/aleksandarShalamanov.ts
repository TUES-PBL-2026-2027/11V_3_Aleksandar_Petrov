import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { pathPoint, slotAt, slotLength, SLOTS } from '../stadium/geometry'
import type { BowlShape, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

const centerZ = -4.5
const shape: BowlShape = { a: 40, b: 0, r0: 50, centerZ }
const terrace: TierProfile = { d0: 1.4, apron: 1.4, h0: 1.35, fascia: 1.1, rows: 20, rowDepth: 0.94, rise: 0.32, openBack: true, aisle: 0.85 }
const main = { ...terrace, rows: 17, rowDepth: 1.01, d0: 1.8, apron: 1.8 }
const upper: TierProfile = { ...terrace, d0: 20.5, apron: 0, h0: 7.9, fascia: 1.1, rows: 14, rowDepth: 0.94, aislePaint: '#b69540' }
const seatWidth = 0.52
const club = '#ece9e2'
const steel = '#28292c'

export const SLAVIA_MAIN = {
  buildingX: [-29, 36],
  buildingBack: -96,
  canopyZ: [-96, -82],
  canopyY: [15.8, 17.6],
  lowerTunnel: [-0.8, 3.2],
  tunnelExit: -45,
} as const

export const SLAVIA_END = { gap: { east: 6, west: 5 }, towerX: 108, towerZ: 0, towerWidth: 6.5, towerHeight: 12.5 } as const
export const SLAVIA_MASTS = [[62.6, 37], [63.1, -44.2], [-65.4, -43.4], [-67.2, 36.2]] as const
export const SLAVIA_MAST_HEIGHT = 28
export const SLAVIA_REAR = { walkRise: 0.28, walkWidth: 3.2, bankRun: 10.5, footY: -0.25 } as const

const deck = (start: number, end: number, cuts: Cut[], profile: TierProfile, ends: Deck['ends'] = [0, 0], standingCapacity?: number, tier = 0): Deck =>
  ({ tier, start, end, cuts, profile, ends, standingCapacity, priceFactor: 1, vomitories: false })
const n = (x: number) => slotAt(shape, 'N', x)
const endOffset = (z: number) => Math.asin((z - centerZ) / shape.r0) / (Math.PI / 2)
const eastNorthEnd = 1 + endOffset(-SLAVIA_END.gap.east / 2)
const eastSouthStart = endOffset(SLAVIA_END.gap.east / 2)
const westNorthStart = -endOffset(-SLAVIA_END.gap.west / 2)
const westSouthEnd = 1 - endOffset(SLAVIA_END.gap.west / 2)
export const SLAVIA_ARC = { seated: 0.34, eastNorthEnd, eastSouthStart, westNorthStart, westSouthEnd } as const
const arcSeat = SLAVIA_ARC.seated
const terracePlaces = 1100
const [tunnelLeft, tunnelRight] = SLAVIA_MAIN.lowerTunnel

// one row of a glyph is one row of seats, so the open middles of А and В stay open
const glyphs = {
  С: ['.######', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '##.....', '.######'],
  Л: ['...####', '..##.##', '..##.##', '..##.##', '..##.##', '..##.##', '.##..##', '.##..##', '##...##'],
  А: ['..###..', '.##.##.', '##...##', '##...##', '##...##', '#######', '##...##', '##...##', '##...##'],
  В: ['######.', '##...##', '##...##', '##...##', '######.', '##...##', '##...##', '##...##', '######.'],
  И: ['##...##', '##...##', '##..###', '##..###', '##.#.##', '###..##', '###..##', '##...##', '##...##'],
  Я: ['.######', '##...##', '##...##', '##...##', '.######', '...####', '..##.##', '.##..##', '##...##'],
}
const banks: Record<string, [string, number, number, number]> = {
  'A-4': ['СЛА', main.rows, 5 / (tunnelLeft + shape.a), 1],
  'A-5': ['ВИЯ', main.rows, 0, (38 - tunnelRight) / (shape.a - tunnelRight)],
  'V-4': ['СЛА', terrace.rows, 0, 1],
  'V-5': ['ВИЯ', terrace.rows, 0, 1],
}
const whiteSeats = [0xece9e2, 0xe4e1da, 0xf0eee8]
const darkSeats = [0x3d4448, 0x464f54, 0x50595f, 0x596268]

// grass runs right up to the front wall all round
const lawn = SLOTS.filter((slot) => slotLength(shape, slot, 0) > 0).flatMap((slot) => Array.from({ length: 24 }, (_, i): [number, number] => {
  const p = pathPoint(shape, slot, i / 24, -0.3)
  return [p.x, p.z]
}))

export const aleksandarShalamanov: StadiumSpec = {
  id: 'aleksandar-shalamanov',
  name: '„Александър Шаламанов“',
  city: 'София',
  club: clubs.slavia,
  seed: 1913,
  shape,
  roof: { inner: 27.5, outer: 48, hInner: SLAVIA_MAIN.canopyY[1], hOuter: SLAVIA_MAIN.canopyY[0] },
  tiers: [terrace, upper],
  seatWidth,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 15 },
    { id: 'B', name: 'Сектор Б', price: 15 },
    { id: 'V', name: 'Сектор В', price: 15 },
    { id: 'GUESTS', within: 'B', price: 15, guests: ['B-1', 'B-2', 'B-3', 'B-4'] },
  ],
  ring: {
    N: [
      deck(0, n(tunnelLeft), [['A', 4, 1]], main, [0, 0]),
      deck(n(tunnelRight), 1, [['A', 5, 1]], main),
      deck(n(SLAVIA_MAIN.buildingX[0]), n(SLAVIA_MAIN.buildingX[1]), [['A', 9, 29], ['A', 10, 36]], upper, [1.3, 1.3], undefined, 1),
    ],
    NE: [
      deck(0, arcSeat, [['A', 7, 1]], terrace, [0, 1]),
      deck(arcSeat, eastNorthEnd, [['A', 8, 0.42], ['A', 11, 0.58]], terrace, [1, 0], terracePlaces),
    ],
    SE: [
      deck(eastSouthStart, 1 - arcSeat, [['V', 1, 0.55], ['V', 2, 0.45]], terrace, [0, 1], terracePlaces),
      deck(1 - arcSeat, 1, [['V', 3, 1]], terrace, [1, 0]),
    ],
    S: [deck(0, 1, [['V', 9, 10], ['V', 4, 30], ['V', 5, 29], ['V', 10, 11]], terrace)],
    SW: [
      deck(0, arcSeat, [['V', 6, 1]], terrace, [0, 1]),
      deck(arcSeat, westSouthEnd, [['B', 1, 0.45], ['B', 2, 0.55]], terrace, [1, 0], terracePlaces),
    ],
    NW: [
      deck(westNorthStart, 1 - arcSeat, [['B', 3, 0.58], ['B', 4, 0.42]], terrace, [0, 1], terracePlaces),
      deck(1 - arcSeat, 1, [['A', 2, 1]], terrace, [1, 0]),
    ],
  },
  dressing: {
    openAir: true, boxStand: '', videoCorners: [], ribbonSlots: [], signFaces: ['round', 'condensed'],
    sectorCameraBounds: { x: [-89, 89], z: [-54, 46] },
    dugoutSlot: 'N', ownFence: false,
    gates: [{ slot: 'S', s: 0.125 }, { slot: 'S', s: 0.5 }, { slot: 'S', s: 0.86 }],
    dugoutLength: 9.5, dugoutFrom: 4, dugoutSeats: { rows: 1, pitch: 0.77 },
    fourthOfficial: false,
    boardsOff: 10, boardsEnds: 9, boardsEndsHalf: 32, boardless: ['N'],
    turf: { x: 90, z: 55, outline: lawn },
    look: {
      aisle: '#a29e94', bareWalls: true, weathered: true, concrete: '#e6e3dc',
      boardBack: steel, trim: '#464648', club, screen: '#45464a',
      seats: { pad: club, back: club },
      shelter: { color: '#e4e6e3', opacity: 0.22, clear: true, frame: '#deded8' },
    },
  },
  soldOut: ['A-7', 'V-6'],
  paint: ({ blockId, blockPosition, row, rand }) => {
    const bank = banks[blockId]
    let white = blockId === 'A-10'
    if (bank) {
      const [letters, rows, p0, p1] = bank
      if (blockPosition >= p0 && blockPosition <= p1) {
        const pos = (blockPosition - p0) / (p1 - p0)
        const width = 25
        const col = Math.floor((pos - 0.04) * width / 0.92)
        const glyph = letters[Math.floor(col / 9)] as keyof typeof glyphs | undefined
        white = !glyph || glyphs[glyph][rows - row - 4]?.[col % 9] !== '#'
      }
    }
    const colours = white ? whiteSeats : darkSeats
    return colours[Math.floor(rand() * colours.length)]
  },
}
