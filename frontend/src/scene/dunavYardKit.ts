import { BufferAttribute, CylinderGeometry, Path as Hole, Shape, ShapeGeometry } from 'three'
import { BESIDE, COVERED, CURVES, EAST_STAIRS, MASTS, ROOF, SPRINT, TIERS, TUNNEL } from '../demo/dunav'
import { pathPoint, rowDepth, rowHeight, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import type { ClubBag, V } from './minyorClubKit'

export { BESIDE, COVERED, CURVES, EAST_STAIRS, MASTS, ROOF, SPRINT, TIERS, TUNNEL }
export const { shape } = stadium
/** shared Surroundings plane sits at y = -0.6 */
export const GROUND = -0.6
export const FRONT_D = tierFront(TIERS.ring)
export const FRONT_H = TIERS.ring.h0
export const BACK_D = tierBack(TIERS.ring)
export const TOP_Y = tierTop(TIERS.ring)
export const WALK_Y = 5.15
export const WALK_W = 4

/** track inner kerb half-circles from the satellite, matching the D-end features */
export const TRK_S = -36.5
export const TRK_N = 41.7
export const R_IN = 36.3
export const LANES = 8
export const LANE_W = 1.22
export const R_OUT = R_IN + LANES * LANE_W
export const LAWN_X = stadium.dressing?.turf?.x ?? 54.2
export const LAWN_Z = stadium.dressing?.turf?.z ?? 36.3

export const northS = (x: number) => slotAt(shape, 'N', x)
export const southS = (x: number) => slotAt(shape, 'S', -x)

export function ringPt(slot: SlotId, s: number, d: number, y: number): V {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, y, p.z]
}

export function samplesOf(s0: number, s1: number, step: number, radius = shape.r0): number[] {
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

export function sweepRibbon(bag: ClubBag, name: string, pairs: [V, V][], tile = 12) {
  let u = 0
  for (let i = 1; i < pairs.length; i++) {
    const [a0, b0] = pairs[i - 1]
    const [a1, b1] = pairs[i]
    const du = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]) / tile
    bag.quad(name, a0, a1, b1, b0, [u, 0, u + du, 1])
    u += du
  }
}

export function flatRect(bag: ClubBag, name: string, x0: number, z0: number, x1: number, z1: number, y: number, uvScale?: [number, number]) {
  if (uvScale) {
    bag.add(name, flatShape([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, [], uvScale))
    return
  }
  bag.quad(name, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0])
}

/** planar polygon at height y with optional holes; world xz UVs scaled by uvScale */
export function flatShape(points: [number, number][], y: number, holes: [number, number][][] = [], uvScale: [number, number] = [90, 56]) {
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

export function arcPts(cx: number, r: number, a0: number, a1: number, steps = 48): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / steps
    return [cx + r * Math.cos(a), r * Math.sin(a)]
  })
}

export function ovalPts(r: number, steps = 56): [number, number][] {
  const north = arcPts(TRK_N, r, -Math.PI / 2, Math.PI / 2, steps)
  const south = arcPts(TRK_S, r, Math.PI / 2, (3 * Math.PI) / 2, steps)
  return [...north, ...south, north[0]]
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

export function tube(bag: ClubBag, name: string, [x, y, z]: V, r: number, h: number, { sides = 10, rTop = r } = {}) {
  bag.add(name, new CylinderGeometry(rTop, r, h, sides).translate(x, y, z))
}

export const notchCut = () => {
  const len = (shape.r0) * Math.PI / 2
  const mid = (CURVES.NE[0] + CURVES.NE[2]) / 180
  const half = Array.from({ length: SPRINT.rows }, (_, r) => (SPRINT.front - (SPRINT.front - SPRINT.back) * (r + 0.5) / SPRINT.rows) / len)
  return {
    sOuter0: mid - half[0],
    sInner0: mid - half[1],
    sInner1: mid + half[1],
    sOuter1: mid + half[0],
    dCut: rowDepth(TIERS.ring, SPRINT.rows) - (TIERS.ring.apron ?? 0),
    hCut: rowHeight(TIERS.ring, SPRINT.rows),
    hMid: rowHeight(TIERS.ring, 1),
  }
}
