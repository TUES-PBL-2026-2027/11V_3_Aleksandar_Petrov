import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import { inVomitory, slotLength } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { clubs } from './clubs'

const open = { d0: 0, h0: 0.75, rows: 42, rowDepth: 0.84, rise: 0.36, fascia: 0.75 }
const lower = { ...open, rows: 19 }
const upper = { d0: 18.5, h0: 8.6, rows: 18, rowDepth: 0.92, rise: 0.39, fascia: 1.2 }
const vipStart = 0.2
const centreStart = 0.4
const centreEnd = 1 - centreStart
const vipEnd = 1 - vipStart
const terrace = (cuts: Cut[], vomitories: number[]): Deck[] => [{ tier: 0, priceFactor: 1, cuts, vomitories }]

// traced seat by seat from gh-14, one column per seat, row 37 first; orthophoto crops establish each panel's facing.
const lion = [
  '............................................',
  '................#######.....................',
  '...............##########...................',
  '.............##############.......####......',
  '....####...################......#####......',
  '.......##.################.......#####......',
  '......##..##################...#####........',
  '......##...########################.........',
  '.....###...#######################..####....',
  '.....###...####################....#####....',
  '.....##....###################.....######...',
  '.....##.....###########################.....',
  '.....##......#########################......',
  '.....##.......####################..........',
  '....###.......#############.................',
  '....###.......###########...................',
  '.....###......##########....................',
  '.......###...###########....................',
  '........################.#####..............',
  '............##################..............',
  '............####################............',
  '...........########..############...........',
  '..........#########.....#########...........',
  '.........#######..........########..........',
  '.........#######.............#########......',
  '.........########.............##########....',
  '........##########.............##########...',
  '........#########...........................',
]
// each corner lion is centred inside the turquoise of its own corner block, facing towards the nearest straight stand
const lionFacing = new Map([
  ['B-17', 1], ['B-26', -1], ['G-35', 1], ['G-44', -1],
])
const trackCut = { block: 'G-44', from: 0, step: 0.15 }

const BLUE = 0x2a5cc0
const TEAL = 0x45b8ae
const GOLD = 0xeab62c

/** the seats along both sides of every aisle and round every entrance are blue */
function besideAisle(slot: SlotId, blockId: string, position: number, row: number, depth: number) {
  const deck = vasilLevski.ring[slot]?.[0]
  const index = deck?.cuts.findIndex(([stand, label]) => `${stand}-${label}` === blockId) ?? -1
  if (!deck || index < 0) return false
  const length = slotLength(vasilLevski.shape, slot, depth) / deck.cuts.length
  return [position, 1 - position].some((p, end) => {
    const vomitory = Array.isArray(deck.vomitories) && deck.vomitories.includes(index + end)
    return p * length < 1.6 || (vomitory && inVomitory(open, row - 1, p * length - 1, vasilLevski.seatWidth))
  })
}

export const vasilLevski: StadiumSpec = {
  id: 'vasil-levski',
  name: '„Васил Левски“',
  city: 'София',
  seed: 1953,
  shape: { a: 38, b: 0, r0: 54 },
  roof: { inner: 15.3, outer: 39.9, hInner: 20.5, hOuter: 23.5 },
  tiers: [open, lower, upper],
  seatWidth: 0.497,
  stands: [
    { id: 'A', name: 'Сектор А', price: 15 },
    { id: 'VIP', within: 'A', price: 15 },
    { id: 'B', name: 'Сектор Б', price: 10 },
    { id: 'V', name: 'Сектор В', price: 15 },
    { id: 'G', name: 'Сектор Г', price: 10 },
    { id: 'GUESTS', within: 'A', price: 15, guests: ['A-10', 'A-14', 'A-13', 'A-12', 'A-11', 'A-8', 'A-9', 'A-15'] },
  ],
  // what septemvri charged against levski on 2026-11-29: sector a 15, the vip lodge 50
  ticketPrice: (stand, label, base) => stand === 'VIP' && label === 2 ? 50 : base,
  ring: {
    N: [
      { tier: 1, priceFactor: 1, vomitories: [2], cuts: [['A', 14, vipStart], ['A', 13, 0.5 - vipStart], ['A', 12, 0.5 - vipStart], ['A', 11, vipStart]] },
      { tier: 2, end: vipStart, priceFactor: 1, cuts: [['A', 8, 1]] },
      { tier: 2, start: vipStart, end: centreStart, priceFactor: 1, vomitories: false, cuts: [['VIP', 3, 1, true]] },
      { tier: 2, start: centreStart, end: centreEnd, priceFactor: 1, vomitories: false, cuts: [['VIP', 2, 1, true]] },
      { tier: 2, start: centreEnd, end: vipEnd, priceFactor: 1, vomitories: false, cuts: [['VIP', 1, 1, true]] },
      { tier: 2, start: vipEnd, priceFactor: 1, cuts: [['A', 9, 1]] },
    ],
    NE: terrace([['A', 10, 1], ['G', 44, 1], ['G', 42, 1], ['G', 40, 1]], [1, 2, 3]),
    SE: terrace([['G', 38, 1], ['G', 36, 1], ['G', 35, 1], ['V', 32, 1]], [1, 2, 3]),
    S: terrace([['V', 31, 1], ['V', 30, 1]], [0, 1]),
    SW: terrace([['V', 29, 1], ['B', 26, 1], ['B', 24, 1], ['B', 22, 1]], [0, 1, 2, 3]),
    NW: terrace([['B', 20, 1], ['B', 18, 1], ['B', 17, 1], ['A', 15, 1]], [1, 2, 3]),
  },
  soldOut: ['B-22', 'G-40'],
  club: clubs.septemvri,
  dressing: {
    openAir: true,
    signFaces: ['round', 'serif'],
    boxStand: 'A',
    tunnelSlot: 'N',
    ribbonSlots: [],
    videoCorners: ['W'],
    gates: [
      { slot: 'NE', s: 0.5 }, { slot: 'SE', s: 0.5 },
      { slot: 'SW', s: 0.5 }, { slot: 'NW', s: 0.5 },
    ],
   
    dugoutLength: 7.5,
    trackCut,
  },
  omitSeat: ({ slot, blockId, blockPosition, along, row, depth }) =>
    (slot === 'N' && depth < 4.2 && Math.abs(along) < 2.2)
    || (slot === 'S' && row <= 12 && Math.abs(along) < 7)
    || (blockId === trackCut.block && row <= 3 && blockPosition >= trackCut.from && blockPosition < trackCut.from + trackCut.step * (4 - row)),
  paint: ({ stand, slot, blockId, blockPosition, row, depth }) => {
    const facing = lionFacing.get(blockId)
    const stripe = lion[37 - row]
    if (facing && stripe) {
      const position = 0.5 + facing * (blockPosition - 0.5) / 0.76
      if (stripe[Math.floor(position * stripe.length)] === '#') return GOLD
    }
    return stand === 'A' || row <= 6 || row >= 41 || besideAisle(slot, blockId, blockPosition, row, depth) ? BLUE : TEAL
  },
}
