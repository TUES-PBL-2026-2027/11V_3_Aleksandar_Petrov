import { pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import type { Bag, P, V } from './ivayloYardKit'

export const WHITE = 'flat|#d6d8d4'
export const STEEL = 'flat|#8b9298'
export const DARK = 'flat|#2e3436'
export const GREEN = 'flat|#1d6b50'

export const up = ([x, z]: P, y: number): V => [x, y, z]
export const range = (from: number, to: number, size: number) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / size))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}
/** `d` metres behind the first row's circle, `deg` clockwise from +x round the bend */
export function at(deg: number, d: number): P {
  const p = pathPoint(stadium.shape, deg < 0 ? 'NE' : 'SE', (deg < 0 ? deg + 90 : deg) / 90, d)
  return [p.x, p.z]
}
export const arc = (from: number, to: number, d: number, size = 2) => range(from, to, size).map((a) => at(a, d))
export const block = (bag: Bag, name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  bag.box(name, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

/** posts, rails and thin bars along points that carry their own foot height; `bars: 0` leaves it open */
export function fence(bag: Bag, points: V[], h: number, { key = WHITE, bars = 0.25, post = 2, thick = 0.08 } = {}) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    const mix = (t: number, y: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + y, a[2] + (b[2] - a[2]) * t]
    for (const y of [h * 0.12, h]) bag.beam(key, mix(0, y), mix(1, y), thick * 0.7)
    if (bars) for (let k = 1, n = Math.round(len / bars); k < n; k++) bag.beam(key, mix(k / n, h * 0.12), mix(k / n, h), thick * 0.4)
    for (let k = 0, n = Math.max(1, Math.round(len / post)); k <= n; k++) bag.beam(key, mix(k / n, 0), mix(k / n, h + 0.05), thick)
  }
}
