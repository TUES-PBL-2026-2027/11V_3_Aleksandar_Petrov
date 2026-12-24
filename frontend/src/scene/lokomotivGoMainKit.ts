import { ExtrudeGeometry, Matrix4, Shape, Vector2, Vector3 } from 'three'
import { WALL } from '../demo/lokomotivGo'
import type { TierProfile } from '../stadium/types'
import { uvOf, type Picture } from './lokomotivGoMainTex'
import type { Bag } from './ivayloYardKit'

/** d metres behind the first row's line */
export const z = (d: number) => WALL.main - d
/** the height of a terrace's slope d metres back */
export const rake = (t: TierProfile, d: number) => t.h0 + Math.max(0, d - t.d0) / t.rowDepth * t.rise

/** the street behind the stand */
export const STREET = 6

export const WHITE = 'flat|#e8e9e6'
export const CREAM = 'flat|#d8cdb0'
/** its own material: it glows more than the rest, so the outer walls stay red at dusk */
export const RED = 'plaster'
export const CLUB = 'flat|#c5202b'
export const BLACK = 'flat|#1b1b1e'
export const GREY = 'flat|#8b9092'
export const YELLOW = 'flat|#e0a91c'
export const STONE = 'concrete|#c4c1b6'

/** a box by its two corners */
export const block = (bag: Bag, mat: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  bag.box(mat, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

/** a picture seen from the pitch side (`face` 1) or from the street (-1), its middle at x and its bottom at y */
export function board(bag: Bag, key: Picture, x: number, y: number, at: number, w: number, h: number, face: 1 | -1 = 1) {
  const [a, b] = [x - face * w / 2, x + face * w / 2]
  bag.quad('panel', [a, y, at], [b, y, at], [b, y + h, at], [a, y + h, at], uvOf(key))
}

/** a (z, y) outline, from x0 to x1 */
export function prism(bag: Bag, mat: string, x0: number, x1: number, outline: [z: number, y: number][]) {
  const g = new ExtrudeGeometry(new Shape(outline.map(([at, y]) => new Vector2(at, y))), { depth: x1 - x0, bevelEnabled: false })
  // shape x -> world z, extrusion -> world x
  g.applyMatrix4(new Matrix4().makeBasis(new Vector3(0, 0, 1), new Vector3(0, 1, 0), new Vector3(1, 0, 0)).setPosition(x0, 0, 0))
  bag.add(mat, g)
}

/** a window with a white frame on a wall facing `face` along z, `bays` panes wide */
export function glazing(bag: Bag, x0: number, x1: number, y0: number, y1: number, at: number, bays: number, face: 1 | -1 = 1) {
  const out = (d: number) => at + face * d
  bag.quad('glass', [x0, y0, out(0.02)], [x1, y0, out(0.02)], [x1, y1, out(0.02)], [x0, y1, out(0.02)])
  for (let i = 0; i <= bays; i++) {
    const x = x0 + (x1 - x0) * i / bays
    bag.box(WHITE, [x, (y0 + y1) / 2, out(0.05)], 0.08, y1 - y0, 0.07)
  }
  for (const y of [y0, y1]) bag.box(WHITE, [(x0 + x1) / 2, y, out(0.05)], x1 - x0 + 0.08, 0.08, 0.07)
}
