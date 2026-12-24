import { BENDS, TIERS, WALL } from '../demo/bonchuk'
import { pathPoint, rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { range } from './hebarYardKit'
import type { Bag, P, V } from './ivayloYardKit'

export type Bend = keyof typeof BENDS
const START = { NE: -90, SE: 0, SW: 90, NW: 180 }
/** `d` metres behind the front wall, at `deg` clockwise from +x round that bend */
export function at(slot: Bend, deg: number, d: number): P {
  const p = pathPoint(stadium.shape, slot, (deg - START[slot]) / 90, d)
  return [p.x, p.z]
}

/** a stretch of stand: the line `d` metres behind its front wall, and what stands there */
export interface Run { line: (d: number) => P[]; tier: TierProfile; path: number }
const arc = (slot: Bend, from: number, to: number, tier: TierProfile, path: number): Run =>
  ({ tier, path, line: (d) => range(from, to, 2.5).map((a) => at(slot, a, d)) })
const straight = (tier: TierProfile, path: number, a: (d: number) => P, b: (d: number) => P): Run =>
  ({ tier, path, line: (d) => [a(d), b(d)] })

export const makeRuns = () => ({
  left: arc('NW', 171.6, 274, TIERS.side, 1.5),
  a1: straight(TIERS.side, 1.5, (d) => at('NW', 274, d), (d) => [-30, WALL.main - d]),
  a5: straight(TIERS.bare, 1, (d) => [29.5, WALL.main - d], (d) => [46, WALL.main - d]),
  right: arc('NE', -90, 4.5, TIERS.bare, 1),
  g34: arc('SE', 5.5, 63.6, TIERS.steps, 1.2),
  b1: arc('SE', 63.6, 86.6, TIERS.far, 1.2),
  far: straight(TIERS.far, 1.2, (d) => at('SE', 86.6, d), (d) => at('SW', 98.7, d)),
  b9: arc('SW', 98.7, 113.6, TIERS.long, 1.2),
  deep: arc('SW', 113.6, 174.5, TIERS.deep, 1.2),
})

export const face = (t: TierProfile) => tierFront(t)
export const walkY = (t: TierProfile) => t.h0 - (t.fascia ?? 0)
export const back = (t: TierProfile) => tierBack(t)
export const top = (t: TierProfile) => tierTop(t)

/** the closed radial end of a stand: walk, every row, the path and the earth behind */
export function endCap(bag: Bag, line: (d: number) => P, t: TierProfile, path: number, slope: number) {
  const side = (d0: number, y0: number, d1: number, y1: number, key = 'flat|#8f8b80') => {
    const [a, b] = [line(d0), line(d1)]
    bag.quad(key, [a[0], -0.04, a[1]], [b[0], -0.04, b[1]], [b[0], y1, b[1]], [a[0], y0, a[1]])
  }
  const walk = Math.max(walkY(t), 0.9)
  side(0, walk, face(t), walk)
  side(face(t), t.h0, rowDepth(t, 0), t.h0)
  for (let r = 0; r < t.rows; r++) side(rowDepth(t, r), rowHeight(t, r), rowDepth(t, r + 1), rowHeight(t, r))
  side(back(t), top(t), back(t) + path, top(t))
  side(back(t) + path, top(t), back(t) + path + slope, -0.03, 'land|#6f6a42')
}

export const lift = ([x, z]: P, y: number): V => [x, y, z]
