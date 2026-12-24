import { BACK } from './lokomotivGoMainRoof'
import { block, board, glazing, GREY, RED, STREET, WHITE } from './lokomotivGoMainKit'
import type { Bag } from './ivayloYardKit'

const [X0, X1] = [-17, 14.5]
const FACE = -81.5
const ROOF = 9.4
const MID = 0

/** the one-storey part on the street, its walls down to the ground */
export function buildHouse(bag: Bag) {
  block(bag, RED, X0, X1, 0, ROOF - 0.2, FACE, BACK - 0.02)
  block(bag, WHITE, X0 - 0.15, X1 + 0.15, ROOF - 0.2, ROOF, FACE - 0.15, BACK - 0.01)
  for (const x of [-14.6, -11.4, -8.2, -5, 5, 8.2, 11.4]) {
    glazing(bag, x - 0.9, x + 0.9, STREET + 0.95, STREET + 2.35, FACE, 2, -1)
    block(bag, WHITE, x - 1, x + 1, STREET + 0.82, STREET + 0.9, FACE - 0.1, FACE)
  }
  // the windows round the sides
  for (const [x, s] of [[X0, -1], [X1, 1]]) {
    for (const at of [-79, -75.6]) {
      block(bag, WHITE, x + s * 0.01 - 0.03, x + s * 0.01 + 0.03, STREET + 0.9, STREET + 2.4, at - 0.85, at + 0.85)
      bag.box('glass', [x + s * 0.05, STREET + 1.65, at], 0.03, 1.36, 1.56)
      bag.box(WHITE, [x + s * 0.08, STREET + 1.65, at], 0.02, 1.36, 0.08)
    }
  }
  // the glass double door under a canopy that bows out, the sign over it
  glazing(bag, MID - 1.3, MID + 1.3, STREET, STREET + 2.1, FACE, 4, -1)
  for (const x of [-0.12, 0.12]) block(bag, GREY, x - 0.02, x + 0.02, STREET + 0.9, STREET + 1.3, FACE - 0.14, FACE - 0.08)
  const n = 14
  for (let i = 0; i < n; i++) {
    const [a, b] = [i / n, (i + 1) / n].map((t) => [MID - 2.4 + t * 4.8, FACE - 0.35 - Math.sin(t * Math.PI) * 0.9])
    bag.quad(WHITE, [a[0], STREET + 2.2, FACE], [b[0], STREET + 2.2, FACE], [b[0], STREET + 2.2, b[1]], [a[0], STREET + 2.2, a[1]])
    bag.quad(WHITE, [a[0], STREET + 2.2, a[1]], [b[0], STREET + 2.2, b[1]], [b[0], STREET + 2.35, b[1]], [a[0], STREET + 2.35, a[1]])
  }
  board(bag, 'sign', MID, STREET + 2.45, FACE - 0.03, 6.6, 0.55, -1)
}
