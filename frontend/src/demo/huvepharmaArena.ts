import type { Cut, StadiumSpec } from '../stadium/build'
import type { SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// four separate stands with open corners, measured on the satellite and drone photos, see memory/huvepharma-arena.md
const shape = { a: 61.6, b: 40.3, r0: 0 }
export const LONG_HALF = 58.5
export const END_HALF = 38
/** where an entrance slot is cut, in metres from the middle of a stand */
export const V_ENTRANCES = [-41.5, -20.7, 0, 20.7, 41.5]
export const END_ENTRANCES = [-20.3, 0, 20.3]
/** the three new stands: 5 rows below the entrances, 10 beside them, 5 over them */
export const newStand: TierProfile = {
  d0: 0, h0: 1.9, rows: 20, rowDepth: 0.78, rise: 0.44, fascia: 1.9, openBack: true,
  portal: { row: 5, rows: 10, half: 2, stair: 2 },
}
/** Б stands a little further back than Г */
export const motiStand: TierProfile = { ...newStand, d0: 1.7 }
/** the old main stand: side terraces, then the centre with a step between its two parts */
export const oldStand: TierProfile = { d0: 3.4, h0: 1.3, rows: 10, rowDepth: 0.78, rise: 0.44, fascia: 1.3, aisle: 1.35 }
export const centreLower: TierProfile = { d0: 3.4, h0: 1.3, rows: 8, rowDepth: 0.8, rise: 0.48, fascia: 1.3, aisle: 1.2 }
export const centreUpper: TierProfile = { d0: 10.7, h0: 5.3, rows: 4, rowDepth: 0.75, rise: 0.48, fascia: 0.64, aisle: 1.2, aislePaint: '#2f7480' }
/** the stairs of the main stand and its two ends, in metres from halfway */
export const MAIN_CUTS = [-56.5, -37.4, -17.6, 17.6, 37.1, 53.4, 61]
/** the players' tunnel box in the middle of the main stand, and the yellow stair on each side of it */
export const TUNNEL_BOX = { half: 2.6, rows: 7, stair: 2.1 }
/** every new stand's roof, measured back from its front wall */
export const ROOF = { front: 7, back: 21.5, top: 14.4, underside: 13.5, bay: 6.85 }

const GREEN = [0x08701f, 0x0a7a24, 0x07681c]
const OLD_GREEN = [0x1f5c3a, 0x246642, 0x1b5434]
const WHITE = 0xeef0ee
const VIP = 0x0d3b26

const lengths: Partial<Record<SlotId, number>> = { N: 2 * shape.a, S: 2 * shape.a, E: 2 * shape.b, W: 2 * shape.b }
/** a run of blocks between positions given in metres from the middle of a stand, left to right as seen from the pitch */
const run = (slot: SlotId, at: number[], names: [stand: string, label: number][]) => {
  const s = (m: number) => m / lengths[slot]! + 0.5
  return { start: s(at[0]), end: s(at[at.length - 1]), cuts: names.map(([stand, label], i): Cut => [stand, label, at[i + 1] - at[i]]) }
}
const named = (stand: string, labels: number[]) => labels.map((label): [string, number] => [stand, label])

// letters and digits as wide and tall as in the real seats, top row first
const GLYPHS: Record<string, string[]> = {
  1: ['######', '######', '..####', '..####', '..####', '..####', '..####', '..####', '..####', '..####'],
  9: ['..#########..', '.###########.', '####....#####', '####....#####', '#############', '.############', '.........####', '###......####', '.###########.', '..#########..'],
  4: ['.....######...', '....#######...', '...####.###...', '..####..####..', '.####...####..', '####....####..', '##############', '##############', '........####..', '........####..'],
  5: ['###########...', '###########...', '####..........', '###########...', '#############.', '.........#####', '..........####', '###......#####', '#############.', '.###########..'],
  L: ['###....', '###....', '###....', '###....', '###....', '###....', '###....', '###....', '#######', '#######'],
  U: ['###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '###..###', '########', '.######.'],
  D: ['#######..', '########.', '###..####', '###...###', '###...###', '###...###', '###...###', '###..####', '########.', '#######..'],
  O: ['.#######.', '#########', '###...###', '###...###', '###...###', '###...###', '###...###', '###...###', '#########', '.#######.'],
  G: ['.########.', '##########', '###....###', '###.......', '###.......', '###..#####', '###..#####', '###....###', '##########', '.########.'],
  R: ['########..', '#########.', '###...###.', '###...###.', '#########.', '########..', '###..####.', '###...###.', '###...####', '###....###'],
  E: ['#########', '#########', '###......', '###......', '#######..', '#######..', '###......', '###......', '#########', '#########'],
  T: ['#########', '#########', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...', '...###...'],
  S: ['.#######.', '#########', '###...###', '####.....', '########.', '.########', '.....####', '###...###', '#########', '.#######.'],
}
const word = (text: string) => Array.from({ length: 10 }, (_, r) => [...text].map((c) => GLYPHS[c][r]).join('..'))
/** the first of the ten seat rows a letter covers */
const LETTER_ROW = 7
/** each block's letters, centred on its seats beside the entrances (metres from the middle of the stand) */
const letters = (text: string[], ends: number, entrances: number[]) => text.map((t, i) => {
  const beside = newStand.portal!.half + newStand.portal!.stair
  const [from, to] = [i ? entrances[i - 1] + beside : -ends + 2, i < entrances.length ? entrances[i] - beside : ends - 2]
  return { rows: word(t), centre: (from + to) / 2 }
})
const V_LETTERS = letters(['LU', 'DO', 'G', 'O', 'RE', 'TS'], LONG_HALF, V_ENTRANCES)
const MOTI_LETTERS = letters(['1', '9', '4', '5'], END_HALF, END_ENTRANCES)
const SEAT = 0.49
// a seat can sit exactly between two columns; the nudge keeps rounding noise from splitting a letter
const column = (offset: number, width: number) => Math.floor(offset / SEAT + width / 2 + 0.01)

const inLetter = (all: ReturnType<typeof letters>, row: number, along: number) => all.some(({ rows, centre }) => {
  const line = rows[rows.length - 1 - (row - LETTER_ROW)]
  return line?.[column(along - centre, line.length)] === '#'
})

// the old stand's 19 and 45 are eight rows tall
const CENTRE_DIGITS = [
  { x: -13.4, rows: ['..####', '######', '..####', '..####', '..####', '..####', '..####', '..####'] },
  { x: -7.6, rows: ['..#######..', '.####.#####', '###....####', '.####.####.', '..#######..', '....####...', '...####....', '..####.....'] },
  { x: 7.9, rows: ['...#####..', '..######..', '.###.###..', '###..###..', '##########', '##########', '.....###..', '.....###..'] },
  { x: 14, rows: ['#########.', '###.......', '###.......', '########..', '.....####.', '......####', '#...#####.', '########..'] },
]
const inCentreDigit = (row: number, along: number) => CENTRE_DIGITS.some(({ x, rows }) => {
  const line = rows[8 - row]
  return line?.[column(along - x, line.length)] === '#'
})

/** white seats along the stairs: how many seats deep on each side */
const edges = (row: number, along: number, cuts: number[], ends: number) => {
  const { portal } = newStand
  const beside = row <= portal!.row ? portal!.stair / 2 : portal!.half + portal!.stair
  const off = Math.min(...cuts.map((c) => Math.abs(along - c)))
  return (off > beside && off < beside + 1.05) || (Math.abs(along) > ends - 2 - 1.05)
}

/** blocks in the middle of sector A: two below, one above */
export const CENTRE = [3, 4, 5]

export const huvepharmaArena: StadiumSpec = {
  id: 'huvepharma-arena',
  name: '„Хювефарма Арена“',
  city: 'Разград',
  club: clubs.ludogorets,
  seed: 1945,
  shape,
  roof: { inner: ROOF.front, outer: ROOF.back, hInner: ROOF.top, hOuter: ROOF.top },
  tiers: [newStand, motiStand, oldStand, centreLower, centreUpper],
  seatWidth: SEAT,
  stands: [
    { id: 'A', name: 'Сектор А', price: 8 },
    { id: 'B', name: 'Сектор Б „Моци“', price: 5 },
    { id: 'V', name: 'Сектор В', price: 6 },
    { id: 'G', name: 'Сектор Г', price: 5 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 5, guests: ['G-1', 'G-2', 'G-3', 'G-4'] },
  ],
  ring: {
    N: [
      { tier: 2, priceFactor: 1, vomitories: false, ...run('N', MAIN_CUTS.slice(0, 3), named('A', [1, 2])) },
      { tier: 3, priceFactor: 1, vomitories: false, notch: { front: TUNNEL_BOX.half, back: TUNNEL_BOX.half, rows: TUNNEL_BOX.rows }, ...run('N', [MAIN_CUTS[2], 0, MAIN_CUTS[3]], named('A', CENTRE.slice(0, 2))) },
      { tier: 4, priceFactor: 1, vomitories: false, ...run('N', MAIN_CUTS.slice(2, 4), named('A', CENTRE.slice(2))) },
      { tier: 2, priceFactor: 1, vomitories: false, ...run('N', MAIN_CUTS.slice(3), named('A', [6, 7, 8])) },
    ],
    E: [{ tier: 0, priceFactor: 1, vomitories: [1, 2, 3], ...run('E', [-END_HALF, ...END_ENTRANCES, END_HALF], named('G', [1, 2, 3, 4])) }],
    S: [{ tier: 0, priceFactor: 1, vomitories: [1, 2, 3, 4, 5], ...run('S', [-LONG_HALF, ...V_ENTRANCES, LONG_HALF], named('V', [1, 2, 3, 4, 5, 6])) }],
    W: [{ tier: 1, priceFactor: 1, vomitories: [1, 2, 3], ...run('W', [-END_HALF, ...END_ENTRANCES, END_HALF], named('B', [1, 2, 3, 4])) }],
  },
  dressing: {
    signFaces: ['plain', 'block'],
    openAir: true, boxStand: '', tunnelSlot: 'N', videoCorners: [], ribbonSlots: [],
    gates: [{ slot: 'W', s: 0.33 }, { slot: 'W', s: 0.67 }, { slot: 'S', s: 0.33 }, { slot: 'S', s: 0.67 }],
    dugoutLength: 12.8, dugoutFrom: 7.2, dugoutSeats: { rows: 1, pitch: 0.95 },
    look: {
      aisle: { N: '#c9ad2c', E: '#2b614a', S: '#2b614a', W: '#2b614a' },
      bareWalls: true, weathered: false, trim: '#8b949c', club: '#0b5a33', screen: '#0d4a2c',
      seats: { pad: '#123c2a', back: '#0c2a1e' },
      shelter: { color: '#c4d4d6', opacity: 0.16, clear: true },
    },
  },
  soldOut: ['G-2', 'A-1'],
  ticketPrice: (stand, label, base) => (stand === 'V' && (label === 3 || label === 4) ? 10 : stand === 'A' && CENTRE.includes(label) ? 15 : base),
  omitSeat: ({ slot, along, depth }) => slot === 'N' && depth < centreUpper.d0 && Math.abs(along) < TUNNEL_BOX.half + TUNNEL_BOX.stair,
  paint: ({ stand, blockId, slot, row, along, rand, depth }) => {
    const shades = slot === 'N' ? OLD_GREEN : GREEN
    const shade = shades[Math.floor(rand() * shades.length)]
    const white = {
      V: () => (row <= newStand.portal!.row && edges(row, along, V_ENTRANCES, Infinity)) || inLetter(V_LETTERS, row, along),
      B: () => edges(row, along, END_ENTRANCES, END_HALF) || inLetter(MOTI_LETTERS, row, along),
      G: () => edges(row, along, END_ENTRANCES, END_HALF),
    }[stand] ?? (() => CENTRE.some((label) => blockId === `A-${label}`) ? depth < centreUpper.d0 && inCentreDigit(row, along) : MAIN_CUTS.some((c) => Math.abs(Math.abs(along - c) - oldStand.aisle!) < 1.05))
    if (slot === 'S' && row > 17 && Math.abs(along) < V_ENTRANCES[3]) return VIP
    return white() ? WHITE : shade
  },
}
