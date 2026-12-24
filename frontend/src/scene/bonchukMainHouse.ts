import { bars, block, board, DARK, END, FACE, FLOOR, FRAME, prism, STEEL, STREET, WHITE } from './bonchukMainKit'
import type { Bag } from './ivayloYardKit'

const SILL = FLOOR + 2
const HEAD = SILL + 3.1
const UNDER = 9.3
/** where the wings' and the middle's roofs end over the seats */
const WING_FRONT = -58.5
const MID_FRONT = FACE + 0.9
const ROOF_BACK = STREET - 0.5
const [LOW, HIGH] = [8.9, 9.7]
const GLASS = FACE - 0.5
const ROOM = FACE - 3
const TRIM = 'flat|#f2f4f1'
const JOINT = 'flat|#aeb5b5'
const BOARDS = 'flat|#dcdfda'

/** six windows with a light over each, from x0 to x1 */
function windows(bag: Bag, x0: number, x1: number) {
  bag.quad('glass', [x0, SILL, GLASS], [x1, SILL, GLASS], [x1, HEAD, GLASS], [x0, HEAD, GLASS])
  const w = (x1 - x0) / 6
  for (let i = 0; i <= 6; i++) block(bag, FRAME, x0 + i * w - 0.07, x0 + i * w + 0.07, SILL, HEAD, GLASS, GLASS + 0.12)
  for (let i = 0; i < 6; i++) block(bag, FRAME, x0 + (i + 0.5) * w - 0.03, x0 + (i + 0.5) * w + 0.03, SILL, HEAD - 0.75, GLASS, GLASS + 0.07)
  for (const y of [SILL + 0.04, HEAD - 0.75, HEAD - 0.04]) block(bag, FRAME, x0, x1, y - 0.04, y + 0.04, GLASS, GLASS + 0.09)
}

function wing(bag: Bag, s: 1 | -1) {
  const span = (a: number, b: number): [number, number] => (s > 0 ? [a, b] : [-b, -a])
  const [w0, w1] = span(9.8, 26.3)
  // the wall under and over the glass, the jambs beside it
  block(bag, WHITE, ...span(9.5, END), 0, SILL, FACE - 0.6, FACE)
  block(bag, WHITE, ...span(9.5, END), HEAD, UNDER + 0.05, FACE - 0.6, FACE)
  block(bag, WHITE, ...span(9.5, 9.8), SILL, HEAD, FACE - 0.6, FACE)
  block(bag, WHITE, ...span(26.3, END), SILL, HEAD, FACE - 0.6, FACE)
  windows(bag, w0, w1)
  // the inner corner beside the middle
  block(bag, WHITE, ...span(9.5, 9.8), 0, UNDER, ROOM, FACE - 0.6)

  // the slab: rises to the front, 1 m of metal fascia
  const [x0, x1] = span(9.5, END + 1.6)
  prism(bag, BOARDS, x0, x1 - x0, [[WING_FRONT, 10.2], [WING_FRONT, 11.2], [ROOF_BACK, 10.2], [ROOF_BACK, UNDER - 0.02], [FACE, UNDER - 0.02]])
  bag.beam(STEEL, [x0, 11.22, WING_FRONT], [x1, 11.22, WING_FRONT], 0.08)
  block(bag, TRIM, x0, x1, 10.2, 11.2, WING_FRONT, WING_FRONT + 0.03)
  for (let x = x0 + 0.02; x <= x1; x += 0.55) block(bag, JOINT, x - 0.012, x + 0.012, 10.22, 11.18, WING_FRONT + 0.03, WING_FRONT + 0.04)
  // the underside's boards run front to back
  for (let x = x0 + 0.4; x < x1; x += 0.4) bag.beam(JOINT, [x, UNDER - 0.035, FACE], [x, 10.18, WING_FRONT - 0.03], 0.025, 0.012)
  for (const x of [x0 - 0.02, x1 + 0.02]) prism(bag, TRIM, x - 0.015, 0.03, [[WING_FRONT, 10.2], [WING_FRONT, 11.2], [ROOF_BACK, 10.2], [ROOF_BACK, 9.3], [FACE, 9.3]])
}

function middle(bag: Bag) {
  block(bag, BOARDS, -9.49, 9.49, LOW, HIGH, ROOF_BACK + 0.02, MID_FRONT)
  block(bag, TRIM, -9.49, 9.49, LOW, HIGH, MID_FRONT, MID_FRONT + 0.03)
  for (let x = -9.35; x <= 9.4; x += 0.55) block(bag, JOINT, x - 0.012, x + 0.012, LOW + 0.02, HIGH - 0.02, MID_FRONT + 0.03, MID_FRONT + 0.04)
  for (let x = -9.2; x < 9.4; x += 0.4) block(bag, JOINT, x - 0.012, x + 0.012, LOW - 0.012, LOW, ROOM, MID_FRONT)

  // floor and back wall of the recess
  block(bag, 'concrete|#c4c1b6', -9.5, 9.5, FLOOR - 0.2, FLOOR, ROOM, FACE)
  block(bag, WHITE, -9.5, 9.5, 0, LOW, ROOM - 0.3, ROOM)
  block(bag, WHITE, -9.5, 9.5, 0, FLOOR - 0.2, FACE - 0.3, FACE)

  // the box: white parapet, two rows of dark red armchairs
  block(bag, WHITE, -6.5, 6.5, FLOOR, FLOOR + 1.1, FACE - 0.18, FACE + 0.01)
  for (const x of [-6.45, 6.45]) block(bag, WHITE, x - 0.05, x + 0.05, FLOOR, FLOOR + 1.1, ROOM, FACE - 0.18)
  board(bag, 'crest', 0, FLOOR + 0.42, FACE + 0.022, 0.58, 0.68)
  board(bag, 'crest', 0, FLOOR + 2.7, ROOM + 0.012, 0.6, 0.7)
  block(bag, 'concrete|#c4c1b6', -6.4, 6.4, FLOOR, FLOOR + 0.9, ROOM, ROOM + 1.2)
  for (const [at, y] of [[ROOM + 0.35, FLOOR + 0.9], [ROOM + 1.75, FLOOR + 0.25]] as const) {
    for (let x = -5.85; x <= 5.9; x += 0.78) {
      block(bag, 'flat|#6e2028', x - 0.3, x + 0.3, y + 0.35, y + 0.55, at, at + 0.55)
      block(bag, 'flat|#7a232c', x - 0.3, x + 0.3, y + 0.5, y + 1.3, at - 0.08, at + 0.1)
      for (const k of [-0.33, 0.33]) block(bag, 'flat|#521820', x + k - 0.05, x + k + 0.05, y - 0.25, y + 0.75, at, at + 0.5)
    }
  }
  // the passages: bar gates, doors, red plates, thin posts
  for (const s of [-1, 1]) {
    const x = s * 8
    bars(bag, TRIM, x - 1.45, x + 1.45, FLOOR, FACE - 0.05)
    block(bag, FRAME, x - 0.6, x + 0.6, FLOOR, FLOOR + 2.3, ROOM, ROOM + 0.04)
    block(bag, TRIM, x - 0.5, x + 0.5, FLOOR, FLOOR + 2.2, ROOM + 0.04, ROOM + 0.07)
    block(bag, DARK, x + 0.28, x + 0.4, FLOOR + 1.05, FLOOR + 1.1, ROOM + 0.07, ROOM + 0.1)
    board(bag, s < 0 ? 'vip1' : 'vip2', x, FLOOR + 2.5, ROOM + 0.012, 0.9, 0.3)
    for (const p of [6.5, 9.4]) block(bag, TRIM, s * p - 0.05, s * p + 0.05, FLOOR, LOW, FACE - 0.14, FACE - 0.04)
  }
}

/** the walls seen from the ends; the street wall is the street's own */
function sides(bag: Bag) {
  for (const x of [-END, END - 0.3]) block(bag, WHITE, x, x + 0.3, 0, UNDER, STREET, FACE - 0.6)
}

export function buildHouse(bag: Bag) {
  wing(bag, -1)
  wing(bag, 1)
  middle(bag)
  sides(bag)
}
