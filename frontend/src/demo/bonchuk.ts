import type { Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// an oval of old concrete round a red track, a white main stand and nine seated blocks opposite that say МАРЕК, after the satellite and photos up to 2026, see memory/bonchuk.md
/** every bend's own circle: it turns round (x, z) and its low front wall is r away from that */
export const BENDS = {
  NW: { x: -47, z: -10.5, r0: 40.5 }, NE: { x: 46, z: -9, r0: 42 }, SE: { x: 43.5, z: 0, r0: 46 }, SW: { x: -39.5, z: -2.5, r0: 48.5 },
} as const
/** the front walls of the two straights */
export const WALL = { main: -51, far: 46 } as const
const shape: BowlShape = { a: 47, b: 0, r0: 48.5, centerZ: -2.5, bends: BENDS }
export const north = (x: number) => slotAt(shape, 'N', x)
export const south = (x: number) => slotAt(shape, 'S', -x)

const SEAT = 0.87
const YELLOW = '#ffdc1e'
/** four bare steps, then five rows of seats */
const main: TierProfile = { d0: 1, apron: 0.6, h0: 0.75, fascia: 0.75, rows: 9, rowDepth: 0.95, rise: 0.4, aisle: 0.9, seat: 0.82, aislePaint: YELLOW, openBack: true }
/** the low bend beside the main stand and the steps on its other side */
const side: TierProfile = { d0: 0.9, apron: 0.6, h0: 1, fascia: 1, rows: 10, rowDepth: 0.86, rise: 0.3, aisle: 0.7, openBack: true }
const bare: TierProfile = { ...side, rows: 12 }
/** opposite, the rows start behind a walk 3.6 m wide */
const far: TierProfile = { d0: 4.4, apron: 0.8, h0: 1.9, fascia: 0.9, rows: 13, rowDepth: 0.86, rise: 0.33, aisle: 0.8, aislePaint: YELLOW, openBack: true, stagger: true }
const long: TierProfile = { ...far, seat: 0.7 }
const steps: TierProfile = { ...far, aislePaint: undefined }
const deep: TierProfile = { ...steps, rows: 17, rise: 0.26 }
export const TIERS = { main, side, bare, far, long, steps, deep }

/** the main stand along x: its two ends and the middles of the yellow stairs inside it */
export const MAIN = { ends: [-27.1, 27.1], stairs: [-7.8, 7.8] } as const
/** the blocks beside it on the straight, out to where the bends go on */
export const BESIDE = { left: [-43.7, -30], right: [29.5, 46] } as const
/** the yellow stairs of the far stand along x, from its +x side */
export const STAIRS = [46.5, 32.5, 18.6, 6.4, -7.5, -19.7, -33.6, -47.5] as const
/** degrees clockwise from +x round each bend's own middle: where the blocks start and end; the gaps at 0 and 180 are the two gates */
export const CURVES = {
  NW: [171.6, 192.9, 212.5, 233.5, 254.1, 274],
  NE: [-90, 4.5],
  SE: [5.5, 63.6, 86.6],
  SW: [98.7, 113.6, 129, 150, 174.5],
} as const
/** the lawn inside the red track: half circles round (x, z), and how wide the track is */
export const LAWN = { left: -42, right: 43, z: 0.2, r: 36.8, track: 6 } as const
const lawn = [LAWN.right, LAWN.left].flatMap((x, side) => Array.from({ length: 33 }, (_, i): [number, number] => {
  const t = (i / 32 - 0.5 + side) * Math.PI
  return [x + LAWN.r * Math.cos(t), LAWN.z + LAWN.r * Math.sin(t)]
}))

const RED = 0xe2162a
const WHITE = 0xeff1f1
const BLUE = 0x212a78
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

/** the five lowest rows of the far stand, counted seat by seat on photos, highest first: # red, o white */
const PICTURES: Record<string, string[]> = {
  'B-2': ['', '.....ooooo....', '.....oooo.....', '.....ooo......', '.....##.......'],
  'B-3': ['...###...###..', '...####.####..', '...#########..', '...###.#.###..', '...###...###..'],
  'B-4': ['.....###....', '....#####...', '...##...##..', '..#########.', '..###...###.'],
  'B-5': ['....######....', '....###..#....', '....######....', '....###.......', '....###.......'],
  'B-6': ['...######...', '...###......', '...#####....', '...###......', '...######...'],
  'B-7': ['...###..##....', '...###.##.....', '...#####......', '...###.##.....', '...###..##....'],
  'B-8': ['', '......ooooo...', '.......oooo...', '........ooo...', '.........##...'],
}
/** the bend beside the main stand, block by block */
const SIDES: Record<string, number> = { 'V-2': BLUE, 'V-3': WHITE, 'V-4': WHITE, 'V-5': BLUE, 'V-6': WHITE, 'A-1': BLUE, 'A-2': RED, 'A-3': WHITE, 'A-4': BLUE, 'A-5': RED, 'B-10': RED, 'B-11': WHITE }
/** rows with seats where a block has bare steps too */
const SEATED: Record<string, [from: number, to: number]> = {
  'V-2': [1, 10], 'V-3': [2, 10], 'V-4': [2, 10], 'V-5': [2, 10], 'V-6': [4, 10], 'A-1': [4, 10], 'A-2': [5, 9], 'A-3': [5, 9], 'A-4': [5, 9], 'A-5': [9, 11],
  'B-10': [13, 15], 'B-11': [13, 15],
}

const START: Partial<Record<SlotId, number>> = { NE: -90, SE: 0, SW: 90, NW: 180 }
type Ends = Deck['ends']
const deck = (tier: number, start: number, end: number, stand: string, label: number, ends?: Ends, rest: Partial<Deck> = {}): Deck =>
  ({ tier, start, end, cuts: [[stand, label, 1]], ends, priceFactor: 1, vomitories: false, ...rest })
/** one block between two angles; it may run on over the end of its slot */
const turn = (slot: keyof typeof BENDS, tier: number, from: number, to: number, stand: string, label: number, ends?: Ends, rest: Partial<Deck> = {}) =>
  deck(tier, (from - START[slot]!) / 90, (to - START[slot]!) / 90, stand, label, ends, rest)
/** bare steps: half a metre a place */
const stand = (slot: keyof typeof BENDS, tier: number, t: TierProfile, from: number, to: number, label: number, id = 'G') =>
  turn(slot, tier, from, to, id, label, [0.3, 0.3], { standingCapacity: Math.round((to - from) * Math.PI / 180 * (BENDS[slot].r0 + t.d0 + t.rows * t.rowDepth / 2) * t.rows / 0.5) })
const { NW, NE, SE, SW } = CURVES
const inMain = (from: number, to: number, label: number, ends?: Ends) => deck(0, north(from), north(to), 'A', label, ends)

export const bonchuk: StadiumSpec = {
  id: 'bonchuk',
  name: '„Бончук“',
  city: 'Дупница',
  club: clubs.marek,
  seed: 1915,
  shape,
  // the cameras read the roofs of the main stand here
  roof: { inner: 56, outer: 70, hInner: 11, hOuter: 10 },
  tiers: Object.values(TIERS),
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 7 },
    { id: 'B', name: '„Слънчев бряг“', price: 7 },
    { id: 'V', name: 'Сектор В', price: 7 },
    { id: 'G', name: 'Сектор Г', price: 7 },
    { id: 'GUESTS', within: 'G', price: 7, guests: ['G-1', 'G-2'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: NW.slice(1).map((to, i) => turn('NW', 1, NW[i], to, 'V', i + 2, [i ? undefined : 0.2, i < 4 ? undefined : 0.35])),
    N: [
      deck(1, north(BESIDE.left[0]), north(BESIDE.left[1]), 'A', 1, [0.35, 0.2]),
      inMain(MAIN.ends[0], MAIN.stairs[0], 2, [1.7, undefined]),
      inMain(MAIN.stairs[0], MAIN.stairs[1], 3),
      inMain(MAIN.stairs[1], MAIN.ends[1], 4, [undefined, 1.7]),
      deck(2, north(BESIDE.right[0]), north(BESIDE.right[1]), 'A', 5, [1.2, 0.3]),
    ],
    NE: [stand('NE', 2, bare, NE[0], -45, 1), stand('NE', 2, bare, -45, NE[1], 2)],
    SE: [stand('SE', 5, steps, SE[0], 34, 3), stand('SE', 5, steps, 34, SE[1], 4), turn('SE', 3, SE[1], SE[2], 'B', 1)],
    S: STAIRS.slice(1).map((x, i) => deck(3, south(STAIRS[i]), south(x), 'B', i + 2)),
    SW: [
      turn('SW', 4, SW[0], SW[1], 'B', 9),
      turn('SW', 6, SW[1], SW[2], 'B', 10, [1, 0.5]),
      turn('SW', 6, SW[2], SW[3], 'B', 11, [0.5, 0.5]),
      stand('SW', 6, deep, SW[3], SW[4], 1, 'V'),
    ],
  },
  dressing: {
    // fences, shelters, boards and the video screen are the stadium's own scenery
    sectorCameraBounds: { x: [-92, 92], z: [-50, 46] },
    openAir: true, ownFence: true, signFaces: ['plain', 'condensed', 'serif'], boxStand: '', videoCorners: [], ribbonSlots: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: LAWN.right + LAWN.r, z: LAWN.r + 0.2, outline: lawn },
    look: {
      aisle: '#8d877b', bareWalls: true, weathered: false, concrete: '#fbf8ef', trim: '#20368f', club: '#20368f', screen: '#1a2a6b',
      seats: { pad: '#1f3a9c', back: '#1a2f7d' }, shelter: { color: '#20307f', opacity: 1 },
    },
  },
  soldOut: ['B-9', 'V-4'],
  omitSeat: ({ blockId, row }) => blockId in SEATED && (row < SEATED[blockId][0] || row > SEATED[blockId][1]),
  paint: ({ stand: id, blockId, row, blockPosition, rand }) => {
    if (id !== 'B' || SIDES[blockId]) return worn(SIDES[blockId] ?? BLUE, rand)
    if (row > 10) return worn(RED, rand)
    if (row > 7) return worn(WHITE, rand)
    const line = PICTURES[blockId]?.[5 - row]
    if (!line) return worn(BLUE, rand)
    // the seats are centred between the stairs, so a seat's place in the row follows from the middle
    const i = Number(blockId.slice(2)) - 2
    const mark = line[Math.floor((blockPosition - 0.5) * (STAIRS[i] - STAIRS[i + 1]) / SEAT + line.length / 2)]
    return worn(mark === '#' ? RED : mark === 'o' ? WHITE : BLUE, rand)
  },
}
