import { CylinderGeometry } from 'three'
import { HOUSE } from '../demo/lovech'
import type { Bag } from './ivayloYardKit'
import { LOW } from './lovechMainStand'
import { DARK, GREY, ORANGE, PALE } from './lovechYardKit'
import { sign } from './lovechYardTex'

const [X0, X1] = HOUSE.x
const [FACE, BACK] = HOUSE.z
const MID = (X0 + X1) / 2
const WIDTH = X1 - X0
/** the dark blocks at both sides of the front */
const SIDE = 7.5
const POST = 'flat|#e8702a'
const PANEL = 'flat|#4a4e57'

/** a band across x0..x1 standing out of a face at z */
const band = (bag: Bag, colour: string, x0: number, x1: number, y0: number, y1: number, z: number, deep = 0.1) =>
  bag.box(colour, [(x0 + x1) / 2, (y0 + y1) / 2, z], x1 - x0, y1 - y0, deep)

/** dark glass with thin mullions, and orange posts between every few of them */
function glazing(bag: Bag, x0: number, x1: number, y0: number, y1: number, z: number, out: 1 | -1, posts = 0) {
  band(bag, 'glass', x0, x1, y0, y1, z, 0.06)
  const n = Math.round((x1 - x0) / 1.2)
  for (let k = 0; k <= n; k++) {
    const x = x0 + (x1 - x0) * k / n
    const post = posts > 0 && k % posts === 0
    bag.box(post ? POST : PALE, [x, (y0 + y1) / 2, z + out * (post ? 0.14 : 0.05)], post ? 0.24 : 0.05, y1 - y0, post ? 0.2 : 0.04)
  }
}

export function buildHouse(bag: Bag) {
  // the body, and the low window row in front of it
  bag.box(GREY, [MID, 6.25, (FACE + BACK) / 2], WIDTH, 12.5, FACE - BACK)
  bag.box(GREY, [MID, LOW.h / 2, (LOW.z + FACE) / 2], WIDTH, LOW.h, LOW.z - FACE)
  band(bag, PALE, X0 - 0.2, X1 + 0.2, LOW.h, LOW.h + 0.15, (LOW.z + FACE) / 2, LOW.z - FACE + 0.3)
  glazing(bag, X0 + 0.4, X1 - 0.4, 2.75, 4.15, LOW.z + 0.01, 1)

  // first floor glass, the orange stripe, the grey band and the glazed top floor
  glazing(bag, X0 + SIDE, X1 - SIDE, 4.6, 7.1, FACE + 0.02, 1)
  band(bag, ORANGE, X0 + SIDE, X1 - SIDE, 7.15, 7.65, FACE + 0.12, 0.3)
  band(bag, PALE, X0 + SIDE, X1 - SIDE, 7.65, 8.8, FACE + 0.06, 0.2)
  glazing(bag, X0 + 0.3, X1 - 0.3, 9.6, 12.3, FACE + 0.02, 1, 3)
  for (const [x0, x1] of [[X0, X0 + SIDE], [X1 - SIDE, X1]]) {
    band(bag, DARK, x0, x1, LOW.h + 0.15, 9.1, FACE + 0.3, 0.6)
    for (const y of [5.1, 7.3]) band(bag, ORANGE, x0 - 0.02, x1 + 0.02, y, y + 0.6, FACE + 0.33, 0.62)
    band(bag, PALE, x0 - 0.1, x1 + 0.1, 9.1, 9.6, FACE + 0.45, 0.9)
  }
  // the round bay
  const bay = (r: number, h: number, y: number, colour: string) =>
    bag.add(colour, new CylinderGeometry(r, r, h, 20, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.45).translate(MID, y, FACE))
  bay(2.9, 2.7, 6, 'glass')
  bay(3.05, 0.5, 7.4, ORANGE)
  bay(3.05, 0.2, 4.65, PALE)
  for (let k = 0; k <= 6; k++) {
    const a = -Math.PI / 2 + Math.PI * k / 6
    bag.box(PALE, [MID + 2.92 * Math.sin(a), 6, FACE + 1.31 * Math.cos(a)], 0.07, 2.7, 0.07)
  }

  // the roof's broad edge
  bag.box(PANEL, [MID, 12.75, (FACE + BACK) / 2 + 0.2], WIDTH + 0.9, 0.55, FACE - BACK + 1.3)
  // four low slopes up to a short ridge
  const [w, e, n, s] = [X0 - 0.3, X1 + 0.3, BACK - 0.3, FACE + 0.7]
  const [mid, in4] = [(n + s) / 2, (s - n) / 2]
  const [low, ridge] = [13.02, 14.6]
  const slope = 'flat|#c9cbce'
  bag.quad(slope, [w, low, s], [e, low, s], [e - in4, ridge, mid], [w + in4, ridge, mid])
  bag.quad(slope, [e, low, n], [w, low, n], [w + in4, ridge, mid], [e - in4, ridge, mid])
  bag.quad('flat|#b4b7bb', [w, low, n], [w, low, s], [w + in4, ridge, mid], [w + in4, ridge, mid])
  bag.quad('flat|#b4b7bb', [e, low, s], [e, low, n], [e - in4, ridge, mid], [e - in4, ridge, mid])

  // the sides
  for (const [x, out] of [[X0, -1], [X1, 1]]) {
    for (const y of [5.1, 7.3]) bag.box(ORANGE, [x + out * 0.03, y + 0.3, (FACE + BACK) / 2], 0.05, 0.6, FACE - BACK - 0.4)
    for (let z = BACK + 2; z < FACE - 1.5; z += 2.6) bag.box('glass', [x + out * 0.03, 11, z], 0.05, 1.8, 1.7)
  }

  // the street side: the glazed hall on the left as seen from the street, stripes and windows on the right
  const rear = BACK - 0.03
  const hall = X0 + 13
  glazing(bag, hall, X1 - 0.6, 0.2, 8.4, rear, -1)
  for (const y of [2.8, 5.6]) band(bag, PALE, hall, X1 - 0.6, y, y + 0.08, rear - 0.05)
  band(bag, DARK, hall - 0.2, X1 - 0.4, 8.45, 8.9, rear - 0.3, 0.7)
  for (const y of [3.2, 7.2]) band(bag, ORANGE, X0, hall - 0.3, y, y + 0.7, rear, 0.08)
  for (let x = X0 + 2; x < hall - 1; x += 2.8) for (const y of [1.6, 5.3]) bag.box('glass', [x, y, rear], 1.3, 1.9, 0.06)
  const c = (hall + X1) / 2
  // read from the street, so its left is the larger x
  sign(bag, 'club', [c + 6.3, 9.7, rear - 0.05], [c - 6.3, 9.7, rear - 0.05])
}
