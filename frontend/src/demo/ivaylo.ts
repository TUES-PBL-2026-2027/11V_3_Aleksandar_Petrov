import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { slotAt } from '../stadium/geometry'
import type { BowlShape, SlotId, TierProfile } from '../stadium/types'

// terraces round a running track under the longest canopy in Bulgaria, after the club's block plan, the satellite and photos, see memory/ivaylo.md
export const RING = 51.7
/** the bends turn round (±a, centerZ) */
const shape: BowlShape = { a: 40.7, b: 0, r0: RING, centerZ: -1.8 }
const A = shape.a
const SEAT = 0.545
const north = (x: number) => slotAt(shape, 'N', x)
const south = (x: number) => slotAt(shape, 'S', -x)

/** the front wall runs 2.6 m before the front row of the main stand */
export const WALL = RING - 2.6
const CONCRETE = '#c3bfb4'
const lower: TierProfile = { d0: 0, apron: 2.6, h0: 2.1, fascia: 2.1, rows: 14, rowDepth: 0.74, rise: 0.285, aisle: 1.05, openBack: true }
/** the white battlements stand over the way out: only the last six rows */
const castle: TierProfile = { ...lower, d0: 8 * lower.rowDepth, apron: 0, h0: lower.h0 + 8 * lower.rise, fascia: 0.5, rows: 6 }
const upper: TierProfile = { ...lower, d0: 12.2, apron: 1.4, h0: 6.4, fascia: 0.6, rows: 14, rowDepth: 0.8, rise: 0.4 }
/** the central box: one row in front of its parapet and three behind */
const vipFront: TierProfile = { ...upper, rows: 1 }
const vip: TierProfile = { ...upper, d0: 14.2, apron: 0.9, h0: 7.7, fascia: 1.2, rows: 3, rowDepth: 1, rise: 0.35 }
/** purple planks on old concrete round the track */
const far: TierProfile = { d0: -1.2, apron: 1.4, h0: 1.3, fascia: 1.3, rows: 10, rowDepth: 0.62, rise: 0.36, aisle: 0.6, openBack: true }
const west: TierProfile = { ...far, d0: -0.6, apron: 2, rows: 12, rowDepth: 0.85, aisle: 0.7 }
const southEast: TierProfile = { ...far, d0: -1.4, apron: 1.2, rows: 11, rowDepth: 0.64, rise: 0.3 }
const northEast: TierProfile = { ...far, d0: 0.4, apron: 1.6, rows: 15, rowDepth: 0.82, rise: 0.37 }
export const TIERS = { lower, castle, upper, vipFront, vip, far, west, southEast, northEast }

/** along x: stairs of the main stand's lower half, the way out under the battlements between the two in the middle */
export const LOWER_STAIRS = [-A, -13.9, -4.05, 5.75, 15.95, A] as const
/** width of the stair beside the first letter */
const FIRST_STAIR = 2.6
/** ends of the upper half on both sides of the central box, and the stairs through the middle of blocks 2 and 3 */
export const UPPER = { box: [-5.6, 7.1], stairs: [-14.9, 16.3], stairHalf: 0.95 } as const
/** the main stand ends this many degrees round each bend */
export const MAIN_END = 28
/**
 * white entrance boxes in the upper half, over its three lowest rows: 2 and 3 between blocks, 1 and 4 at the ends.
 * 2 and 3 as x of their inner side and degrees round the bend of the outer one, 1 and 4 in degrees
 */
export const EXITS = { inner: [-39.3, 41], outer: 6, ends: 23, overRows: 3 } as const
/** the sprint straight runs on here, so the front wall of block 9 stays straight and cuts its lowest rows */
export const SPRINT = { wall: -51, front: -53, end: 72.5 } as const
/** degrees of the front limit in a row of block 9 */
const sprintAngle = (radius: number) => Math.acos(Math.min(1, (shape.centerZ! - SPRINT.front) / radius)) * 180 / Math.PI
const sprintInset = Array.from({ length: 10 }, (_, r) => r).flatMap((r) => {
  const metres = (MAIN_END - sprintAngle(RING + r * lower.rowDepth)) * RING * Math.PI / 180
  return metres > 0.4 ? [metres] : []
})

/** block edges in degrees clockwise, 0 at +x, round the bend's own middle; the stairs stand on the inner ones */
export const CURVES = { northEast: [-50.7, -24.5, -4.3], southEast: [8, 18.3, 69.6], southWest: [97, 124.5], west: [144, 187.5, 213.5, 242] } as const
/** along x: the south blocks between the passages; the video board hangs in the second passage */
export const FAR_BLOCKS = [[-39.9, -11.1], [-3.6, 24.7], [31, A]] as const
export const BOARD = { x: -7.3, z: 54.6, y: 5.6, width: 5.1, height: 3.9 } as const
/** the canopy in metres behind the front row, with the heights of its underside, and the rooms behind it up to `back` */
export const ROOF = { d: [10.8, 26.1], under: [17.4, 14.6], back: 34.6, end: [28.3, 30.5] } as const
/** lamps of the four lattice masts, and their feet */
export const MASTS = { lamps: 58, feet: [[-83, -85.5], [79, -81.5], [76, 72], [-88, 87]] as const, ground: [10, 8, 0, 0] } as const

/** the kerb inside the track: its bends turn round (±x, z), and the lawn inside it between two straight ends */
export const KERB = { x: 42, z: -0.2, r: 35.8 } as const
export const LAWN = [-55.3, 71.2] as const
const lawnEdge = (x: number) => Math.sqrt(KERB.r ** 2 - Math.max(0, Math.abs(x) - KERB.x) ** 2)
const lawn = ((xs) => [...xs.map((x): [number, number] => [x, KERB.z - lawnEdge(x)]), ...xs.reverse().map((x): [number, number] => [x, KERB.z + lawnEdge(x)])])(
  [LAWN[0], -52, -49, -46, -42, 42, 46, 50, 54, 58, 62, 65, 68, 70, LAWN[1]])

const PURPLE = 0x6a4fc4
const WHITE = 0xf3f3f5
const worn = (colour: number, rand: () => number) => {
  const f = 0.93 + rand() * 0.1
  return [16, 8, 0].reduce((c, bit) => c | Math.min(255, Math.round((colour >> bit & 255) * f)) << bit, 0)
}

const WORD: [column: number, rows: string[]][] = [
  [4, ['######', '######', '##....', '##....', '#####.', '#####.', '##....', '##....', '######', '######']],
  [12, ['########', '########', ...Array<string>(8).fill('...##...')]],
  [22, ['####....', '####....', '..##....', '..##....', '..#####.', '..######', '..##..##', '..##..##', '..######', '..#####.']],
  [32, ['#####.', '######', '##..##', '##..##', '######', '#####.', '##....', '##....', '##....', '##....']],
]
/** white seats counted on a straight photo: each glyph with its first column in a block of `seats`, and the columns that are white all the way */
const LETTERS: Record<string, { seats: number; white: number[]; glyphs: [column: number, rows: string[]][] }> = {
  'A-6': { seats: 42, white: [0, 41], glyphs: WORD },
  'A-8': { seats: 42, white: [0, 41], glyphs: WORD },
  'A-7': { seats: 14, white: [0], glyphs: [
    [2, ['..##', '.###', '####', ...Array<string>(7).fill('..##')]],
    [8, ['.###.', '#####', '##.##', '##.##', '#####', '.####', '...##', '...##', '#####', '####.']],
  ] },
  'C-7': { seats: 14, white: [13], glyphs: [
    [1, ['.###.', '#####', '##.##', '...##', '...##', '..##.', '.##..', '##...', '#####', '#####']],
    [7, ['##.##', '##.##', '##.##', '##.##', '#####', '#####', ...Array<string>(4).fill('...##')]],
  ] },
}
/** purple rows below the letters */
const UNDER = 2
/** the battlements of Tsarevets over the way out, from the top */
const CASTLE = ['#.#..#..#..#.#', '###..####..###', '###..####..###', '.############.', '..##########..', '..............']

const START: Partial<Record<SlotId, number>> = { NE: -90, SE: 0, SW: 90, NW: 180 }
/** a run of blocks between edges given in degrees; it may run on over the end of its slot */
const turn = (slot: SlotId, tier: number, edges: readonly number[], blocks: [stand: string, label: number][], rest: Partial<Deck> = {}): Deck => {
  const s = (deg: number) => (deg - START[slot]!) / 90
  return {
    tier, start: s(edges[0]), end: s(edges[edges.length - 1]), priceFactor: 1, vomitories: false,
    cuts: blocks.map(([stand, label], i): Cut => [stand, label, edges[i + 1] - edges[i]]), ...rest,
  }
}
const straight = (tier: number, start: number, end: number, cuts: Cut[], rest: Partial<Deck> = {}): Deck =>
  ({ tier, start, end, cuts, priceFactor: 1, vomitories: false, ...rest })
/** standing places on benches and bare steps: half a metre each */
const places = (metres: number, { rows }: TierProfile) => Math.round(metres * rows / 0.5)
const arc = (from: number, to: number, t: TierProfile) => places((to - from) * Math.PI / 180 * (RING + t.d0 + t.rows * t.rowDepth / 2), t)
const { northEast: NE, southEast: SE, southWest: SW, west: W } = CURVES
const L = LOWER_STAIRS
const bench = (from: number, to: number, label: number) =>
  straight(5, south(to), south(from), [['V', label, 1]], { standingCapacity: places(to - from, far) })

export const ivaylo: StadiumSpec = {
  id: 'ivaylo',
  name: '„Ивайло“',
  city: 'Велико Търново',
  logo: '/assets/logos/etar.png',
  seed: 1958,
  shape,
  // the canopy is the stadium's own scenery: only the cameras read this one
  roof: { inner: ROOF.d[0], outer: ROOF.back, hInner: ROOF.under[0], hOuter: ROOF.under[1] },
  tiers: [lower, castle, upper, vipFront, vip, far, west, southEast, northEast],
  seatWidth: SEAT,
  numberFromFirstSeat: true,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'C', name: 'Сектор А, център', price: 8 },
    { id: 'VIP', name: 'ВИП', price: 25 },
    { id: 'B', name: 'Сектор Б', price: 5 },
    { id: 'V', name: 'Сектор В', price: 5 },
    { id: 'G', name: 'Сектор Г', price: 5 },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    NW: [
      turn('NW', 0, [270 - MAIN_END, 270], [['A', 5]], { standingCapacity: arc(0, MAIN_END, lower), ends: [undefined, 0] }),
      turn('NW', 2, [270 - EXITS.ends, 270 - EXITS.outer], [['A', 1]], { standingCapacity: arc(EXITS.outer, EXITS.ends, upper) }),
      turn('NW', 6, W.slice(2), [['G', 3]], { standingCapacity: arc(W[2], W[3], west) }),
    ],
    N: [
      straight(0, 0, north(L[1]), [['A', 6, 1]], { ends: [FIRST_STAIR, undefined] }),
      straight(0, north(L[1]), north(L[2]), [['A', 7, 1]]),
      straight(1, north(L[2]), north(L[3]), [['C', 1, 1]]),
      straight(0, north(L[3]), 1, [['C', 7, L[4] - L[3]], ['A', 8, L[5] - L[4]]], { ends: [undefined, 0.35] }),
      straight(2, 0, north(UPPER.box[0]), [['A', 2, 1]], { ends: [0, 0] }),
      straight(2, north(UPPER.box[1]), 1, [['A', 3, 1]], { ends: [0, 0.2] }),
      straight(3, north(UPPER.box[0] + 1.2), north(UPPER.box[1] - 1.2), [['VIP', 1, 1]], { ends: [0, 0] }),
      straight(4, north(UPPER.box[0] + 1.2), north(UPPER.box[1] - 1.2), [['VIP', 2, 1]], { ends: [0, 0] }),
    ],
    NE: [
      turn('NE', 0, [-90, MAIN_END - 90], [['A', 9]], { ends: [0.35, 0], endInset: sprintInset, insetAt: 'end', profile: { ...lower, apron: SPRINT.front - shape.centerZ! + RING } }),
      turn('NE', 2, [EXITS.outer - 92, EXITS.ends - 90], [['A', 4]]),
      turn('NE', 8, NE, [['B', 1], ['B', 2]], { standingCapacity: arc(NE[0], NE[2], northEast) }),
    ],
    SE: [
      turn('SE', 7, SE, [['B', 3], ['B', 4]], { standingCapacity: arc(SE[0], SE[2], southEast) }),
      turn('SE', 5, [SE[2], 90], [['V', 5]], { standingCapacity: arc(SE[2], 90, far), ends: [undefined, 0] }),
    ],
    S: [
      straight(5, 0, south(FAR_BLOCKS[2][0]), [['V', 4, 1]], { standingCapacity: places(A - FAR_BLOCKS[2][0], far), ends: [0, undefined] }),
      bench(...FAR_BLOCKS[1], 3), bench(...FAR_BLOCKS[0], 2),
    ],
    SW: [
      turn('SW', 5, SW, [['V', 1]], { standingCapacity: arc(SW[0], SW[1], far) }),
      turn('SW', 6, W.slice(0, 3), [['G', 1], ['G', 2]], { standingCapacity: arc(W[0], W[2], west) }),
    ],
  },
  dressing: {
    sectorCameraBounds: { x: [-86, 86], z: [-62, 45] },
    // fences, shelters, the tunnel and the board are the stadium's own scenery
    openAir: true, ownFence: true, boxStand: '', videoCorners: [], ribbonSlots: [], awayBlocks: [], gates: [],
    boardless: ['N', 'E', 'S', 'W'],
    turf: { x: LAWN[1], z: 36.2, outline: lawn },
    look: {
      aisle: '#c2bba3', bareWalls: true, weathered: false, concrete: CONCRETE, trim: '#6a55b0', club: '#5b3fa8', screen: '#35217a',
      seats: { pad: '#5b3fa8', back: '#4a3290' }, shelter: { color: '#d8d6e0', opacity: 0.55 },
    },
    homeKit: { shirt: '#5b3fb5', shorts: '#5b3fb5', socks: '#5b3fb5' },
  },
  soldOut: ['A-9', 'V-2'],
  omitSeat: ({ blockId, slot, row, along, depth }) => {
    const inUpper = Math.abs(along - (blockId === 'A-2' ? UPPER.stairs[0] : UPPER.stairs[1])) < UPPER.stairHalf + SEAT / 2
    if (blockId === 'A-2') return inUpper || (row > EXITS.overRows && along < EXITS.inner[0] + SEAT / 2)
    if (blockId === 'A-3') return inUpper
    if (blockId === 'C-1') return row === 1 && along > L[2] + 1.05 + 2 * SEAT && along < L[3] - 1.05 - 2 * SEAT
    if (blockId.startsWith('VIP')) return Math.abs(along - (UPPER.box[0] + UPPER.box[1]) / 2) < SEAT
    if (slot !== 'NE') return false
    // degrees round the bend from the end of the straight
    const deg = 45 + along / (RING + depth) * 180 / Math.PI
    if (blockId === 'A-4') return row > EXITS.overRows && deg < EXITS.outer
    return blockId === 'A-9' && deg > sprintAngle(RING + (row - 1) * lower.rowDepth) - 0.3 && row <= sprintInset.length
  },
  paint: ({ blockId, row, blockPosition, along, rand }) => {
    const middle = (UPPER.box[0] + UPPER.box[1]) / 2
    // the ends of the rows on both sides of the box's own stair are white
    if (blockId.startsWith('VIP')) return worn(Math.abs(along - middle) < SEAT * 2 || Math.abs(along - middle) > SEAT * 8 ? WHITE : PURPLE, rand)
    if (blockId === 'C-1') {
      const column = Math.floor((along - (L[2] + L[3]) / 2) / SEAT + CASTLE[0].length / 2)
      return worn(CASTLE[castle.rows - row]?.[column] === '#' ? WHITE : PURPLE, rand)
    }
    const word = LETTERS[blockId]
    if (word) {
      const [from, to, left, right] = { 'A-6': [L[0], L[1], FIRST_STAIR, 1.05], 'A-7': [L[1], L[2], 1.05, 1.05], 'C-7': [L[3], L[4], 1.05, 1.05], 'A-8': [L[4], L[5], 1.05, 0.35] }[blockId]!
      const x = blockPosition * (to - from)
      const column = Math.floor((x - (left + (to - from) - right) / 2) / SEAT + word.seats / 2 + 0.01)
      if (word.white.includes(column) || word.glyphs.some(([first, rows]) => rows[rows.length - (row - UNDER)]?.[column - first] === '#')) return worn(WHITE, rand)
    }
    return worn(PURPLE, rand)
  },
}
