import { CatmullRomCurve3, Vector3 } from 'three'
import { BEND, CURVE, RING, TIERS, WALL } from '../demo/pirin'
import { pathPoint, tierBack, tierFront } from '../stadium/geometry'
import { stadium } from '../store'
import type { Bag, P, V } from './ivayloYardKit'

export const WHITE = 'flat|#dcdcd4'
export const PLASTER = 'flat|#cfccc2'
export const YELLOW = 'flat|#d5a91c'
export const PALE = 'flat|#d9c878'
export const STEEL = 'flat|#8b9096'
export const DARK = 'flat|#2b3033'
export const GREEN = 'flat|#0f5a3c'
export const CONCRETE = 'concrete|#bcb8ad'
/** main builds everything inside these x, behind the grass edge */
export const MAIN = { from: -67.3, to: 61.5, road: 12.9, back: -68 }
/** the middle the bend turns round */
export const PIVOT = { x: BEND.x, z: BEND.r0 - RING }

export const up = ([x, z]: P, y: number): V => [x, y, z]
export const range = (from: number, to: number, size: number) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / size))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}
/** `d` metres behind the first row's circle, `deg` clockwise from +x round the bend */
export function at(deg: number, d: number): P {
  const p = pathPoint(stadium.shape, 'NE', (deg + 90) / 90, d)
  return [p.x, p.z]
}
export const arc = (from: number, to: number, d: number, size = 2) => range(from, to, size).map((a) => at(a, d))

export const NEAR = { from: CURVE.start, to: CURVE.stair[0], t: TIERS.steps, front: tierFront(TIERS.steps), back: tierBack(TIERS.steps) }
export const FAR = { from: CURVE.stair[1], to: CURVE.end, t: TIERS.far, front: tierFront(TIERS.far), back: tierBack(TIERS.far) }
export const HOUSE = { from: NEAR.from + 2.8, to: NEAR.to - 0.3, depth: 4 }

/** the field wall, evenly spaced along a smooth line; `out` points away from the pitch */
const curve = new CatmullRomCurve3(WALL.map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
export const RIM = curve.getSpacedPoints(500).map((p, i, all) => {
  const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]]
  const len = Math.hypot(b.x - a.x, b.z - a.z) || 1
  return { p: [p.x, p.z] as P, out: [-(b.z - a.z) / len, (b.x - a.x) / len] as P }
})
export const off = ({ p, out }: (typeof RIM)[number], d: number): P => [p[0] + out[0] * d, p[1] + out[1] * d]

export const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
export const block = (bag: Bag, name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  bag.box(name, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

/** a fence along points that carry their own foot height: posts, two rails and thin bars, or a solid sheet */
export function fence(bag: Bag, points: V[], h: number, { key = YELLOW, gap = 0.17, post = 1.6, sheet = false } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    const mix = (t: number, y = 0): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t]
    for (const y of sheet ? [h] : [0.15, h]) bag.beam(key, mix(0, y), mix(1, y), 0.07)
    if (sheet) bag.quad(key, mix(0, 0.1), mix(1, 0.1), mix(1, h - 0.1), mix(0, h - 0.1))
    else for (let k = 1, n = Math.round(len / gap); k < n; k++) bag.beam(key, mix(k / n, 0.1), mix(k / n, h), 0.04)
    for (let k = 0, n = Math.max(1, Math.round(len / post)); k <= n; k++) bag.beam(key, mix(k / n), mix(k / n, h + 0.08), 0.12)
  }
}
