import { BufferAttribute, CylinderGeometry, Path as Hole, Shape, ShapeGeometry } from 'three'
import { CURVES, FAR_ENDS, TIERS } from '../demo/beroe'
import { pathPoint, rowDepth, rowHeight, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import type { ClubBag, V } from './minyorClubKit'

export const { shape } = stadium
/** the shared Surroundings ground plane sits at y = -0.6 */
export const GROUND = -0.6
export const FRONT_D = tierFront(TIERS.ring)
export const FRONT_H = TIERS.ring.h0

export function ringPt(slot: SlotId, s: number, d: number, y: number): V {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, y, p.z]
}

/** sample fractions from s0 to s1 along a slot */
export function samplesOf(s0: number, s1: number, step: number, radius = shape.r0): number[] {
  const arc = (s1 - s0) * (Math.PI / 2) * radius
  const n = Math.max(1, Math.round(Math.abs(arc) / step))
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n)
}

/** sweep a quad strip along a curve slot between two (d, y) edges */
export function sweepSlot(
  bag: ClubBag,
  name: string,
  slot: SlotId,
  s0: number,
  s1: number,
  [d0, y0]: [number, number],
  [d1, y1]: [number, number],
  { tile = 1, step = 2.4, uvV = [0, 1] as [number, number] } = {},
) {
  const list = samplesOf(s0, s1, step, shape.r0 + d0)
  let u = 0
  for (let i = 1; i < list.length; i++) {
    const a = ringPt(slot, list[i - 1], d0, y0)
    const b = ringPt(slot, list[i], d0, y0)
    const c = ringPt(slot, list[i], d1, y1)
    const d = ringPt(slot, list[i - 1], d1, y1)
    const du = Math.hypot(b[0] - a[0], b[2] - a[2]) / tile
    bag.quad(name, a, b, c, d, [u, uvV[0], u + du, uvV[1]])
    u += du
  }
}

/** sweep a variable-profile quad strip along an array of [innerPt, outerPt] pairs */
export function sweepRibbon(bag: ClubBag, name: string, pairs: [V, V][], tile = 10) {
  let u = 0
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1]
    const [a1, b1] = pairs[i]
    const du = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) / tile
    bag.quad(name, a0, a1, b1, b0, [u, 0, u + du, 1])
    u += du
  }
}

export function flatRect(bag: ClubBag, name: string, x0: number, z0: number, x1: number, z1: number, y: number) {
  bag.quad(name, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
}

/** planar polygon at height y with optional holes; world xz UVs scaled by uvScale */
export function flatShape(points: [number, number][], y: number, holes: [number, number][][] = [], uvScale = [90, 56]) {
  const toPath = <T extends Shape | Hole>(into: T, pts: [number, number][]) => {
    pts.forEach(([x, z], i) => (i ? into.lineTo(x, -z) : into.moveTo(x, -z)))
    return into
  }
  const poly = toPath(new Shape(), points)
  for (const h of holes) poly.holes.push(toPath(new Hole(), h))
  const g = new ShapeGeometry(poly, 1).rotateX(-Math.PI / 2).translate(0, y, 0)
  const at = g.getAttribute('position')
  const uv = new Float32Array(at.count * 2)
  for (let i = 0; i < at.count; i++) {
    uv[i * 2] = at.getX(i) / uvScale[0]
    uv[i * 2 + 1] = at.getZ(i) / uvScale[1]
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
}

export function tube(bag: ClubBag, name: string, [x, y, z]: V, r: number, h: number, { sides = 12, rTop = r } = {}) {
  bag.add(name, new CylinderGeometry(rTop, r, h, sides).translate(x, y, z))
}

/** rows count and back depth/top of a ring curve block */
export function ringProfile(rows: number) {
  const p = { ...TIERS.ring, rows }
  return { rows, back: tierBack(p), top: tierTop(p) }
}

/** ordered segments of a curve from CURVES with exact [s0, s1, rows] */
export function curveArcs(slot: 'NW' | 'NE' | 'SE' | 'SW', fromDeg = 0) {
  const list = CURVES[slot]
  return list.map(([to, rows], i) => ({
    slot,
    a0: i ? list[i - 1][0] : fromDeg,
    a1: to,
    s0: (i ? list[i - 1][0] : fromDeg) / 90,
    s1: to / 90,
    ...ringProfile(rows),
  }))
}

export const S_EAST_END = slotAt(shape, 'S', -FAR_ENDS[1])
export const S_WEST_START = slotAt(shape, 'S', -FAR_ENDS[0])

/** close a radial step wall between two blocks of different row counts */
export function closeRadialStep(bag: ClubBag, name: string, slot: SlotId, s: number, rLo: number, rHi: number) {
  const [lo, hi] = [Math.min(rLo, rHi), Math.max(rLo, rHi)]
  if (lo === hi) return
  for (let r = lo; r < hi; r++) {
    const d0 = rowDepth(TIERS.ring, r)
    const d1 = rowDepth(TIERS.ring, r + 1)
    const yTop = rowHeight(TIERS.ring, r)
    const yBot = Math.max(GROUND, yTop - TIERS.ring.fascia - 1.2)
    bag.quad(name, ringPt(slot, s, d0, yBot), ringPt(slot, s, d1, yBot), ringPt(slot, s, d1, yTop), ringPt(slot, s, d0, yTop))
  }
}
