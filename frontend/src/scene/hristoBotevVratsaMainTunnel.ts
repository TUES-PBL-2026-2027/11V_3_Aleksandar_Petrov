import { TIERS, TUNNEL } from '../demo/hristoBotevVratsa'
import { tierBack } from '../stadium/geometry'
import { type Bag, FRONT, R0, type V, WHITE } from './hristoBotevVratsaYardKit'
import { mainUv } from './hristoBotevVratsaMainTex'

const [X0, X1] = TUNNEL
const MID = (X0 + X1) / 2
const END = tierBack(TIERS.lodge)
const STEEL = 'flat|#9da3a8'
const WALLS = 'flat|#1d4d36'
const z = (d: number) => -(R0 + d)
/** the height of the cover over the way in, from the frame up to the walk */
const cover = (d: number) => 3.5 + (d - FRONT) / (END - FRONT) * 2.9

export function buildTunnel(bag: Bag) {
  const uv = mainUv('cover')
  bag.quad('sign', [X0, cover(FRONT), z(FRONT)], [X1, cover(FRONT), z(FRONT)], [X1, cover(END), z(END)], [X0, cover(END), z(END)], uv)
  for (const x of [X0 + 0.02, X1 - 0.02]) {
    bag.quad(WALLS, [x, 0, z(FRONT)], [x, 0, z(END)], [x, cover(END), z(END)], [x, cover(FRONT), z(FRONT)])
    bag.beam(`flat|${WHITE}`, [x, cover(FRONT) + 0.55, z(FRONT)], [x, cover(END) + 0.55, z(END)], 0.08)
    for (let i = 0; i <= 8; i++) {
      const d = FRONT + (END - FRONT) * i / 8
      bag.beam(`flat|${WHITE}`, [x, cover(d), z(d)], [x, cover(d) + 0.55, z(d)], 0.06)
    }
  }

  // the grey gable frame standing before the wall
  const front = z(FRONT - 0.6)
  const gable = (at: number): V[] => [[X0, 0, at], [X0, 3.15, at], [MID, 3.8, at], [X1, 3.15, at], [X1, 0, at]]
  const [near, far] = [gable(front), gable(z(FRONT + 0.1))]
  for (let i = 1; i < near.length; i++) bag.beam(STEEL, near[i - 1], near[i], 0.28)
  for (const i of [1, 2]) bag.quad('flat|#c3c8cb', near[i], near[i + 1], far[i + 1], far[i])
  for (const i of [0, 3]) bag.quad(STEEL, near[i], near[i + 1], far[i + 1], far[i])

  // broad steps up inside to a glass door
  const top = TIERS.lodge.h0
  const [from, to, door] = [FRONT + 0.6, 3, 5]
  const n = 9
  bag.flat('concrete|#8d877a', [[X0, z(FRONT)], [X1, z(FRONT)], [X1, z(from)], [X0, z(from)]], 0.02)
  for (let k = 0; k < n; k++) {
    const [a, b] = [from + (to - from) * k / n, k === n - 1 ? door : from + (to - from) * (k + 1) / n]
    const y = top * (k + 1) / n
    bag.box('concrete|#8d877a', [MID, y / 2, (z(a) + z(b)) / 2], X1 - X0, y, b - a)
  }
  bag.quad('glass', [X0, top, z(door)], [X1, top, z(door)], [X1, cover(door), z(door)], [X0, cover(door), z(door)])
  for (const x of [X0 + 0.8, MID - 0.6, MID, MID + 0.6, X1 - 0.8]) bag.beam(STEEL, [x, top, z(door - 0.05)], [x, top + 2.3, z(door - 0.05)], 0.07)
  bag.beam(STEEL, [X0, top + 2.3, z(door - 0.05)], [X1, top + 2.3, z(door - 0.05)], 0.09)
}

/** two long team shelters and two small ones at the foot of the wall, low enough to see over */
export function buildShelters(bag: Bag) {
  const curve = [[52.4, 0], [52.4, 1.1], [52.2, 1.55], [51.75, 1.75], [51.2, 1.68], [50.85, 1.45]]
  for (const [x0, x1] of [[-27, -19], [-8.2, -6.2], [7, 9], [17, 25]]) {
    const ribs = Math.round((x1 - x0) / 1)
    for (let i = 1; i < curve.length; i++) {
      const [[za, ya], [zb, yb]] = [curve[i - 1], curve[i]]
      bag.quad('clear', [x0, ya, -za], [x1, ya, -za], [x1, yb, -zb], [x0, yb, -zb])
      for (let k = 0; k <= ribs; k++) {
        const x = x0 + (x1 - x0) * k / ribs
        bag.beam(`flat|${WHITE}`, [x, ya, -za], [x, yb, -zb], 0.06)
      }
    }
    bag.box(`flat|${WHITE}`, [(x0 + x1) / 2, 1.45, -50.85], x1 - x0, 0.07, 0.07)
    bag.box('flat|#c9ccc8', [(x0 + x1) / 2, 0.06, -51.6], x1 - x0, 0.1, 1.6)
    const seats = Math.round((x1 - x0) / 0.65)
    const w = (x1 - x0 - 0.2) / seats
    for (let i = 0; i < seats; i++) {
      const x = x0 + 0.1 + w * (i + 0.5)
      bag.box('flat|#1f7a48', [x, 0.45, -51.8], w - 0.08, 0.1, 0.42)
      bag.box('flat|#1f7a48', [x, 0.75, -52.05], w - 0.08, 0.55, 0.09)
    }
  }
}
