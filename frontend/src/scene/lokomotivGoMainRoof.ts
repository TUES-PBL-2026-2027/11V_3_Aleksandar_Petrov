import { MAIN, TIERS } from '../demo/lokomotivGo'
import { tierBack } from '../stadium/geometry'
import { BLACK, block, board, CLUB, glazing, GREY, prism, RED, WHITE, YELLOW, z } from './lokomotivGoMainKit'
import type { Bag } from './ivayloYardKit'

const [[L0], [, R1]] = MAIN.roofed
/** the end walls of the house, just outside the outer ribs */
export const [X0, X1] = [-15.6, 15.1]
/** the faces behind the last rows */
const LEFT = z(tierBack(TIERS.roofed)) - 0.03
const RIGHT = z(tierBack(TIERS.short)) - 0.06
/** the balcony's back wall */
const UPPER = -67.6
/** the roof's back edge, where the street house starts */
export const BACK = -73
const FRONT = -60
const EDGE = -61.5
const DECK = 6
/** the underside of the roof */
const under = (at: number) => 11.32 - (FRONT - at) / (FRONT - BACK) * 2.42
const RIBS = Array.from({ length: 11 }, (_, i) => -15.5 + i * 3.05)

/** the solid house under the balcony and the roof, its red faces to the seats */
function walls(bag: Bag) {
  const split = 2.1
  block(bag, RED, L0 - 0.55, split, 0, DECK - 0.4, UPPER, LEFT)
  block(bag, RED, split, R1 + 0.25, 0, DECK - 0.4, UPPER, RIGHT)
  // behind the white block: small windows and a door
  for (const x of [-10.8, -7.6, -4.4]) glazing(bag, x - 0.8, x + 0.8, 4.45, 5.3, LEFT, 2)
  block(bag, WHITE, -13.2, -12.1, 3.9, 5.5, LEFT, LEFT + 0.05)
  block(bag, GREY, -13.08, -12.22, 3.9, 5.4, LEFT + 0.05, LEFT + 0.07)
  // behind the black block: the long band of windows
  glazing(bag, 2.5, 12.9, 3.8, 5.3, RIGHT, 7)
  // from the balcony's back to the street house, and the two end walls up to the roof
  prism(bag, RED, X0 + 0.05, X1 - 0.05, [[BACK, 0], [BACK, under(BACK) - 0.05], [UPPER, under(UPPER) - 0.05], [UPPER, 0]])
  for (const x of [X0, X1]) prism(bag, RED, x - 0.12, x + 0.12, [[BACK, 0], [BACK, under(BACK) + 0.1], [-66, under(-66) + 0.1], [-66, 0]])
}

function balcony(bag: Bag) {
  const [x0, x1] = [-14.5, 14]
  block(bag, CLUB, x0, x1, DECK - 0.4, DECK, UPPER, EDGE)
  board(bag, 'banner', (x0 + x1) / 2, DECK - 0.25, EDGE + 0.04, x1 - x0, 1.1)
  block(bag, BLACK, x0, x1, DECK + 1.08, DECK + 1.13, EDGE - 0.08, EDGE - 0.03)
  for (let x = x0 + 0.05; x <= x1; x += 1.5) block(bag, BLACK, x - 0.025, x + 0.025, DECK, DECK + 1.1, EDGE - 0.08, EDGE - 0.03)
  // two rows of chairs, the second on a step
  block(bag, 'concrete|#aca99f', x0, x1, DECK, DECK + 0.3, UPPER, -63.4)
  for (const [at, y] of [[-62.6, DECK], [-64.1, DECK + 0.3]]) {
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.62) {
      if (at < -63 && Math.abs(x) < 2.8) continue
      const mat = x < -3 ? WHITE : x > 3 ? BLACK : YELLOW
      block(bag, mat, x - 0.21, x + 0.21, y + 0.42, y + 0.5, at - 0.22, at + 0.22)
      block(bag, mat, x - 0.21, x + 0.21, y + 0.5, y + 0.95, at - 0.28, at - 0.18)
      block(bag, GREY, x - 0.03, x + 0.03, y, y + 0.42, at - 0.03, at + 0.03)
    }
  }
  // the white cabin in the middle
  const face = -65.4
  block(bag, WHITE, -2.5, 2.5, DECK + 0.3, 9.3, UPPER, face)
  glazing(bag, -2.2, -0.3, 7.25, 8.35, face, 2)
  glazing(bag, 0.3, 2.2, 7.25, 8.35, face, 2)
  for (const x of [-1.25, 1.25]) block(bag, GREY, x - 1.05, x + 1.05, 8.55, 8.58, face, face + 0.02)
  // a window high in every other bay of the red wall
  for (let i = 0; i < 10; i++) {
    const x = (RIBS[i] + RIBS[i + 1]) / 2
    if (Math.abs(x) > 3.2) glazing(bag, x - 0.8, x + 0.8, 8.1, 8.8, UPPER, 2)
  }
}

/** the black ribs: up the back wall, then bending forward to the front edge */
function ribs(bag: Bag) {
  const line: [z: number, y: number, depth: number][] = [[-67.35, DECK, 0.62], [-67.3, 7.5, 0.62], [-67, 8.6, 0.58], [-66.3, 9.5, 0.55], [-65.2, 10.15, 0.5], [-63.6, 10.62, 0.42], [-61.8, 10.98, 0.34], [-60.1, 11.22, 0.26]]
  for (const x of RIBS) {
    const edge = (i: number, s: number): [number, number] => {
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [at, y, depth] = line[i]
      // the normal of the line, towards under and the pitch
      return [at + s * depth / 2 * (b[1] - a[1]) / len, y - s * depth / 2 * (b[0] - a[0]) / len]
    }
    prism(bag, BLACK, x - 0.17, x + 0.17, [...line.map((_, i) => edge(i, 1)), ...line.map((_, i) => edge(i, -1)).reverse()])
  }
}

function roof(bag: Bag) {
  const [x0, x1] = [X0 - 0.15, X1 + 0.15]
  // red-brown boards under it
  bag.quad(RED, [x0, under(FRONT), FRONT], [x1, under(FRONT), FRONT], [x1, under(BACK), BACK], [x0, under(BACK), BACK])
  for (let at = FRONT - 0.5; at > BACK; at -= 0.6) block(bag, 'flat|#96302a', x0, x1, under(at) - 0.015, under(at), at - 0.02, at + 0.02)
  // the sheet on top and its ridges
  const top = (at: number) => 11.8 - (FRONT - at) / (FRONT - BACK) * 2.6
  bag.quad('flat|#8f969a', [x0, top(FRONT), FRONT], [x1, top(FRONT), FRONT], [x1, top(BACK), BACK], [x0, top(BACK), BACK])
  for (let x = x0 + 0.3; x < x1; x += 0.6) bag.beam('flat|#7c8387', [x, top(FRONT) + 0.02, FRONT - 0.02], [x, top(BACK) + 0.02, BACK + 0.02], 0.07, 0.05)
  block(bag, CLUB, x0, x1, 11.3, 11.82, FRONT, FRONT + 0.06)
  // closed edges
  for (const x of [x0, x1]) prism(bag, CLUB, x - 0.03, x + 0.03, [[FRONT, under(FRONT)], [FRONT, top(FRONT)], [BACK, top(BACK)], [BACK, under(BACK)]])
  bag.quad(RED, [x0, under(BACK), BACK], [x1, under(BACK), BACK], [x1, top(BACK), BACK], [x0, top(BACK), BACK])
}

export function buildRoof(bag: Bag) {
  walls(bag)
  balcony(bag)
  ribs(bag)
  roof(bag)
}
