// Balgarska Armia (CSKA Sofia, opened 2026): numbers from memory/balgarska-armia.md, ipa-09 and the how2sofia photos
import { COLORS } from '../colors'
import type { StadiumSpec } from '../stadium/build'
import { rowDepth, rowHeight } from '../stadium/geometry'
import type { Look, TierProfile } from '../stadium/types'
import { clubs } from './clubs'

// one 26-row bowl, about 28 degrees of rake; its back wall and top row are the same all the way round
const MAIN: TierProfile = { d0: 0, h0: 1.5, rows: 26, rowDepth: 0.82, rise: 0.44, fascia: 1.5 }
// sector A sits 2 m further back (9 m from the touchline) and stops after 6 rows; the hospitality level fills the gap below the upper rows
const A_LOWER: TierProfile = { d0: 2, h0: 2.6, rows: 6, rowDepth: 0.82, rise: 0.44, fascia: 2.6 }
const A_UPPER: TierProfile = { ...MAIN, d0: rowDepth(MAIN, 15), h0: rowHeight(MAIN, 15), rows: 11, fascia: 2.4 }

const RED = [Number.parseInt(COLORS.free.slice(1), 16), 0x891428, 0x9c192b]
const WHITE = 0xe6e6e2

// the four letters of ЦСКА, top row first: 11 rows tall, and Ц has a tail hanging under its bar right of the right stem
const LETTERS = [
  [...Array<string>(9).fill('##..##..'), '########', '########', '......##', '......##', '......##'],
  ['.#####.', '#######', '##...##', '##.....', '##.....', '##.....', '##.....', '##.....', '##...##', '#######', '.#####.'],
  ['##...##', '##...##', '##..###', '##.###.', '#####..', '####...', '#####..', '##.###.', '##..###', '##...##', '##...##'],
  ['..###..', '.#####.', '##...##', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##', '##...##'],
]
const GLYPH_ROWS = 11
const SHAPE = { a: 47.5, b: 29, r0: 12 }
// the middle four blocks of the V side hold one letter each, all the same width, with a wider block at each end
const BLOCK_WIDTH = 14.05
const END_WIDTH = (2 * SHAPE.a - LETTERS.length * BLOCK_WIDTH) / 2
// each letter is centred in its block, so no stem falls on an aisle; rows 5 to 22 of 26, two stand rows per glyph row
const CELL_WIDTH = 1.35
const LETTER_ROWS = { from: 7, count: 18 }

function inLetters(row: number, along: number) {
  const slot = LETTERS.length * BLOCK_WIDTH
  const letter = Math.floor(along / BLOCK_WIDTH + LETTERS.length / 2)
  const band = row - LETTER_ROWS.from
  if (letter < 0 || letter >= LETTERS.length || band >= LETTER_ROWS.count) return false
  // rows under the letters' foot (negative band) only exist for the tail
  const line = LETTERS[letter][GLYPH_ROWS - 1 - Math.floor((band * GLYPH_ROWS) / LETTER_ROWS.count)]
  if (!line) return false
  const col = Math.floor((along + slot / 2 - (letter + 0.5) * BLOCK_WIDTH) / CELL_WIDTH + line.length / 2)
  return line[col] === '#'
}

export const balgarskaArmia: StadiumSpec = {
  id: 'balgarska-armia',
  name: '„Българска армия“',
  city: 'София',
  seed: 20261031,
  club: clubs.cskaSofia,
  // first row 7 m behind the goal lines and the far touchline, corners rounded at 12 m
  shape: SHAPE,
  // inner opening about 124 x 87 m, so the roof covers every seat; the eaves rise towards the back
  roof: { inner: 2.5, outer: 32, hInner: 18.5, hOuter: 24 },
  tiers: [A_LOWER, MAIN],
  seatWidth: 0.53,
  stands: [
    { id: 'A', name: 'Сектор А', price: 70 },
    { id: 'B', name: 'Сектор Б', price: 40 },
    { id: 'V', name: 'Сектор В', price: 45 },
    { id: 'G', name: 'Сектор Г', price: 30 },
    { id: 'GUESTS', name: 'Сектор Гости', price: 12, guests: ['B-6', 'B-7'] },
  ],
  // A is the main stand (south, tunnel at halfway), V the long side opposite it with the ЦСКА letters, G the west end, B the east end; B6 and B7 are the away blocks in the A/B corner
  ring: {
    N: [{ tier: 1, priceFactor: 1, cuts: [['V', 2, END_WIDTH], ['V', 3, BLOCK_WIDTH], ['V', 4, BLOCK_WIDTH, true], ['V', 5, BLOCK_WIDTH, true], ['V', 6, BLOCK_WIDTH], ['V', 7, END_WIDTH]] }],
    NE: [{ tier: 1, priceFactor: 1, cuts: [['V', 8, 0.22], ['B', 1, 0.39], ['B', 2, 0.39]] }],
    E: [{ tier: 1, priceFactor: 1, cuts: [['B', 3, 1], ['B', 4, 1, true], ['B', 5, 1]] }],
    SE: [{ tier: 1, priceFactor: 1, cuts: [['B', 6, 1], ['B', 7, 1]] }],
    S: [
      { tier: 0, priceFactor: 1, cuts: [['A', 1, 1], ['A', 2, 1], ['A', 3, 1, true], ['A', 4, 1, true], ['A', 5, 1], ['A', 6, 1]] },
      { tier: 1, profile: A_UPPER, priceFactor: 0.8, cuts: [['A', 7, 1], ['A', 8, 1], ['A', 9, 1, true], ['A', 10, 1, true], ['A', 11, 1], ['A', 12, 1]] },
    ],
    SW: [{ tier: 1, priceFactor: 1, cuts: [['G', 1, 1], ['G', 2, 1]] }],
    W: [{ tier: 1, priceFactor: 1, cuts: [['G', 3, 1], ['G', 4, 1, true], ['G', 5, 1, true], ['G', 6, 1]] }],
    NW: [{ tier: 1, priceFactor: 1, cuts: [['G', 7, 0.42], ['G', 8, 0.43], ['V', 1, 0.15]] }],
  },
  soldOut: ['A-1', 'A-12', 'B-3', 'G-4', 'V-7'],
  dressing: {
    awayFence: { kind: 'mesh', colour: '#b6bdc5', base: 2.4, front: 1.4, sides: [3, 3], net: { at: 'front', height: 13, colour: '#1a1c20' } },
    // pale cream concrete on the steps and the front walls; the step edges keep the club red
    look: { concrete: '#f1e8d2', bareWalls: true } as Look,
  },
  paint: ({ stand, slot, row, along, rand }) =>
    stand === 'V' && slot === 'N' && inLetters(row, along) ? WHITE : RED[Math.floor(rand() * RED.length)],
}
