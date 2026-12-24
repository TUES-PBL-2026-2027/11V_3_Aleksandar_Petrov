import { ENDS, ROOF } from '../demo/lovech'
import { tierBack } from '../stadium/geometry'
import type { Bag, P, V } from './ivayloYardKit'
import { BLACK, CONCRETE, CZ, END_X, GREY, profileOf, shape } from './lovechYardKit'

const WHITE = 'flat|#e4e5e7'
const EDGE = 'flat|#c2c5c9'
const RIB = 'flat|#8f939a'
const [f, b] = [ROOF.end[0], ROOF.end[1]]
const [lf, lb] = ROOF.long
/** the front and back edges, point for point: Г, its cut corner, В with its step, the other corner, Б */
const INNER: P[] = [[-f, ROOF.z], [-f, 42], [-60, 48.7], [-57, 48.7], [-57, lf], [57, lf], [57, 48.7], [60, 48.7], [f, 42], [f, ROOF.z]]
const OUTER: P[] = [[-b, ROOF.z], [-b, 49], [-67, lb - 1.5], [-57, lb - 1.5], [-57, lb], [57, lb], [57, lb - 1.5], [67, lb - 1.5], [b, 49], [b, ROOF.z]]

const lerp = (a: P, c: P, t: number): P => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t]
/** the top of the sheet, `t` of the way from the front edge to the back one */
const top = (t: number) => ROOF.front + (ROOF.back - ROOF.front) * t
const at = (p: P, y: number): V => [p[0], y, p[1]]

/** how far back from the roof's front each segment's pillars stand, behind the last row */
function pillarAt(i: number) {
  const end = END_X + tierBack(profileOf(5)) + 0.5
  const long = CZ + shape.b + shape.r0 + tierBack(profileOf(4)) + 0.9
  if (i === 0 || i === 8) return (end - f) / (b - f)
  if (i === 1 || i === 7) return 0.25
  return (long - lf) / (lb - lf)
}

export function buildRoof(bag: Bag) {
  for (let i = 0; i < INNER.length - 1; i++) {
    const [a, c, d, e] = [INNER[i], INNER[i + 1], OUTER[i + 1], OUTER[i]]
    const step = i === 3 || i === 5
    if (!step) {
      bag.quad(WHITE, at(a, top(0)), at(c, top(0)), at(d, top(1)), at(e, top(1)))
      bag.quad(BLACK, at(a, top(0) - 0.14), at(c, top(0) - 0.14), at(d, top(1) - 0.14), at(e, top(1) - 0.14))
    }
    // the thin corrugated edge, front and back
    for (const [p, q, t] of [[a, c, 0], [e, d, 1]] as [P, P, number][]) {
      bag.quad(EDGE, at(p, top(t) - 0.4), at(q, top(t) - 0.4), at(q, top(t)), at(p, top(t)))
      const length = Math.hypot(q[0] - p[0], q[1] - p[1])
      for (let s = 0.2; s < length; s += 0.4) {
        const [x, z] = lerp(p, q, s / length)
        bag.box(RIB, [x, top(t) - 0.2, z], 0.07, 0.38, 0.07)
      }
    }
    if (step) continue

    // black sheets' ribs and the girders under them
    const long = Math.hypot(c[0] - a[0], c[1] - a[1])
    const n = Math.max(1, Math.round(long / 5.3))
    for (let k = i === 0 ? 0 : 1; k <= n; k++) {
      const [p, q] = [lerp(a, c, k / n), lerp(e, d, k / n)]
      const depth = (t: number) => 0.22 + 0.7 * t
      const under = (t: number) => at(lerp(p, q, t), top(t) - 0.15 - depth(t))
      const over = (t: number) => at(lerp(p, q, t), top(t) - 0.15)
      const [dx, dz] = [(c[0] - a[0]) / long * 0.13, (c[1] - a[1]) / long * 0.13]
      const shift = ([x, y, z]: V, s: number): V => [x + dx * s, y, z + dz * s]
      for (const s of [-1, 1]) bag.quad(BLACK, shift(under(0), s), shift(under(1), s), shift(over(1), s), shift(over(0), s))
      bag.quad('flat|#23252b', shift(under(0), -1), shift(under(1), -1), shift(under(1), 1), shift(under(0), 1))
      // its end shows as a small plate on the front edge
      const [px, pz] = lerp(p, q, -0.004)
      bag.box(GREY, [px, top(0) - 0.24, pz], 0.3, 0.3, 0.3)

      const t = pillarAt(i)
      const [x, z] = lerp(p, q, t)
      const head = top(t) - 0.15 - depth(t)
      // the pillar would stand in the dark way out of an end
      if (Math.abs(p[0]) >= f - 0.1 && z > ENDS.entrance[0] - 0.3 && z < ENDS.entrance[1] + 0.3) continue
      bag.box(CONCRETE, [x, head / 2 + 0.05, z], 0.45, head + 0.1, 0.45)
      const [bx, bz] = lerp(p, q, Math.min(0.95, t + 0.3))
      bag.beam(GREY, [x, head - 2.2, z], [bx, top(t + 0.3) - 0.15 - depth(t + 0.3), bz], 0.14)
    }
    // cross braces between the last two pillars of a run
    if (i === 0 || i === 8 || i === 4) {
      const t = pillarAt(i)
      for (const [k0, k1] of [[0, 1], [n - 1, n]]) {
        const [p, q] = [k0, k1].map((k) => lerp(lerp(a, c, k / n), lerp(e, d, k / n), t))
        const y = top(t) - 1
        bag.beam(GREY, at(p, 5), at(q, y), 0.08)
        bag.beam(GREY, at(q, 5), at(p, y), 0.08)
      }
    }
    for (let s = 1; s < long; s += 0.9) {
      const [p, q] = [lerp(a, c, s / long), lerp(e, d, s / long)]
      bag.beam('flat|#1d1f24', at(p, top(0) - 0.16), at(q, top(1) - 0.16), 0.07, 0.04)
    }
  }
  // В and the corners slope a little differently: the thickness of both sheets closes their joint
  const [z0, z1] = [48.7, lb - 1.5]
  const long = (z: number) => top((z - lf) / (lb - lf))
  for (const x of [-57, 57]) {
    for (const [y0, y1] of [[top(0), top(1)], [long(z0), long(z1)]]) {
      bag.quad(WHITE, [x, y0 - 0.14, z0], [x, y1 - 0.14, z1], [x, y1, z1], [x, y0, z0])
    }
  }
  // the two front ends
  for (const i of [0, INNER.length - 1]) {
    bag.quad(EDGE, at(INNER[i], top(0) - 0.4), at(OUTER[i], top(1) - 0.4), at(OUTER[i], top(1)), at(INNER[i], top(0)))
  }
}
