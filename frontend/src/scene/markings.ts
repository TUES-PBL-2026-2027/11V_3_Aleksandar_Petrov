import { BufferGeometry, Float32BufferAttribute } from 'three'
import { PITCH } from '../stadium/geometry'

// Law 1: every line is 12 cm wide and belongs to the area it encloses, so the metre figures are to the outer edge of the line
export const LINE = 0.12
const LAW = {
  circle: 9.15,
  spot: 11,
  spotRadius: 0.11,
  penalty: { depth: 16.5, width: 40.32 },
  goal: { depth: 5.5, width: 18.32 },
  corner: 1,
}

export type Point = [x: number, z: number]
/** a centre line with the half width to extrude it by */
export interface Stroke { points: Point[]; closed: boolean; hw: number }
export interface Spot { at: Point; r: number }

const arc = (cx: number, cz: number, r: number, a0: number, a1: number, n: number): Point[] => (
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n
    return [cx + r * Math.cos(a), cz + r * Math.sin(a)]
  })
)

/** the four pitch corners, where the flags stand and the corner arcs are centred */
export const corners = (length = PITCH.length, width = PITCH.width): Point[] => (
  [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([sx, sz]) => [(sx * length) / 2, (sz * width) / 2])
)

export function fieldMarkings(length = PITCH.length, width = PITCH.width) {
  const hw = LINE / 2
  const [hl, hv] = [length / 2, width / 2]
  const stroke = (points: Point[], closed = false): Stroke => ({ points, closed, hw })
  const strokes: Stroke[] = [
    stroke([[hl - hw, hv - hw], [hl - hw, -hv + hw], [-hl + hw, -hv + hw], [-hl + hw, hv - hw]], true),
    stroke([[0, hv - hw], [0, -hv + hw]]),
    stroke(arc(0, 0, LAW.circle - hw, 0, 2 * Math.PI, 96).slice(1), true),
  ]
  const spots: Spot[] = [{ at: [0, 0], r: LAW.spotRadius }]
  for (const sx of [1, -1]) {
    const goalLine = sx * (hl - hw)
    for (const { depth, width: w } of [LAW.penalty, LAW.goal]) {
      const [front, side] = [sx * (hl - depth + hw), w / 2 - hw]
      strokes.push(stroke([[goalLine, -side], [front, -side], [front, side], [goalLine, side]]))
    }
    const spot = sx * (hl - LAW.spot)
    spots.push({ at: [spot, 0], r: LAW.spotRadius })
    // the penalty arc is the part of the circle round the spot that lies outside the box
    const r = LAW.circle - hw
    const half = Math.acos((LAW.penalty.depth - hw - LAW.spot) / r)
    strokes.push(stroke(arc(spot, 0, r, sx > 0 ? Math.PI - half : -half, sx > 0 ? Math.PI + half : half, 32)))
    // the corner arc is a quarter circle inside the field
    for (const sz of [1, -1]) {
      const r1 = LAW.corner - hw
      strokes.push(stroke(arc(0, 0, r1, 0, Math.PI / 2, 12).map(([c, s]): Point => [sx * (hl - c), sz * (hv - s)])))
    }
  }
  return { strokes, spots }
}

/** a polyline cut into dashes of about `dash` metres with gaps of about `gap` */
export function dashed(points: Point[], hw: number, dash = 0.6, gap = 0.4): Stroke[] {
  return points.slice(1).flatMap((b, i) => {
    const a = points[i]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const n = Math.max(1, Math.round(length / (dash + gap)))
    const period = length / n
    const [ux, uz] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    return Array.from({ length: n }, (_, k): Stroke => {
      const [t0, t1] = [k * period + (period * gap) / (dash + gap) / 2, (k + 1) * period - (period * gap) / (dash + gap) / 2]
      return { points: [[a[0] + ux * t0, a[1] + uz * t0], [a[0] + ux * t1, a[1] + uz * t1]], closed: false, hw }
    })
  })
}

/**
 * one flat geometry for all strokes and spots. every vertex sits on its centre line and carries the offset to its real corner in
 * `aSide` (x, z), so the shader can widen thin lines to a minimum on-screen width
 */
export function linesGeometry(strokes: Stroke[], spots: Spot[], y = 0.012) {
  const pos: number[] = []
  const side: number[] = []
  const tri = (a: [Point, Point], b: [Point, Point], c: [Point, Point]) => {
    const at = ([p, o]: [Point, Point]) => [p[0] + o[0], p[1] + o[1]]
    const [A, B, C] = [at(a), at(b), at(c)]
    const up = (B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0
    for (const [p, o] of up ? [a, b, c] : [a, c, b]) {
      pos.push(p[0], y, p[1])
      side.push(o[0], o[1])
    }
  }
  for (const { points, closed, hw } of strokes) {
    const n = points.length
    const dir = (i: number): Point => {
      const [a, b] = [points[i], points[(i + 1) % n]]
      const l = Math.hypot(b[0] - a[0], b[1] - a[1])
      return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]
    }
    // the offset at a vertex is the mitre of its two neighbouring segments
    const offset = (i: number): Point => {
      const prev = i > 0 || closed ? dir((i - 1 + n) % n) : null
      const next = i < n - 1 || closed ? dir(i) : null
      const [d0, d1] = [prev ?? next!, next ?? prev!]
      const [n0, n1]: Point[] = [[-d0[1], d0[0]], [-d1[1], d1[0]]]
      const k = hw / (1 + n0[0] * n1[0] + n0[1] * n1[1])
      return [(n0[0] + n1[0]) * k, (n0[1] + n1[1]) * k]
    }
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const j = (i + 1) % n
      const [oi, oj] = [offset(i), offset(j)]
      const neg = (o: Point): Point => [-o[0], -o[1]]
      tri([points[i], oi], [points[i], neg(oi)], [points[j], oj])
      tri([points[i], neg(oi)], [points[j], neg(oj)], [points[j], oj])
    }
  }
  for (const { at, r } of spots) {
    const m = 20
    for (let k = 0; k < m; k++) {
      const rim = (j: number): [Point, Point] => [at, [Math.cos((2 * Math.PI * j) / m) * r, Math.sin((2 * Math.PI * j) / m) * r]]
      tri([at, [0, 0]], rim(k), rim(k + 1))
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('aSide', new Float32BufferAttribute(side, 2))
  g.setAttribute('normal', new Float32BufferAttribute(Array.from({ length: pos.length }, (_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  return g
}
