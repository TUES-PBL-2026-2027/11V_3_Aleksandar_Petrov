import type { Cut, Deck, StadiumSpec } from '../stadium/build'
import type { SlotId, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// four separate stands of one system with open corners, measured on drone photos from 2026, see memory/lauta.md
const shape = { a: 61.05, b: 42.2, r0: 0 }
/** where the seats, stairs included, end on the two long and the two short stands, in metres from the middle */
export const LONG_HALF = 57.85
export const END_HALF = 37.7
/** the slots the entrances open in */
export const LONG_ENTRANCES = [-41, -20.5, 0, 20.5, 41]
export const END_ENTRANCES = [-20.3, 0, 20.3]
/** where the visitors' end of Южна starts, in metres from the middle */
const GUESTS_FROM = 10.3
/** 6 rows below the entrances, 7 beside them, 13 over them */
export const stand: TierProfile = {
  d0: 0, h0: 1.1, rows: 26, rowDepth: 0.82, rise: 0.497, fascia: 1.1, openBack: true,
  portal: { row: 6, rows: 7, half: 1.87, stair: 1.8 },
}
/** Южна трибуна stands a little closer to the goal than Бесика */
const southStand: TierProfile = { ...stand, d0: -0.3 }
/** the main stand leaves out the two lowest rows for a walkway, and the six highest in the middle for the boxes */
const MAIN = { front: 1, skipped: 2, low: 18 }
const mainRow = (row: number) => ({ d0: MAIN.front + row * stand.rowDepth, h0: stand.h0 + row * stand.rise })
export const mainStand: TierProfile = {
  ...stand, ...mainRow(MAIN.skipped), rows: MAIN.low, fascia: 1.1, portal: { ...stand.portal!, row: stand.portal!.row - MAIN.skipped },
}
export const mainWing: TierProfile = {
  ...stand, ...mainRow(MAIN.skipped + MAIN.low), rows: stand.rows - MAIN.skipped - MAIN.low, fascia: stand.rise, portal: { ...stand.portal!, row: 0, rows: 0 },
}
/** the parapet in front of that walkway, measured like `d0` */
export const MAIN_PARAPET = MAIN.front
/** the raised middle of the main stand: the joint to its wings, and the grey presidential rows without seats */
export const MAIN_CENTRE = { half: 37.4, vip: 9.1, vipFrom: 14 }
/** the players' tunnel comes out under the middle entrance */
export const TUNNEL_ROWS = 3
/** every roof, measured back from its stand's front wall */
export const ROOF = { front: 5.05, back: 24.6, top: 18.8, underside: 17.95, bay: 6.84 }
/** the cabins that take the two highest rows over an entrance */
export const CABINS: Partial<Record<SlotId, number[]>> = { E: [0], W: [0], S: [-41, 0, 41] }

const BLACK = [0x17191c, 0x1b1d21, 0x141619]
const WHITE = [0xe6e8e8, 0xdfe2e2, 0xebedec]
const RED = [0xb01226, 0xb8152a, 0xa61022]

const lengths: Partial<Record<SlotId, number>> = { N: 2 * shape.a, S: 2 * shape.a, E: 2 * shape.b, W: 2 * shape.b }
/** a run of blocks between positions given in metres from the middle of a stand, left to right as seen from the pitch */
const run = (slot: SlotId, at: number[], names: [stand: string, label: number][]) => {
  const s = (m: number) => m / lengths[slot]! + 0.5
  return { start: s(at[0]), end: s(at[at.length - 1]), cuts: names.map(([id, label], i): Cut => [id, label, at[i + 1] - at[i]]) }
}
const named = (id: string, labels: number[]) => labels.map((label): [string, number] => [id, label])
const wing = (at: number[], entrance: number, label: number): Deck => ({ tier: 3, priceFactor: 1, vomitories: [entrance], ...run('N', at, named('C', [label])) })

const SEAT = 0.54
// „1926“ as in the real seats, top row first
const DIGITS = [
  { x: -30.3, rows: ['........####', '.......#####', '......######', '.....#######', '....########', '...#########', '..#####.####', '.#####..####', '#####...####', '####....####', ...Array<string>(8).fill('........####')] },
  { x: -10.2, rows: ['....######....', '..##########..', '.############.', '#####....#####', '####......####', '####......####', '#####....#####', '.#############', '..############', '....##########', '..........####', '..........####', '..........####', '####......####', '#####....#####', '.############.', '..##########..', '....######....'] },
  { x: 9.8, rows: ['....######....', '..##########..', '.############.', '#####....#####', '####......####', '####......####', '####.....#####', '........#####.', '.......#####..', '......#####...', '.....#####....', '....#####.....', '...#####......', '..#####.......', '.#####........', '##############', '##############', '##############'] },
  { x: 29.4, rows: ['....######....', '..##########..', '.############.', '#####....#####', '####......####', '####..........', '####..........', '##########....', '############..', '#############.', '#####....#####', '####......####', '####......####', '####......####', '#####....#####', '.############.', '..##########..', '....######....'] },
]
const DIGIT_TOP = 23
const inDigit = (row: number, along: number) => DIGITS.some(({ x, rows }) => {
  const line = rows[DIGIT_TOP - row]
  // a seat can sit exactly between two columns; the nudge keeps rounding noise from splitting a digit
  return line?.[Math.floor((along - x) / SEAT + line.length / 2 + 0.01)] === '#'
})

// the „Л“ of the crest on Спортклуб, cut off at the top: the black runs of every row in metres, front row first
const FOOT: [number, number] = [-14.1, -4.5]
const LETTER: [number, number][][] = [
  [FOOT], [FOOT], [[-14.1, -4]], [[-14.1, -4]], [[-14.1, -3.4]], [[-13.5, -6.2], [-5.7, -3.4]], [[-12.9, -6.75], [-5.7, -3.4]], [[-11.85, -7.8], [-5.7, -3.4]],
  ...[-5.75, -5.8, -5.8, -5.85, -6.3, -6.4, -6.6, -6.9].map((from): [number, number][] => [[from, -3.4]]),
  ...[-7.05, -7.55, -7.65, -8.2, -8.7, -8.75].map((from): [number, number][] => [[from, -4.2]]),
  ...[-9.3, -9.9, -10.5, -11.05].map((from): [number, number][] => [[from, -4.75]]),
]
const inLetter = (row: number, along: number) => LETTER[row - 1].some(([from, to]) => along > from && along < to)
  // its straight right leg
  || (along > 3.4 && along < (row < 4 || row > 24 ? 9.65 : 9.1))

/** the black and red ends of the two long stands: their edges step in and out by a seat */
const sportEdge = (row: number) => (row < 4 || row > 23 ? 26.5 : row < 8 || row > 19 ? 27.05 : 27.65)
const mainEdge = (row: number) => (row < 2 ? 25.9 : row < 6 ? 26.5 : 27.1)
const striped = (edge: number, along: number) => (along < -edge ? BLACK : along > edge ? RED : WHITE)

export const lauta: StadiumSpec = {
  id: 'hristo-bonev',
  name: '„Христо Бонев“',
  city: 'Пловдив',
  club: clubs.lokomotivPlovdiv,
  seed: 1926,
  shape,
  roof: { inner: ROOF.front, outer: ROOF.back, hInner: ROOF.top, hOuter: ROOF.top },
  tiers: [stand, southStand, mainStand, mainWing],
  seatWidth: SEAT,
  stands: [
    { id: 'C', name: 'Централна трибуна', price: 15 },
    { id: 'S', name: 'Спортклуб', price: 12 },
    { id: 'B', name: 'Бесика', price: 10 },
    { id: 'Y', name: 'Южна трибуна', price: 10 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 10, guests: ['Y-4', 'Y-5'] },
  ],
  ticketPrice: (_stand, _label, base) => base,
  ring: {
    N: [
      {
        tier: 2, priceFactor: 1, vomitories: [1, 2, 3, 4, 5], notch: { front: stand.portal!.half, back: stand.portal!.half, rows: TUNNEL_ROWS },
        ...run('N', [-LONG_HALF, ...LONG_ENTRANCES, LONG_HALF], named('C', [1, 2, 3, 4, 5, 6])),
      },
      wing([-LONG_HALF, LONG_ENTRANCES[0]], 1, 7),
      wing([LONG_ENTRANCES[4], LONG_HALF], 0, 8),
    ],
    E: [{ tier: 0, priceFactor: 1, vomitories: [1, 2, 3], ...run('E', [-END_HALF, ...END_ENTRANCES, END_HALF], named('B', [1, 2, 3, 4])) }],
    S: [{ tier: 0, priceFactor: 1, vomitories: [1, 2, 3, 4, 5], ...run('S', [-LONG_HALF, ...LONG_ENTRANCES, LONG_HALF], named('S', [1, 2, 3, 4, 5, 6])) }],
    // the visitors' end starts between two stairs, where the net hangs
    W: [
      { tier: 1, priceFactor: 1, vomitories: [1, 2], ends: [undefined, 0], seatJoin: 'end', ...run('W', [-END_HALF, END_ENTRANCES[0], END_ENTRANCES[1], GUESTS_FROM], named('Y', [1, 2, 3])) },
      { tier: 1, priceFactor: 1, vomitories: [1], ends: [0, undefined], seatJoin: 'start', ...run('W', [GUESTS_FROM, END_ENTRANCES[2], END_HALF], named('Y', [4, 5])) },
    ],
  },
  dressing: {
    awayFence: { kind: 'mesh', colour: '#8d969e', front: 3.1, sides: [0.1, 2.4], net: { at: 'start', height: 5, colour: '#2f6b4c' } },
    signFaces: ['plain'],
    openAir: true, boxStand: '', tunnelSlot: 'N', videoCorners: [], ribbonSlots: [],
    gates: [...LONG_ENTRANCES.map((m) => ({ slot: 'S' as const, m })), ...END_ENTRANCES.flatMap((m) => [{ slot: 'E' as const, m }, { slot: 'W' as const, m }])]
      .map(({ slot, m }) => ({ slot, s: m / lengths[slot]! + 0.5 })),
    dugoutSlot: 'S', dugoutLength: 9, dugoutFrom: 4.7, dugoutSeats: { rows: 1, pitch: 0.6 }, boardsOff: 3.5,
    look: {
      aisle: '#9ba0a3',
      bareWalls: true, weathered: false, trim: '#8b949c', club: '#1c1e22', screen: '#1c1e22',
      seats: { pad: '#e4e6e6', back: '#1c1e22' },
      shelter: { color: '#d9dcdc', opacity: 1 },
    },
  },
  soldOut: ['S-5', 'Y-1'],
  omitSeat: ({ slot, row, along, depth }) => {
    const { half, stair, row: first } = (slot === 'N' ? mainStand : stand).portal!
    const upper = slot === 'N' && depth > mainWing.d0
    const off = Math.min(...(slot === 'N' || slot === 'S' ? LONG_ENTRANCES : END_ENTRANCES).map((m) => Math.abs(along - m)))
    // the landing in front of an entrance is a seat wider than its stairs
    if (!upper && row === first + 1 && off < half + stair + SEAT) return true
    if (CABINS[slot]?.some((m) => row > stand.rows - 2 && Math.abs(along - m) < half)) return true
    if (slot !== 'N' || upper) return false
    return Math.abs(Math.abs(along) - MAIN_CENTRE.half) < SEAT / 2
      || (row > MAIN_CENTRE.vipFrom && Math.abs(along) < MAIN_CENTRE.vip)
      || (row === TUNNEL_ROWS + 1 && Math.abs(along) < half + 0.1)
  },
  paint: ({ slot, row, along, rand }) => {
    const shades = {
      N: () => striped(mainEdge(row), along),
      S: () => (inLetter(row, along) ? BLACK : striped(sportEdge(row), along)),
      E: () => (inDigit(row, along) ? WHITE : BLACK),
      W: () => (inDigit(row, along) ? BLACK : WHITE),
    }[slot as 'N' | 'S' | 'E' | 'W']()
    return shades[Math.floor(rand() * shades.length)]
  },
}
