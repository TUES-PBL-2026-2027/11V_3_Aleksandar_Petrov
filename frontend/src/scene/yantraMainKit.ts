import { BENDS, STAIRS, TIERS } from '../demo/yantra'
import { pathPoint, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import type { P, V } from './ivayloYardKit'

/** a place along the one stand: degrees round a bend, or x on the straight */
export type Slot = 'NW' | 'N' | 'NE'
const START = { NW: 180, NE: -90 }
export const sOf = (slot: Slot, v: number) => (slot === 'N' ? slotAt(stadium.shape, 'N', v) : (v - START[slot]) / 90)
/** d metres behind the first row's circle */
export function at(slot: Slot, v: number, d: number): P {
  const p = pathPoint(stadium.shape, slot, sOf(slot, v), d)
  return [p.x, p.z]
}
export const up = ([x, z]: P, y: number): V => [x, y, z]
export const range = (from: number, to: number, size: number) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / size))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}
export const line = (slot: Slot, from: number, to: number, d: number, size = slot === 'N' ? 4 : 3) => range(from, to, size).map((v) => at(slot, v, d))
/** metres along the arc or straight turned into the units of v */
export const perMetre = (slot: Slot, d = 0) => (slot === 'N' ? 1 : 180 / Math.PI / (BENDS[slot].r0 + d))

/** what stands at a stretch of the line; `gap` is the yellow way in, which keeps the height of its neighbour */
export interface Seg { slot: Slot; from: number; to: number; low: TierProfile; high?: TierProfile; gap?: boolean }
const { low, high, middle, lowTen, lowSix, highBare } = TIERS
const seg = (slot: Slot, from: number, to: number, l: TierProfile, h?: TierProfile, gap?: boolean): Seg => ({ slot, from, to, low: l, high: h, gap })
export const SEGS: Seg[] = [
  seg('NW', 157.5, 185, lowSix), seg('NW', 185, 205, lowTen), seg('NW', 205, 215, low), seg('NW', 215, 244.3, low, highBare), seg('NW', 244.3, 270, low, high),
  seg('N', BENDS.NW.x, STAIRS[1], low, high), seg('N', STAIRS[1], STAIRS[2], low, middle), seg('N', STAIRS[2], BENDS.NE.x, low, high),
  seg('NE', -90, -62, low, high), seg('NE', -62, -45, low, highBare), seg('NE', -45, -31, low), seg('NE', -31, 2.7, lowTen), seg('NE', 2.7, 6.5, lowTen, undefined, true), seg('NE', 6.5, 26, lowSix),
]
export const backOf = (s: Seg) => tierBack(s.high ?? s.low)
export const topOf = (s: Seg) => tierTop(s.high ?? s.low)
export const FRONT = tierFront(low)
/** the top of the front wall */
export const WALL = low.h0
/** the track's edge clockwise: the front wall of the stand, then the open rim */
export const RIM: P[] = [[83.4, 25], [76, 36], [67, 44.5], [60, 46], [-75, 46], [-79, 37], [-82, 27]]
export const EDGE: P[] = [...SEGS.flatMap((s) => line(s.slot, s.from, s.to, FRONT)), ...RIM]
