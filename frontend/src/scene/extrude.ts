import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import { AISLE_HALF, PARAPET, isCorner, slotLength, SLOTS, pathPoint, rowDepth, rowHeight, samples, stairAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Block, BowlShape, Edge, SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { bowlLight } from './bowlLight'

/** painted width of an aisle step's edge */
const NOSING = 0.1

export type Profile = [d: number, y: number][]

/** `color`, where present, takes the baked contact shade */
type Out = { pos: number[]; uv: number[]; color?: number[] }

/** the highest seat row of the venue, and how much light is left up there; the chairs dim by the same rule */
export const STAND_TOP = Math.max(...stadium.blocks.map((b) => tierTop(b.profile)))
export const UPPER_LIGHT = 0.58
const heightLight = (y: number) => {
  const t = Math.min(1, Math.max(0, y / STAND_TOP))
  return 1 - (1 - UPPER_LIGHT) * t * t * (3 - 2 * t)
}

export function concreteLight(x: number, y: number, z: number) {
  const wear = 0.94 + 0.085 * Math.sin(0.39 * x + 0.29 * z) * Math.cos(0.31 * z - 0.26 * x + 0.12 * y)
  return heightLight(y) * bowlLight(x, y, z) * wear
}

/** contact shade at both ends of a profile edge: dark at the back of a tread and the foot of a riser or wall */
function contact(dd: number, dy: number, rear: number): [number, number] {
  // caps and other narrow tops catch the light
  if (Math.abs(dd) >= Math.abs(dy)) return dd < 0 ? [0.36, 0.48] : dd < 0.5 ? [1, 1] : [0.95, rear]
  const [foot, lip] = Math.abs(dy) < 0.7 ? [0.4, 0.78] : [0.42, 0.95]
  return dy > 0 ? [foot, lip] : [lip, foot]
}

/** an opening in a terrace's front wall: the slot range it spans and the height it reaches, leaving a lintel above */
export interface Hole { s0: number; s1: number; top: number }

const outside = (a: number, b: number, hole?: Hole | null): [number, number][] => (
  hole ? ([[a, Math.min(b, hole.s0)], [Math.max(a, hole.s1), b]] as [number, number][]).filter(([x, y]) => y > x) : [[a, b]]
)

/** sweeps a (depth, height) profile along a slot range of the bowl ring; uvs are metres (along the ring, along the profile). the first profile edge, the front wall, skips `hole` */
function sweep(out: Out, shape: BowlShape, slot: SlotId, s0: number, s1: number, profile: Profile, closed: boolean, hole?: Hole | null, rear = 0.32, seatedRow?: (r: number) => boolean | undefined) {
  const spans = out.color && !isCorner(slot) ? Math.ceil(slotLength(shape, slot, 0) * (s1 - s0) / 5) : 1
  const ss = spans > 1 ? Array.from({ length: spans + 1 }, (_, i) => s0 + (s1 - s0) * i / spans) : samples(slot, s0, s1)
  const edges = closed ? profile.length : profile.length - 1
  const along = [0]
  for (let i = 1; i < ss.length; i++) {
    const p = pathPoint(shape, slot, ss[i - 1], 0)
    const q = pathPoint(shape, slot, ss[i], 0)
    along.push(along[i - 1] + Math.hypot(q.x - p.x, q.z - p.z))
  }
  const across = [0]
  for (let e = 0; e < edges; e++) {
    const [d0, y0] = profile[e]
    const [d1, y1] = profile[(e + 1) % profile.length]
    across.push(across[e] + Math.hypot(d1 - d0, y1 - y0))
  }
  for (let i = 0; i < ss.length - 1; i++) {
    for (let e = 0; e < edges; e++) {
      const [d0, y0] = profile[e]
      const [d1, y1] = profile[(e + 1) % profile.length]
      const chairRow = e % 2 === 1 && y0 === y1 && d1 > d0 ? seatedRow?.((e - 1) / 2) : undefined
      const [near, far] = chairRow ? [1.05, rear] : contact(d1 - d0, y1 - y0, chairRow === false ? 0.7 : rear)
      const face = (sa: number, sb: number, da: number, db: number, ya: number, uva: number, uvb: number, oa: number, ob: number) => {
        const [ta, tb] = [(sa - ss[i]) / (ss[i + 1] - ss[i]), (sb - ss[i]) / (ss[i + 1] - ss[i])]
        const a = pathPoint(shape, slot, sa, da)
        const b = pathPoint(shape, slot, sb, da)
        const c = pathPoint(shape, slot, sb, db)
        const d = pathPoint(shape, slot, sa, db)
        out.pos.push(a.x, ya, a.z, b.x, ya, b.z, c.x, y1, c.z, a.x, ya, a.z, c.x, y1, c.z, d.x, y1, d.z)
        const [u0, u1] = [along[i] + (along[i + 1] - along[i]) * ta, along[i] + (along[i + 1] - along[i]) * tb]
        out.uv.push(u0, uva, u1, uva, u1, uvb, u0, uva, u1, uvb, u0, uvb)
        if (out.color) {
          const light = (p: typeof a, y: number, occlusion: number) => Math.max(0.15, occlusion * concreteLight(p.x, y, p.z))
          const [l0, l1, l2, l3] = [light(a, ya, oa), light(b, ya, oa), light(c, y1, ob), light(d, y1, ob)]
          for (const l of [l0, l1, l2, l0, l2, l3]) out.color.push(l, l, l)
        }
      }
      const quad = (sa: number, sb: number, ya: number) => {
        const [v0, v1] = [across[e] + ya - y0, across[e + 1]]
        if (chairRow) {
          // one soft band under the pan and its rear brackets, shared across the row
          const under = d0 + (d1 - d0) * 0.58
          const uv = v0 + (v1 - v0) * 0.58
          face(sa, sb, d0, under, ya, v0, uv, near, 0.44)
          face(sa, sb, under, d1, ya, uv, v1, 0.44, far)
        } else {
          face(sa, sb, d0, d1, ya, v0, v1, ya > y0 ? near * 0.64 : near, far)
        }
      }
      const [sa, sb] = [ss[i], ss[i + 1]]
      if (e > 0 || !hole) {
        quad(sa, sb, y0)
        continue
      }
      for (const [x, y] of outside(sa, sb, hole)) quad(x, y, y0)
      const [x, y] = [Math.max(sa, hole.s0), Math.min(sb, hole.s1)]
      if (y > x) quad(x, y, y0 + hole.top)
    }
  }
}

function toGeometry({ pos, uv, color }: Out) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  if (color) g.setAttribute('color', new Float32BufferAttribute(color, 3))
  g.computeVertexNormals()
  return g
}

/** stepped terrace: fascia, treads and risers, parapet, back wall and (for raised tiers) a soffit */
export function tierProfile(t: TierProfile): Profile {
  const front = tierFront(t)
  const p: Profile = [[front, t.h0 - t.fascia], [front, t.h0]]
  for (let r = 0; r < t.rows; r++) {
    p.push([rowDepth(t, r + 1), rowHeight(t, r)])
    if (r < t.rows - 1) p.push([rowDepth(t, r + 1), rowHeight(t, r + 1)])
  }
  const back = tierBack(t)
  const underside = t.h0 - t.fascia
  // the underside stays level below a walk in front, or it would come up through the first rows
  const level: Profile = t.apron && underside > 0 ? [[t.d0, underside]] : []
  if (t.openBack) {
    p.push([back, tierTop(t) - t.fascia], ...level)
    return p
  }
  const top = tierTop(t) + PARAPET.height
  p.push([back, top], [back + PARAPET.thick, top], [back + PARAPET.thick, underside > 0 ? tierTop(t) - t.fascia : 0], ...level)
  return p
}

export function blockGeometry(shape: BowlShape, tier: TierProfile, slot: SlotId, s0: number, s1: number, hole?: Hole | null, standing = false, seatedRow?: (row: number) => boolean) {
  const out: Out = { pos: [], uv: [], color: [] }
  // no chairs shade a standing terrace, so it gets no dark band under them
  const chairs = seatedRow && ((r: number) => r < tier.rows ? seatedRow(r) : undefined)
  sweep(out, shape, slot, s0, s1, tierProfile(tier), tier.h0 - tier.fascia > 0, hole, standing ? 0.7 : undefined, chairs)
  return toGeometry(out)
}

/** flat walls closing a terrace where it ends: the tier's side profile at slot position s, triangulated */
export function endCaps(shape: BowlShape, ends: { tier: TierProfile; slot: SlotId; s: number }[]) {
  const out = { pos: [] as number[], uv: [] as number[], color: [] as number[] }
  for (const { tier, slot, s } of ends) {
    const profile = tierProfile(tier)
    const tris = ShapeUtils.triangulateShape(profile.map(([d, y]) => new Vector2(d, y)), [])
    for (const index of tris.flat()) {
      const [d, y] = profile[index]
      const p = pathPoint(shape, slot, s, d)
      out.pos.push(p.x, y, p.z)
      out.uv.push(d, y)
      const foot = Math.min(1, Math.max(0, (y - tier.h0 + tier.fascia) / 1.5))
      const c = Math.max(0.16, (0.44 + 0.26 * foot) * concreteLight(p.x, y, p.z))
      out.color.push(c, c, c)
    }
  }
  return toGeometry(out)
}

export type Terrace = Pick<Block, 'slot' | 's0' | 's1' | 'profile'> & Partial<Pick<Block, 'vomitory' | 'inset' | 'ends'>> & {
  originalEdges?: number[]
  /** the edges of the whole block this terrace is part of, what is there, and how many of the lowest rows are cut open */
  stairs?: { s0: number; s1: number; edges: [Edge, Edge]; cuts: [number, number] }
}

export function terraceDetails<B extends Terrace>(shape: BowlShape, blocks: B[], holeOf: (b: B) => Hole | null, paintedAisles = false) {
  const steps: Out = { pos: [], uv: [], color: [] }
  const edges: Out = { pos: [], uv: [], color: [] }
  const panels: Out = { pos: [], uv: [], color: [] }
  const trim: Out = { pos: [], uv: [] }
  for (const { slot, s0, s1, profile: t, vomitory, inset, originalEdges, stairs, ends } of blocks) {
    for (let r = 0; r < t.rows - 1; r++) {
      const d = rowDepth(t, r + 1)
      const y = rowHeight(t, r)
      const length = slotLength(shape, slot, d)
      const w = AISLE_HALF / length
      const front = d - t.rowDepth / 2
      const mid = y + t.rise / 2
      // where each aisle runs on a row
      const aisles: ((row: number) => [number, number])[] = []
      const strip = (row: number, end: 0 | 1) => stairAt(t, row, stairs?.edges[end] ?? 'end', stairs?.cuts[end], ends?.[end]).map((m) => m / length)
      const [from, to] = stairs ? [stairs.s0, stairs.s1] : [s0, s1]
      if (!originalEdges || originalEdges.includes(from)) aisles.push((row) => { const [near, far] = strip(row, 0); return [from + near, from + far] })
      if (!originalEdges || originalEdges.includes(to)) aisles.push((row) => { const [near, far] = strip(row, 1); return [to - far, to - near] })
      const middle = (s0 + s1) / 2
      if (vomitory === 'middle') aisles.push(() => [middle - w, middle + w])
      // the full-width stair down a diagonal end, moving in with every row
      if (inset) {
        aisles.push((row) => {
          const side = inset.at <= s0 ? 1 : -1
          const near = inset.at + side * (inset.rows[row] ?? 0) / length
          return side > 0 ? [near, near + 2 * w] : [near - 2 * w, near]
        })
      }
      for (const aisle of aisles) {
        if (aisle(r)[0] === aisle(r)[1]) continue
        sweep(steps, shape, slot, ...aisle(r), [[front, y], [front, mid], [d, mid]], false, null, 0.8)
        for (const [x, h, row] of [[front, mid, r], [d, y + t.rise, r + 1]]) {
          const [a, b] = aisle(row)
          const end = paintedAisles ? x + t.rowDepth / 2 : x + NOSING
          const paint: Profile = [[x - 0.006, h + 0.006], [end, h + 0.006]]
          if (paintedAisles) paint.unshift([x - 0.006, h - t.rise / 2])
          sweep(edges, shape, slot, a, b, paint, false)
        }
      }
    }
  }
  for (const block of blocks) {
    const { slot, s0, s1, profile } = block
    const { h0, fascia } = profile
    const d0 = tierFront(profile)
    const d = d0 - 0.09
    const base = h0 - fascia
    const hole = holeOf(block)
    const count = Math.max(1, Math.round((slotLength(shape, slot, d) * (s1 - s0)) / 3))
    for (let i = 0; i < count; i++) {
      for (const [a, b] of outside(s0 + ((s1 - s0) * i) / count, s0 + ((s1 - s0) * (i + 0.99)) / count, hole)) {
        sweep(panels, shape, slot, a, b, [[d0, base + 0.12], [d, base + 0.12], [d, h0 - 0.16], [d0, h0 - 0.16]], false)
      }
    }
    for (const h of [base + 0.08, h0 - 0.1]) {
      for (const [a, b] of outside(s0, s1, hole)) {
        sweep(trim, shape, slot, a, b, [[d0, h], [d - 0.04, h], [d - 0.04, h + 0.055], [d0, h + 0.055]], false)
      }
    }
  }
  return { steps: toGeometry(steps), edges: toGeometry(edges), panels: toGeometry(panels), trim: toGeometry(trim) }
}

export function ringGeometry(shape: BowlShape, profile: Profile, closed: boolean) {
  const out: Out = { pos: [], uv: [] }
  for (const slot of SLOTS) sweep(out, shape, slot, 0, 1, profile, closed)
  return toGeometry(out)
}
