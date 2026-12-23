import { BufferAttribute, CylinderGeometry, Shape, ShapeGeometry, Vector2 } from 'three'
import { TIERS } from '../demo/lazur'
import { rowHeight, tierBack, tierFront } from '../stadium/geometry'
import type { ClubBag, V } from './minyorClubKit'

/** the shared ground round every stadium */
export const GROUND = -0.62

/** one curve: its circle, its terrace and the walk behind the last row */
const curve = (side: -1 | 1, cx: number, tier: typeof TIERS.west, walk: number) => ({
  side, cx, tier, walk,
  front: 58 + tierFront(tier),
  back: 58 + tierBack(tier),
  top: rowHeight(tier, tier.rows - 1),
})
export const WEST = curve(-1, -30.8, TIERS.west, 4)
export const EAST = curve(1, 30, TIERS.east, 2)
export type Curve = typeof WEST

/** a point `r` metres from a curve's centre, `deg` off the long axis, negative towards the north */
export function polar(c: Curve, r: number, deg: number, y: number): V {
  const a = deg * Math.PI / 180
  return [c.cx + c.side * r * Math.cos(a), y, r * Math.sin(a)]
}
/** degrees that `metres` take up at radius `r` */
export const degrees = (metres: number, r: number) => metres / r * 180 / Math.PI

export const stations = (a0: number, a1: number, r: number, step: number) => {
  const n = Math.max(1, Math.round((a1 - a0) / degrees(step, r)))
  return Array.from({ length: n + 1 }, (_, i) => a0 + (a1 - a0) * i / n)
}

/** a sheet swept along a curve from (r0, y0) to (r1, y1); `tile` metres of arc per texture repeat */
export function sweepArc(bag: ClubBag, name: string, c: Curve, a0: number, a1: number, [r0, y0]: number[], [r1, y1]: number[], tile = 1, step = 2.5) {
  const list = stations(a0, a1, r0, step)
  const u = (a: number) => (a - a0) / degrees(tile, r0)
  for (let i = 1; i < list.length; i++) {
    const [p, q] = [list[i - 1], list[i]]
    bag.quad(name, polar(c, r0, p, y0), polar(c, r0, q, y0), polar(c, r1, q, y1), polar(c, r1, p, y1), [u(p), 0, u(q), 1])
  }
}

export function flatRect(bag: ClubBag, name: string, x0: number, z0: number, x1: number, z1: number, y: number) {
  bag.quad(name, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
}

/** a flat sheet of any outline; uv is ground metres over 90 by 56, what the mottled pictures cover */
export function flatShape(points: [number, number][], y: number) {
  const g = new ShapeGeometry(new Shape(points.map(([x, z]) => new Vector2(x, -z)))).rotateX(-Math.PI / 2).translate(0, y, 0)
  const at = g.getAttribute('position')
  g.setAttribute('uv', new BufferAttribute(new Float32Array(Array.from({ length: at.count }, (_, i) => [at.getX(i) / 90, at.getZ(i) / 56]).flat()), 2))
  return g
}

export function tube(bag: ClubBag, name: string, [x, y, z]: V, r: number, h: number, { sides = 24, open = false, sx = 1, sz = 1 } = {}) {
  bag.add(name, new CylinderGeometry(r, r, h, sides, 1, open).scale(sx, 1, sz).translate(x, y, z))
}
