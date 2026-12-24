import { ExtrudeGeometry, Matrix4, Shape, Vector2, Vector3 } from 'three'
import { MAIN, RING, TIERS } from '../demo/hebar'
import { rowDepth, rowHeight, tierBack, tierFront } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import type { Bag, V } from './ivayloYardKit'
import { uvOf, type Picture } from './hebarMainTex'

export const { main, screen } = TIERS
/** d metres behind the first row's line */
export const z = (d: number) => -(RING + d)
export const FRONT = tierFront(main)
export const BACK = tierBack(main)
/** the gallery's floor and back wall */
export const FLOOR = rowHeight(main, main.rows)
export const GALLERY = -51.8
export const [X0, X1] = [MAIN.roofed[0], 20.1]
export const PASSAGE = MAIN.passage + 0.01
/** the roof's underside-to-top line: front edge 7.6 m up, back edge 6.6 */
export const ROOF = { front: -43.3, back: -52.3, hFront: 7.6, hBack: 6.6 }
export const roofY = (at: number) => ROOF.hFront + (at - ROOF.front) / (ROOF.front - ROOF.back) * (ROOF.hFront - ROOF.hBack)

export const STONE = 'concrete|#b9bcba'
export const DARK = 'flat|#3b4143'
export const STEEL = 'flat|#8d9394'
export const SILVER = 'flat|#c3c8c8'
export const WHITE = 'flat|#e6eae8'
export const PANEL = 'flat|#c4c8c4'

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

/** the closed side of a terrace under its steps, a thin wall at x */
export function stepSide(bag: Bag, x: number, p: TierProfile, mat = STONE) {
  const out: [number, number][] = [[z(FRONT), 0], [z(FRONT), p.h0]]
  for (let r = 0; r < p.rows; r++) {
    out.push([z(rowDepth(p, r + 1)), rowHeight(p, r)])
    if (r < p.rows - 1) out.push([z(rowDepth(p, r + 1)), rowHeight(p, r + 1)])
  }
  out.push([z(tierBack(p)), 0])
  prism(bag, mat, x - 0.03, 0.06, out)
}

/** posts and a handrail going up a terrace's steps at x */
export function stepRail(bag: Bag, x: number, p: TierProfile, up = 1.1) {
  const at = (r: number, lift: number): V => [x, rowHeight(p, r) + lift, z(rowDepth(p, r + 0.5))]
  for (let r = 0; r < p.rows; r++) bag.beam(DARK, at(r, 0), at(r, up), 0.06)
  for (const lift of [up, up * 0.55]) bag.beam(DARK, at(0, lift), at(p.rows - 1, lift), 0.06)
}

/** a level railing from x0 to x1 */
export function rail(bag: Bag, x0: number, x1: number, y: number, at: number, mat = DARK) {
  const n = Math.max(1, Math.round((x1 - x0) / 1.4))
  for (let i = 0; i <= n; i++) bag.box(mat, [x0 + (x1 - x0) * i / n, y + 0.55, at], 0.06, 1.1, 0.06)
  for (const lift of [0.6, 1.1]) bag.box(mat, [(x0 + x1) / 2, y + lift, at], x1 - x0, 0.05, 0.05)
}
