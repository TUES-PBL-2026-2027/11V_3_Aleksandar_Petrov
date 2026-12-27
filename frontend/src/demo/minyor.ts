import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt, slotLength } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// +x the clubhouse end, -x the bare curve, -z Сектор А cut into the hill, +z Сектор Б; see memory/minyor.md
const shape: BowlShape = { a: 45, b: 8, r0: 42.5, centerZ: -2.7, bends: { NW: { x: -43, r0: 44.5 }, NE: { x: 39.2, r0: 43 } } }
const SEAT = 0.5
const AISLE = 0.9
const terrace: TierProfile = { d0: 1.9, apron: 1.9, h0: 1.5, fascia: 1.1, rows: 10, rowDepth: 1.07, rise: 0.42, aisle: AISLE, openBack: true }
const upper: TierProfile = { ...terrace, d0: 19.8, apron: 2.3, h0: 8.9, fascia: 1, rows: 4, rise: 0.4 }
const far: TierProfile = { ...terrace, d0: 2, apron: 2, h0: 1.3, rows: 7, rowDepth: 1.2, rise: 0.36 }
const curve: TierProfile = { ...terrace, d0: 2, apron: 2, h0: 1.4, rows: 8, rowDepth: 1.15, rise: 0.4 }

/** stairs on the straights, x of their middles */
export const MAIN_STAIRS = [-43, -22, -0.8, 19.2, 39.2]
export const FAR_STAIRS = [45, 24, 3.7, -18.2, -40.2]
/** where the terraces start, end and have stairs on the bends, as fractions of each */
export const TURNS = { nwEnd: 0.242, nwStair: 0.61, neStair: 0.345, neEnd: 0.6, seEnd: 0.533, seStair: 0.757, swSeats: 0.243, swStair: 0.61, swWall: 0.975 }
/** x range of the small terrace above Сектор А */
export const UPPER = { from: -10.4, to: 12.2 }
/** half axes of the clay track: the straight's end, the two curves, then the lawn's and the track's edges along z */
export const TRACK = {
  straight: 54, inner: { west: -78.5, east: 75.8, north: -37, south: 36.5 }, outer: { west: -86, east: 84, north: -48.5, south: 45 },
}

/** the oval between two straights, clockwise from the north-west */
export const oval = ({ west, east, north, south }: typeof TRACK.inner, steps = 24): [x: number, z: number][] => {
  const [mid, half] = [(north + south) / 2, (south - north) / 2]
  return [1, -1].flatMap((side) => Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const t = Math.PI * i / steps
    const reach = side > 0 ? east - TRACK.straight : -TRACK.straight - west
    return [side * (TRACK.straight + reach * Math.sin(t) ** 0.94), mid - side * half * Math.cos(t)]
  }))
}

const YELLOW = [0xf6c40f, 0xf2bd0a, 0xf9cb20]
const BLACK = [0x25262a, 0x2b2c30, 0x202125]

/** black letters, the second to the ninth row of a block from the top */
const LETTERS: Record<string, string[]> = {
  М: ['#####..............#####', '######............######', '###.###..........###.###', '###..###........###..###', '###...###......###...###', '###....###....###....###', '###.....########.....###', '###......######......###'],
  И: ['###...............######', '###.............###..###', '###...........###....###', '###.........###......###', '###.......###........###', '###.....###..........###', '###...###............###', '######...............###'],
  Н: ['###..................###', '###..................###', '###..................###', '########################', '########################', '###..................###', '###..................###', '###..................###'],
  Ь: ['###.....................', '###.....................', '########################', '########################', '###..................###', '###..................###', '########################', '########################'],
  О: ['########################', '########################', '###..................###', '###..................###', '###..................###', '###..................###', '########################', '########################'],
  Р: ['########################', '########################', '###..................###', '###..................###', '########################', '########################', '###.....................', '###.....................'],
}
/** crossed hammers in yellow seats, all ten rows from the top */
const HAMMERS = ['......#......#...', '....####...####..', '...####.....#####', '#######...#######', '...#..###.###..#.', '.......#####.....', '.......#####.....', '.......###.###...', '....###....###...', '....###......###.']

interface Picture { letter: string; from: number; yellow?: [number, number] }
/** letter, its first seat from the block's -x stair and the yellow seats round it when the rest of the block is black */
const PICTURES: Record<string, Picture> = {
  'A-2': { letter: 'М', from: 23, yellow: [11, 99] },
  'A-3': { letter: 'И', from: 7 },
  'A-4': { letter: 'Н', from: 7 },
  'A-5': { letter: 'Ь', from: 7 },
  'A-6': { letter: 'О', from: 7 },
  'A-7': { letter: 'Р', from: 12, yellow: [0, 46] },
}
/** first seat of the hammers, and the yellow seats at the block's outer end */
const CRESTS: Record<string, { from: number; yellow: (col: number, cols: number) => boolean }> = {
  'A-1': { from: 28, yellow: (col) => col < 5 },
  'A-8': { from: 11, yellow: (col, cols) => col === cols - 1 },
}

const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)
const deck = (tier: number, start: number, end: number, cut: Cut, rest: Partial<Deck> = {}): Deck =>
  ({ tier, start, end, cuts: [cut], priceFactor: 1, vomitories: false, ...rest })
const main = MAIN_STAIRS.slice(1).map((x, i) => deck(0, north(MAIN_STAIRS[i]), north(x), ['A', i + 3, 1]))
const opposite = FAR_STAIRS.slice(1).map((x, i) => deck(2, south(FAR_STAIRS[i]), south(x), ['B', i + 3, 1]))
/** how much of its slot each block with a picture takes up */
const SHARE: Record<string, number> = {
  'A-1': TURNS.nwStair - TURNS.nwEnd, 'A-2': 1 - TURNS.nwStair, 'A-7': TURNS.neStair, 'A-8': TURNS.neEnd - TURNS.neStair,
}
/** seat number from the block's -x stair, and how many the row has */
const column = (blockId: string, slot: SlotId, position: number, depth: number) => {
  const length = slotLength(shape, slot, depth) * SHARE[blockId]
  return [Math.floor((position * length - AISLE) / SEAT), Math.floor((length - 2 * AISLE) / SEAT)]
}

export const minyor: StadiumSpec = {
  id: 'minyor',
  name: '„Миньор“',
  city: 'Перник',
  club: clubs.minyor,
  seed: 1919,
  shape,
  // open all round: only the cameras read it
  roof: { inner: 5, outer: 19, hInner: 26, hOuter: 26 },
  tiers: [terrace, upper, far, curve],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 10 },
    { id: 'B', name: 'Сектор Б', price: 8 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'GUESTS', within: 'V', price: 5, guests: ['V-2', 'V-3'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [...main, deck(1, north(UPPER.from), north(UPPER.to), ['A', 9, 1], { ends: [0, 0] })],
    NE: [deck(0, 0, TURNS.neStair, ['A', 7, 1]), deck(0, TURNS.neStair, TURNS.neEnd, ['A', 8, 1])],
    SE: [deck(2, TURNS.seEnd, TURNS.seStair, ['B', 1, 1]), deck(2, TURNS.seStair, 1, ['B', 2, 1])],
    // no stair where Б-7 runs on into the bend as Б-8
    S: [...opposite, deck(2, south(FAR_STAIRS[4]), 1, ['B', 7, 1], { ends: [undefined, 0] })],
    SW: [
      deck(2, 0, TURNS.swSeats, ['B', 8, 1], { ends: [0, undefined] }),
      deck(3, TURNS.swSeats, TURNS.swStair, ['V', 1, 1], { standingCapacity: 420 }),
      deck(3, TURNS.swStair, TURNS.swWall, ['V', 2, 1], { standingCapacity: 420 }),
      deck(0, TURNS.swWall, 1, ['V', 3, 1], { standingCapacity: 30, ends: [undefined, 0] }),
    ],
    W: [deck(0, 0, 1, ['V', 4, 1], { standingCapacity: 380, ends: [0, 0] })],
    NW: [
      deck(0, 0, TURNS.nwEnd, ['V', 5, 1], { standingCapacity: 420, ends: [0, undefined] }),
      deck(0, TURNS.nwEnd, TURNS.nwStair, ['A', 1, 1]),
      deck(0, TURNS.nwStair, 1, ['A', 2, 1]),
    ],
  },
  dressing: {
    sectorCameraBounds: { x: [-84, 84], z: [-51, 46] },
    // the arched shelters, the fences and the banners are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], gates: [], signFaces: ['plain'],
    boardsEnds: 4.5, boardsEndsHalf: 9, boardless: ['N', 'S'],
    turf: { x: -TRACK.inner.west, z: -TRACK.inner.north, outline: oval(TRACK.inner) },
    look: {
      aisle: '#8f8b84', bareWalls: true, weathered: false, concrete: '#d3cec2', boardBack: '#1d1d20', trim: '#2c2e31', club: '#f2bf12', screen: '#1d1d20',
      seats: { pad: '#f2bf12', back: '#1d1d20' },
      shelter: { color: '#1d1d20', opacity: 1 },
    },
  },
  soldOut: ['A-8', 'B-2'],
  paint: ({ stand, blockId, slot, row, blockPosition, depth, along, rand }) => {
    const pick = (yellow: boolean) => (yellow ? YELLOW : BLACK)[Math.floor(rand() * 3)]
    // pairs of yellow and black: stripes in Сектор Б, a chequer on the small terrace
    if (stand === 'B') return pick(Math.floor(along / SEAT / 2) % 2 === 0)
    if (blockId === 'A-9') return pick((Math.floor((along + 50) / SEAT / 2) + row) % 2 === 0)
    const crest = CRESTS[blockId]
    if (crest) {
      const [col, cols] = column(blockId, slot, blockPosition, depth)
      return pick(HAMMERS[terrace.rows - row][col - crest.from] === '#' || crest.yellow(col, cols))
    }
    const picture = PICTURES[blockId]
    if (!picture) return pick(true)
    const [start, end] = [MAIN_STAIRS[Number(blockId.slice(2)) - 3], MAIN_STAIRS[Number(blockId.slice(2)) - 2]]
    const col = blockId in SHARE ? column(blockId, slot, blockPosition, depth)[0] : Math.floor((blockPosition * (end - start) - AISLE) / SEAT)
    const [from, to] = picture.yellow ?? [0, 99]
    return pick(col >= from && col < to && LETTERS[picture.letter][terrace.rows - row - 1]?.[col - picture.from] !== '#')
  },
}
