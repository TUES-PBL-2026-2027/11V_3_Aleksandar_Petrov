import { ExtrudeGeometry, Matrix4, Shape, Vector2, Vector3 } from 'three'
import { TIERS, WALL } from '../demo/bonchuk'
import { rowDepth, rowHeight, tierBack, tierFront } from '../stadium/geometry'
import { uvOf, type Picture } from './bonchukMainTex'
import type { Bag, V } from './ivayloYardKit'

export const { main } = TIERS
/** d metres behind the first row's line */
export const z = (d: number) => WALL.main - d
export const FRONT = z(tierFront(main))
export const BACK = z(tierBack(main))
/** the floor of the last row */
export const FLOOR = rowHeight(main, main.rows - 1)
/** the building's face behind the last row, its street wall and its outer ends */
export const FACE = BACK - 0.02
export const STREET = -72
export const END = 28.5

export const WHITE = 'flat|#e9ebe8'
export const STEEL = 'flat|#8d9394'
export const DARK = 'flat|#3a3f43'
export const FRAME = 'flat|#cfd3d2'
export const CLOTH = 'flat|#20307f'
export const RED = 'flat|#c8182c'
export const BLUE = 'flat|#20308f'
export const STONE = 'concrete|#c4c1b6'
export const PALE = 'concrete|#d9d2c2'

/** a box by its two corners */
export const block = (bag: Bag, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  bag.box(mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

/** a picture seen from the pitch side (`face` 1) or from the street (-1), its middle at x and its bottom at y */
export function board(bag: Bag, key: Picture, x: number, y: number, at: number, w: number, h: number, face: 1 | -1 = 1) {
  const [a, b] = [x - face * w / 2, x + face * w / 2]
  bag.quad('panel', [a, y, at], [b, y, at], [b, y + h, at], [a, y + h, at], uvOf(key))
}

/** a (z, y) outline, `thick` metres along x from x0 */
export function prism(bag: Bag, mat: string, x0: number, thick: number, outline: [z: number, y: number][]) {
  const g = new ExtrudeGeometry(new Shape(outline.map(([at, y]) => new Vector2(at, y))), { depth: thick, bevelEnabled: false })
  // shape x -> world z, extrusion -> world x
  g.applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0)).setPosition(x0, 0, 0))
  bag.add(mat, g)
}

/** the closed side of the steps, a thin wall at x */
export function stepSide(bag: Bag, x: number) {
  const out: [number, number][] = [[FRONT, 0], [FRONT, main.h0]]
  for (let r = 0; r < main.rows; r++) {
    out.push([z(rowDepth(main, r + 1)), rowHeight(main, r)])
    if (r < main.rows - 1) out.push([z(rowDepth(main, r + 1)), rowHeight(main, r + 1)])
  }
  out.push([BACK, 0])
  prism(bag, PALE, x - 0.03, 0.06, out)
}

/** posts and two rails going up the steps at x */
export function stepRail(bag: Bag, x: number, mat: string, up = 1) {
  const at = (r: number, lift: number): V => [x, rowHeight(main, r) + lift, z(rowDepth(main, r + 0.5))]
  for (let r = 0; r < main.rows; r++) bag.beam(mat, at(r, 0), at(r, up), 0.06)
  for (const lift of [up, up * 0.55]) bag.beam(mat, at(0, lift), at(main.rows - 1, lift), 0.06)
}

/** a level bar railing or gate from x0 to x1 */
export function bars(bag: Bag, mat: string, x0: number, x1: number, y: number, at: number, step = 0.16, h = 1.1) {
  const n = Math.max(1, Math.round((x1 - x0) / step))
  for (let i = 0; i <= n; i++) block(bag, mat, x0 + (x1 - x0) * i / n - 0.018, x0 + (x1 - x0) * i / n + 0.018, y, y + h, at - 0.018, at + 0.018)
  for (const lift of [0.12, h]) block(bag, mat, x0, x1, y + lift - 0.03, y + lift + 0.03, at - 0.03, at + 0.03)
}
