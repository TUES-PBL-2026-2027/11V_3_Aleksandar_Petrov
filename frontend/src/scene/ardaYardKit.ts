import { BufferAttribute, CylinderGeometry, Path as Hole, Shape, ShapeGeometry } from 'three'
import { BEND, BOARD, CURVES, MAIN, MASTS, RAMP, SIDE_STAIRS, TIERS } from '../demo/arda'
import { pathPoint, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import type { ClubBag, V } from './minyorClubKit'

export { BEND, BOARD, CURVES, MAIN, MASTS, RAMP, SIDE_STAIRS, TIERS }
export const { shape } = stadium

/** shared Surroundings plane sits at y = -0.6 */
export const GROUND = -0.6
export const FRONT_D = tierFront(TIERS.ring)
export const FRONT_H = TIERS.ring.h0
export const RING_BACK = tierBack(TIERS.ring)
export const RING_TOP = tierTop(TIERS.ring)
export const EAST_BACK = tierBack(TIERS.east)
export const EAST_TOP = tierTop(TIERS.east)
export const WALK_Y = 5.5
export const EAST_WALK_Y = 5.28
export const WALK_W = 12

/** track inner kerb from the satellite: straights z = -36.9 and 36.4, bends to x = -78.5 and 80 */
export const TRK_CZ = -0.25
export const R_IN = 36.65
export const TRK_S = -78.5 + R_IN
export const TRK_N = 80 - R_IN
export const LANES = 8
export const LANE_W = 1.22
export const R_OUT = R_IN + LANES * LANE_W
export const PITCH_HX = 55.5
export const PITCH_HZ = 37

/** curved bend slots' starting degrees matching arda.ts */
const START: Partial<Record<SlotId, number>> = { SE: 0, SW: 90, NW: 180, NE: 270 }
export const degS = (slot: SlotId, deg: number) => (deg - START[slot]!) / 90
export const northS = (x: number) => slotAt(shape, 'N', x)
export const southS = (x: number) => slotAt(shape, 'S', -x)

export function ringPt(slot: SlotId, s: number, d: number, y: number): V {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, y, p.z]
}

export function samplesOf(slot: SlotId, s0: number, s1: number, step: number, d = 0): number[] {
  const bend = shape.bends?.[slot]
  const span = bend ? Math.abs(s1 - s0) * (Math.PI / 2) * (bend.r0 + d) : Math.abs(s1 - s0) * 2 * shape.a
  const n = Math.max(1, Math.round(span / step))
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
  const list = samplesOf(slot, s0, s1, step, d0)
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

export function arcPts(cx: number, cz: number, r: number, a0: number, a1: number, steps = 48): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / steps
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)]
  })
}

export function trackOvalPts(r: number, steps = 56): [number, number][] {
  const north = arcPts(TRK_N, TRK_CZ, r, -Math.PI / 2, Math.PI / 2, steps)
  const south = arcPts(TRK_S, TRK_CZ, r, Math.PI / 2, (3 * Math.PI) / 2, steps)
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

/** watertight stepped terrace, stair or wedge joining two slot edges, with continuous front wall, apron and back */
export function steppedFill(
  bag: ClubBag,
  stepMat: string,
  tier: TierProfile,
  edgeA: (d: number) => [number, number],
  edgeB: (d: number) => [number, number],
  { lift = 0, subSteps = 2, backY = GROUND, wallFront = true } = {},
) {
  const quadD = (mat: string, d0: number, y0: number, d1: number, y1: number) => {
    const [ax0, az0] = edgeA(d0)
    const [bx0, bz0] = edgeB(d0)
    const [ax1, az1] = edgeA(d1)
    const [bx1, bz1] = edgeB(d1)
    const w = Math.hypot(bx0 - ax0, bz0 - az0)
    const len = Math.hypot(d1 - d0, y1 - y0)
    bag.quad(mat, [ax0, y0, az0], [bx0, y0, bz0], [bx1, y1, bz1], [ax1, y1, az1], [0, 0, w, len])
  }
  const fD = tierFront(tier)
  const bD = tierBack(tier)
  const topY = tierTop(tier)
  if (wallFront) {
    quadD('concrete', fD, -0.05, fD, tier.h0)
    quadD('concrete', fD, tier.h0, tier.d0, tier.h0)
  }
  const total = tier.rows * subSteps
  const sd = tier.rowDepth / subSteps
  const sr = tier.rise / subSteps
  for (let i = 0; i < total; i++) {
    const d0 = tier.d0 + i * sd - lift * 0.4
    const d1 = tier.d0 + (i + 1) * sd - lift * 0.4
    const y0 = tier.h0 + i * sr + lift
    const y1 = tier.h0 + (i + 1) * sr + lift
    if (i > 0) quadD(stepMat, d0, y0 - sr, d0, y0)
    else if (lift > 0) quadD(stepMat, d0, tier.h0, d0, y0)
    quadD(stepMat, d0, y0, d1, y0)
    if (i === total - 1) quadD('concrete', d1, y0, bD, topY)
    void y1
  }
  quadD('concrete', bD, topY, bD, backY)
}
