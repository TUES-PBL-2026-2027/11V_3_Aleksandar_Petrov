import { BufferAttribute, CylinderGeometry, Path as Hole, Shape, ShapeGeometry } from 'three'
import { CLUBHOUSE, CURVES, EAST_SEATS, INFIELD, SHAPE, TIERS, TUNNEL, WEST_SEATS, YARD } from '../demo/druzhba'
import { pathPoint, slotAt, slotLength, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import type { ClubBag, V } from './minyorClubKit'

export { CLUBHOUSE, CURVES, EAST_SEATS, INFIELD, SHAPE, TIERS, TUNNEL, WEST_SEATS, YARD }

// shared Surroundings plane sits at y = -0.6
export const GROUND = -0.6
export const FRONT_D = tierFront(TIERS.bare)
export const FRONT_H = TIERS.bare.h0
export const COV_FRONT_D = tierFront(TIERS.covered)
export const COV_WALL_Z = pathPoint(SHAPE, 'N', 0.5, COV_FRONT_D).z
export const COV_H = TIERS.covered.h0
export const BACK_D = tierBack(TIERS.bare)
export const TOP_Y = tierTop(TIERS.bare)
export const RIM_Y = TOP_Y + 0.04
export const RIM_OUT = BACK_D + YARD.rimWalk

// bowl arc centres from SHAPE
export const SOUTH_X = SHAPE.bends!.NW!.x
export const NORTH_X = SHAPE.bends!.NE!.x
export const CTR_Z = SHAPE.centerZ ?? 0
export const R_IN = INFIELD.trackInner

// NE/SE passage angles under the scoreboard
export const PASS_NE = CURVES.NE[CURVES.NE.length - 1] / 90
export const PASS_SE = CURVES.SE[0] / 90

// world bounds for the custom worn track texture
export const TRACK_UV = { x0: -94, x1: 96, z0: -52, z1: 52 }

export const northS = (x: number) => slotAt(SHAPE, 'N', x)
export const southS = (x: number) => slotAt(SHAPE, 'S', -x)

export function ringPt(slot: SlotId, s: number, d: number, y: number): V {
  const p = pathPoint(SHAPE, slot, s, d)
  return [p.x, y, p.z]
}

export function samplesOf(s0: number, s1: number, step: number, radius = SHAPE.r0): number[] {
  const arc = (s1 - s0) * (Math.PI / 2) * radius
  const n = Math.max(1, Math.round(Math.abs(arc) / step))
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n)
}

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
  const list = samplesOf(s0, s1, step, SHAPE.r0 + d0)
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

export function sweepRibbon(bag: ClubBag, name: string, pairs: [V, V][], tile = 14) {
  let u = 0
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1]
    const [a1, b1] = pairs[i]
    const du = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) / tile
    bag.quad(name, a0, a1, b1, b0, [u, 0, u + du, 1])
    u += du
  }
}

export function flatRect(
  bag: ClubBag,
  name: string,
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  uvScale?: [number, number],
) {
  if (uvScale) {
    bag.add(name, flatShape([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, [], uvScale))
    return
  }
  bag.quad(name, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
}

/** planar polygon at height y with optional holes and world-space UVs */
export function flatShape(
  points: [number, number][],
  y: number,
  holes: [number, number][][] = [],
  uvScale: [number, number] = [40, 40],
) {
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

/** planar polygon mapped to [0..1] across TRACK_UV bounds */
export function trackShape(points: [number, number][], y: number, holes: [number, number][][] = []) {
  const g = flatShape(points, y, holes)
  const at = g.getAttribute('position')
  const uv = new Float32Array(at.count * 2)
  const w = TRACK_UV.x1 - TRACK_UV.x0
  const h = TRACK_UV.z1 - TRACK_UV.z0
  for (let i = 0; i < at.count; i++) {
    uv[i * 2] = (at.getX(i) - TRACK_UV.x0) / w
    uv[i * 2 + 1] = 1 - (at.getZ(i) - TRACK_UV.z0) / h
  }
  g.setAttribute('uv', new BufferAttribute(uv, 2))
  return g
}

export function arcPts(cx: number, cz: number, r: number, a0: number, a1: number, steps = 40): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / steps
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)]
  })
}

export function ovalPts(r: number, steps = 44): [number, number][] {
  const north = arcPts(NORTH_X, CTR_Z, r, -Math.PI / 2, Math.PI / 2, steps)
  const south = arcPts(SOUTH_X, CTR_Z, r, Math.PI / 2, (3 * Math.PI) / 2, steps)
  return [...north, ...south]
}

export function lineSeg(bag: ClubBag, name: string, x0: number, z0: number, x1: number, z1: number, w: number, y: number) {
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  if (len < 1e-4) return
  const nx = (-dz / len) * (w / 2)
  const nz = (dx / len) * (w / 2)
  bag.quad(name, [x0 - nx, y, z0 - nz], [x1 - nx, y, z1 - nz], [x1 + nx, y, z1 + nz], [x0 + nx, y, z0 + nz])
}

export function slotLen(slot: SlotId, d: number) {
  return slotLength(SHAPE, slot, d)
}

export function tube(bag: ClubBag, name: string, [x, y, z]: V, r: number, h: number, { sides = 8, rTop = r } = {}) {
  bag.add(name, new CylinderGeometry(rTop, r, h, sides).translate(x, y, z))
}
