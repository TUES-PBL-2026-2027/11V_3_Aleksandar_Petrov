import { ShapeUtils, Vector2, Vector3 } from 'three'
import { MAIN_END, RING, ROOF, TIERS, ivaylo } from '../demo/ivaylo'
import { rowDepth, rowHeight, tierBack, tierFront } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { Pile } from './minyorStandsKit'

export { Pile }
export const A = ivaylo.shape.a
const CZ = ivaylo.shape.centerZ!
export const rad = (deg: number) => deg * Math.PI / 180
/** metres along the front row from the middle, running on round both bends */
export const S = (deg: number) => A + rad(deg) * RING
export const END = S(MAIN_END)
/** the same for a length measured at depth d, so things keep their size round the bends */
export const sAt = (m: number, d: number) => Math.abs(m) <= A ? m : Math.sign(m) * (A + (Math.abs(m) - A) * RING / (RING + d))

export function at(s: number, d: number, y: number) {
  if (Math.abs(s) <= A) return new Vector3(s, y, CZ - RING - d)
  const t = (Math.abs(s) - A) / RING
  return new Vector3(Math.sign(s) * (A + (RING + d) * Math.sin(t)), y, CZ - (RING + d) * Math.cos(t))
}

export function stations(s0: number, s1: number, step = 1.5) {
  const cuts = [s0, ...[-A, A].filter((c) => c > s0 && c < s1), s1]
  return cuts.slice(1).flatMap((b, i) => {
    const a = cuts[i]
    const n = Math.abs((a + b) / 2) > A ? Math.max(1, Math.ceil((b - a) / step)) : 1
    return Array.from({ length: n + (i === cuts.length - 2 ? 1 : 0) }, (_, k) => a + (b - a) * k / n)
  })
}

export type Outline = [d: number, y: number][]

/** a solid with a (depth, height) outline running from s0 to s1 */
export function prism(pile: Pile, s0: number, s1: number, outline: Outline, colour: string) {
  const list = stations(s0, s1)
  for (let i = 1; i < list.length; i++) {
    outline.forEach(([d, y], k) => {
      const [d2, y2] = outline[(k + 1) % outline.length]
      pile.quad(at(list[i - 1], d, y), at(list[i], d, y), at(list[i], d2, y2), at(list[i - 1], d2, y2), colour)
    })
  }
  const tris = ShapeUtils.triangulateShape(outline.map(([d, y]) => new Vector2(d, y)), [])
  for (const s of [s0, s1]) for (const tri of tris) pile.tri(tri.map((i) => at(s, ...outline[i])), undefined, colour)
}

export const box = (pile: Pile, s0: number, s1: number, d0: number, d1: number, y0: number, y1: number, colour: string) =>
  prism(pile, s0, s1, [[d0, y0], [d1, y0], [d1, y1], [d0, y1]], colour)

/** a picture on an upright board; faces the pitch, or away from it with `back` */
export function card(pile: Pile, s: number, d: number, y0: number, y1: number, width: number, [u0, v0, u1, v1]: number[], back = false) {
  const half = sAt(A + width / 2, d) - A
  const bend = Math.abs(s) > A ? half : width / 2
  const [l, r] = back ? [s + bend, s - bend] : [s - bend, s + bend]
  pile.quad(at(l, d, y0), at(r, d, y0), at(r, d, y1), at(l, d, y1), undefined, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
}

/** posts and two rails along a line of feet */
export function rail(pile: Pile, feet: Vector3[], height: number, colour: string, mid = true) {
  const up = (p: Vector3, h: number) => p.clone().setY(p.y + h)
  feet.forEach((p, i) => {
    pile.beam(p, up(p, height), 0.05, 0.05, colour)
    const q = feet[i + 1]
    if (!q) return
    pile.beam(up(p, height), up(q, height), 0.06, 0.06, colour)
    if (mid) pile.beam(up(p, height / 2), up(q, height / 2), 0.035, 0.035, colour)
  })
}

/** the top of a terrace from its front face to the wall behind its last row */
export function terrace(t: TierProfile, rows = t.rows): Outline {
  const p: Outline = [[tierFront(t), t.h0], [rowDepth(t, 1), t.h0]]
  for (let r = 1; r < rows; r++) p.push([rowDepth(t, r), rowHeight(t, r)], [rowDepth(t, r + 1), rowHeight(t, r)])
  return p
}

export const { lower, castle, upper } = TIERS
/** where the lower rows stop and the walk of the upper ones begins */
export const GAP = [tierBack(lower), tierFront(upper)] as const
/** the rooms' windows, just behind the wall of the last row */
export const ROOM = tierBack(upper) + 0.32

/** underside of the canopy: highest at the front, a little hollow */
export function soffit(d: number) {
  const t = (d - ROOF.d[0]) / (ROOF.d[1] - ROOF.d[0])
  return ROOF.under[0] + (ROOF.under[1] - ROOF.under[0]) * t + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)))
}

export const C = {
  concrete: '#b4b0a6', pale: '#c6c2b8', wall: '#a9a8a4', grey: '#8d8c8a', plaster: '#bdbcb8',
  white: '#e6e5e2', purple: '#5b3fa8', deep: '#4a3290', dark: '#2b2150', yellow: '#e0b92c',
  steel: '#a6abb0', felt: '#625955', rib: '#cbc8c0', roof: '#dddbd5', asphalt: '#45474c', grass: '#6a7d58', paving: '#aaa79f',
  glass: '#1b222e', lamp: '#2c2e33', joint: '#55514c', pane: '#46546e',
}

export interface Piles { solid: Pile; rear: Pile; glass: Pile; shell: Pile; signs: Pile }
