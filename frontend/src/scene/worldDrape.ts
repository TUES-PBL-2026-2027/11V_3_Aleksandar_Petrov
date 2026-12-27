import { BufferAttribute, BufferGeometry } from 'three'
import type { World } from './worldData'

/** flat shapes of the map laid on the terrain: cut along the triangles of the land, so they can neither sink into it nor float */

export type Point = [number, number]
/** x, z, metres right of the middle line, metres along it, half the width */
export type Vertex = [number, number, number, number, number]

function cellOf(axis: number[], v: number) {
  let lo = 0
  let hi = axis.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (axis[mid] <= v) lo = mid
    else hi = mid
  }
  return lo
}

/** keeps the side where a*x + b*z <= c */
function cut(poly: Vertex[], a: number, b: number, c: number) {
  const out: Vertex[] = []
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i]
    const q = poly[(i + 1) % poly.length]
    const u = a * p[0] + b * p[1] - c
    const v = a * q[0] + b * q[1] - c
    if (u <= 0) out.push(p)
    if (u * v < 0) out.push(p.map((value, k) => value + (q[k] - value) * u / (u - v)) as Vertex)
  }
  return out
}

/** one mesh in the making; `lift` is metres above the land */
export function drape({ axis, ground }: World, lift: number) {
  const position: number[] = []
  const normal: number[] = []
  const road: number[] = []
  const last = axis.length - 1

  const piece = (poly: Vertex[], i: number, j: number, upper: boolean) => {
    if (poly.length < 3) return
    const [x0, x1, z0, z1] = [axis[i], axis[i + 1], axis[j], axis[j + 1]]
    const [h00, h10, h01, h11] = [ground(x0, z0), ground(x1, z0), ground(x0, z1), ground(x1, z1)]
    // the plane of this triangle of the land
    const sx = (upper ? h11 - h01 : h10 - h00) / (x1 - x0)
    const sz = (upper ? h11 - h10 : h01 - h00) / (z1 - z0)
    const height = (x: number, z: number) => upper ? h11 - sx * (x1 - x) - sz * (z1 - z) : h00 + sx * (x - x0) + sz * (z - z0)
    const length = Math.hypot(sx, 1, sz)
    for (let k = 1; k < poly.length - 1; k++) {
      const a = poly[0]
      let [b, c] = [poly[k], poly[k + 1]]
      const turn = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
      if (Math.abs(turn) < 1e-4) continue
      // all of them face up
      if (turn > 0) [b, c] = [c, b]
      for (const [x, z, across, along, half] of [a, b, c]) {
        position.push(x, height(x, z) + lift, z)
        normal.push(-sx / length, 1 / length, -sz / length)
        road.push(across, along, half)
      }
    }
  }

  return {
    /** a piece held up at its own height instead of lying on the land */
    raise(poly: Vertex[], height: (v: Vertex) => number) {
      for (let k = 1; k < poly.length - 1; k++) {
        let [b, c] = [poly[k], poly[k + 1]]
        if ((b[0] - poly[0][0]) * (c[1] - poly[0][1]) > (b[1] - poly[0][1]) * (c[0] - poly[0][0])) [b, c] = [c, b]
        for (const v of [poly[0], b, c]) {
          position.push(v[0], height(v) + lift, v[1])
          normal.push(0, 1, 0)
          road.push(v[2], v[3], v[4])
        }
      }
    },
    add(poly: Vertex[]) {
      const xs = poly.map((p) => p[0])
      const zs = poly.map((p) => p[1])
      const [left, right, top, bottom] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)]
      for (let i = cellOf(axis, left); i < last && axis[i] < right; i++) {
        const strip = cut(cut(poly, -1, 0, -axis[i]), 1, 0, axis[i + 1])
        for (let j = cellOf(axis, top); j < last && axis[j] < bottom; j++) {
          const cell = cut(cut(strip, 0, -1, -axis[j]), 0, 1, axis[j + 1])
          if (cell.length < 3) continue
          // the diagonal of the land's two triangles, as in Surroundings
          const a = 1 / (axis[i + 1] - axis[i])
          const b = 1 / (axis[j + 1] - axis[j])
          const c = 1 + axis[i] * a + axis[j] * b
          piece(cut(cell, a, b, c), i, j, false)
          piece(cut(cell, -a, -b, -c), i, j, true)
        }
      }
    },
    build() {
      const geometry = new BufferGeometry()
      geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
      geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
      geometry.setAttribute('road', new BufferAttribute(new Float32Array(road), 3))
      return geometry
    },
  }
}

export function inside(ring: Point[], x: number, z: number) {
  let odd = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = ring[i]
    const [c, d] = ring[j]
    if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd
  }
  return odd
}

/** the stadium's own ground is modelled: nothing of the map may lie on it */
export function ownGround({ own }: World) {
  const rings = own.map((ring) => {
    const xs = ring.map((p) => p[0])
    const zs = ring.map((p) => p[1])
    return { ring, box: [Math.min(...xs) - 20, Math.min(...zs) - 20, Math.max(...xs) + 20, Math.max(...zs) + 20] }
  })
  const on = (x: number, z: number) => rings.some(({ ring, box: [x0, z0, x1, z1] }) => x > x0 && x < x1 && z > z0 && z < z1 && inside(ring, x, z))
  return {
    on,
    near: (line: Point[]) => rings.some(({ box: [x0, z0, x1, z1] }) => line.some(([x, z]) => x > x0 && x < x1 && z > z0 && z < z1)),
    /** adds to the layer what does not lie there, cut along the edge */
    clear: (layer: ReturnType<typeof drape>) => (poly: Vertex[]) => {
      const out = poly.map((p) => !on(p[0], p[1]))
      if (out.every(Boolean)) layer.add(poly)
      else if (out.some(Boolean)) layer.add(poly.flatMap((p, i) => {
        const k = (i + 1) % poly.length
        if (out[i] === out[k]) return out[i] ? [p] : []
        // halve the edge until the spot where it goes under is found
        const q = poly[k]
        const at = (t: number) => p.map((value, n) => value + (q[n] - value) * t) as Vertex
        let [lo, hi] = [0, 1]
        for (let step = 0; step < 7; step++) {
          const mid = (lo + hi) / 2
          const [x, z] = at(mid)
          if (!on(x, z) === out[i]) lo = mid
          else hi = mid
        }
        return out[i] ? [p, at(lo)] : [at(hi)]
      }))
    },
  }
}

/** a strip along the line with round ends if asked; cut narrower next to the stadium, so that its edge there is sharp */
export function lay(own: ReturnType<typeof ownGround>, add: (poly: Vertex[]) => void, line: Point[], along: number[], width: number[], round = false) {
  const half = width.map((w) => w / 2)
  ribbon(line, half, add, { strips: own.near(line) ? Math.ceil(Math.max(...width) / 2.5) : 1 })
  if (round) for (const i of [0, line.length - 1]) add(cap(line[i], half[i], along[i]))
}

/** round bends instead of kinks, never cutting a corner by more than `reach` metres */
export function smooth(line: Point[], reach = 8) {
  if (line.length < 3) return line
  const out: Point[] = [line[0]]
  for (let i = 1; i < line.length - 1; i++) {
    const [a, p, b] = [line[i - 1], line[i], line[i + 1]]
    const before = Math.hypot(p[0] - a[0], p[1] - a[1])
    const after = Math.hypot(b[0] - p[0], b[1] - p[1])
    const turn = Math.abs(Math.atan2((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0]), (p[0] - a[0]) * (b[0] - p[0]) + (p[1] - a[1]) * (b[1] - p[1])))
    if (turn < 0.07 || !before || !after) { out.push(p); continue }
    const back = Math.min(reach, before * 0.5) / before
    const on = Math.min(reach, after * 0.5) / after
    const from: Point = [p[0] + (a[0] - p[0]) * back, p[1] + (a[1] - p[1]) * back]
    const to: Point = [p[0] + (b[0] - p[0]) * on, p[1] + (b[1] - p[1]) * on]
    const steps = Math.min(12, Math.ceil(turn / 0.12))
    for (let k = 0; k <= steps; k++) {
      const t = k / steps
      out.push([0, 1].map((n) => (1 - t) ** 2 * from[n] + 2 * t * (1 - t) * p[n] + t ** 2 * to[n]) as Point)
    }
  }
  out.push(line[line.length - 1])
  return out.filter(([x, z], i) => !i || Math.hypot(x - out[i - 1][0], z - out[i - 1][1]) > 0.05)
}

/** the same line with a point at least every `step` metres */
export function densify(line: Point[], step: number) {
  return line.flatMap((p, i): Point[] => {
    if (!i) return [p]
    const a = line[i - 1]
    const n = Math.max(1, Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / step))
    return Array.from({ length: n }, (_, k) => [a[0] + (p[0] - a[0]) * (k + 1) / n, a[1] + (p[1] - a[1]) * (k + 1) / n])
  })
}

/** for each point the way to its right, long enough on a bend to keep the width */
export function normals(line: Point[]) {
  const dirs = line.slice(1).map(([x, z], i): Point => {
    const d = Math.hypot(x - line[i][0], z - line[i][1]) || 1
    return [(x - line[i][0]) / d, (z - line[i][1]) / d]
  })
  return line.map((_, i): Point => {
    const a = dirs[Math.max(0, i - 1)]
    const b = dirs[Math.min(dirs.length - 1, i)]
    const x = -a[1] - b[1]
    const z = a[0] + b[0]
    const d = Math.hypot(x, z)
    if (d < 1e-3) return [-b[1], b[0]]
    const long = Math.min(2, 2 / d)
    return [x / d * long, z / d * long]
  })
}

/** a strip of the given half width along the line, as quads; `shift` moves its middle to one side */
export function ribbon(line: Point[], half: number | number[], add: (quad: Vertex[]) => void, { shift = 0, strips = 1, start = 0 } = {}) {
  const side = normals(line)
  let along = start
  for (let i = 0; i + 1 < line.length; i++) {
    const length = Math.hypot(line[i + 1][0] - line[i][0], line[i + 1][1] - line[i][1])
    const at = (end: 0 | 1, share: number): Vertex => {
      const k = i + end
      const h = typeof half === 'number' ? half : half[k]
      const across = share * h
      return [line[k][0] + side[k][0] * (shift + across), line[k][1] + side[k][1] * (shift + across), across, along + end * length, h]
    }
    for (let s = 0; s < strips; s++) {
      const a = 2 * s / strips - 1
      const b = 2 * (s + 1) / strips - 1
      add([at(0, a), at(1, a), at(1, b), at(0, b)])
    }
    along += length
  }
}

/** a round end, so two ways that meet leave no notch */
export function cap([x, z]: Point, half: number, along: number): Vertex[] {
  return Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6
    return [x + Math.cos(a) * half, z + Math.sin(a) * half, 0, along, half]
  })
}
