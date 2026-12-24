import { type Bag, type P } from './ivayloYardKit'
import { face, fence } from './ogostaYardKit'

const WHITE = 'flat|#dcdcd8'
const RIB = 'flat|#eeeeea'
const NAVY = 'flat|#24396e'

/** a plain block with rows of windows on the given sides; `out` lifts them clear of the wall */
function block(bag: Bag, [x0, x1, z0, z1]: number[], h: number, wall: string, rows: [y0: number, y1: number][], front = true) {
  const corners: P[] = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]]
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4]
    face(bag, wall, a, b, -0.05, h)
    if (i === 0 && !front) return
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [ux, uz] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len]
    const at = (s: number): P => [a[0] + ux * s - uz * 0.05, a[1] + uz * s + ux * 0.05]
    const n = Math.floor((len - 1.4) / 2.6)
    for (let k = 0; k < n; k++) {
      const s = (len - n * 2.6) / 2 + k * 2.6 + 0.6
      for (const [y0, y1] of rows) face(bag, 'glass', at(s), at(s + 1.4), y0, y1)
    }
  })
  bag.quad('flat|#6a6668', [x0, h - 0.3, z1], [x1, h - 0.3, z1], [x1, h - 0.3, z0], [x0, h - 0.3, z0])
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % 4]
    bag.beam(RIB, [a[0], h, a[1]], [b[0], h, b[1]], 0.3, 0.16)
  })
}

export function buildHall(bag: Bag) {
  const [x0, x1, z0, z1, h] = [-17, 14.5, -100, -63, 15]
  block(bag, [x0, x1, z0, z1], h, WHITE, [[6.6, 9.3], [9.8, 12.5]], false)
  // the pitch side: tall narrow windows between white ribs over a dark blue band
  const front = z1 + 0.04
  const stripe = (colour: string, y0: number, y1: number, lift = 0) => face(bag, colour, [x0, front + lift], [x1, front + lift], y0, y1)
  stripe('glass', 6.5, 12.7)
  stripe(NAVY, 5.2, 6.5)
  stripe(WHITE, 9.35, 9.65, 0.03)
  stripe(NAVY, 13.2, 13.65)
  stripe('flat|#b23a40', 13.85, 14.25)
  const bays = 17
  for (let i = 0; i <= bays; i++) {
    const x = x0 + 0.2 + (x1 - x0 - 0.4) * i / bays
    bag.box(RIB, [x, 9.6, z1 + 0.2], 0.34, 6.3, 0.34)
    if (i < bays) bag.box(RIB, [x + (x1 - x0 - 0.4) / bays / 2, 9.6, z1 + 0.09], 0.07, 6.2, 0.07)
  }
  // the glazed cabin on the roof
  block(bag, [-4.5, 3.5, -68, -63.6], 17.4, WHITE, [[15.5, 16.7]])
  fence(bag, [x0, h, z1 - 0.2], [x1, h, z1 - 0.2], 1, '#8d939c', 2)
  for (const x of [-6, -3, 0, 3, 6]) {
    bag.box(RIB, [x, 4.2, -62.55], 0.75, 8.5, 0.75)
    bag.box('flat|#7a7570', [x, 8.55, -62.55], 0.9, 0.2, 0.9)
  }
  for (const [a, b] of [[-25, x0], [x1, 23]]) block(bag, [a, b, -96, -70], 8, WHITE, [[1.2, 3], [4.6, 6.4]])
  // the pale blue two-storey house further south
  block(bag, [-72, -45, -86, -72], 7, 'flat|#a9bfc4', [[1.1, 2.7], [4.1, 5.7]])
}
