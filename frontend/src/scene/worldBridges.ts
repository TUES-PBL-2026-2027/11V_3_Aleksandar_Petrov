import { BoxGeometry, BufferGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { World } from './worldData'
import { densify, inside, normals, type Point } from './worldDrape'
import { waterLines } from './worldWaterShapes'
import type { Way } from './worldWays'

/** how high a deck stands over the land, and the metres it takes to get there */
const RISE = 1
const RAMP = 10
/** metres of deck on dry land past the water, before the ramp */
const BANK = 3
const THICK = 0.5
const PIER_STEP = 17

/** a stretch of a way carried over water, from and to in metres along it */
export interface Span { from: number; to: number; height: (s: number) => number; wet: [number, number][] }

/** is there mapped water here: a lake or river area, or a stream's line */
export function wetness(world: World) {
  const box = (line: Point[], grow: number) => {
    const xs = line.map((p) => p[0])
    const zs = line.map((p) => p[1])
    return [Math.min(...xs) - grow, Math.min(...zs) - grow, Math.max(...xs) + grow, Math.max(...zs) + grow]
  }
  const rings = world.areas.filter((a) => a.kind === 'water').map(({ ring }) => ({ ring, box: box(ring, 0) }))
  const streams = waterLines(world).flatMap(({ points, widths }) => points.slice(1).map((b, i) => ({ a: points[i], b, half: widths[i] / 2, box: box([points[i], b], widths[i] / 2) })))
  const within = ([x0, z0, x1, z1]: number[], x: number, z: number) => x >= x0 && x <= x1 && z >= z0 && z <= z1
  const boxes = [...rings, ...streams].map((w) => w.box)
  return {
    /** false where the way cannot reach any water, which saves walking along it */
    near: (line: Point[]) => {
      const [x0, z0, x1, z1] = box(line, 0)
      return boxes.some(([a, b, c, d]) => x1 >= a && x0 <= c && z1 >= b && z0 <= d)
    },
    at: (x: number, z: number) => rings.some((r) => within(r.box, x, z) && inside(r.ring, x, z)) || streams.some(({ a, b, half, box }) => {
    if (!within(box, x, z)) return false
    const [u, w] = [b[0] - a[0], b[1] - a[1]]
    const t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * w) / (u * u + w * w || 1)))
    return Math.hypot(x - a[0] - u * t, z - a[1] - w * t) < half
  }),
  }
}

/** where this way goes over water: only from one bank to the other, a path that ends in the water stays on it */
export function spans(way: Way, wet: ReturnType<typeof wetness>, ground: World['ground']): Span[] {
  if (!wet.near(way.line)) return []
  const points = densify(way.line, 1.5)
  const along = [0]
  for (let i = 1; i < points.length; i++) along.push(along[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]))
  const length = along[along.length - 1]
  const found: { from: number; to: number; wet: [number, number][] }[] = []
  let start = -1
  let dry = false
  points.forEach(([x, z], i) => {
    if (wet.at(x, z)) {
      if (start < 0 && dry) start = i
      return
    }
    if (start >= 0) {
      const run: [number, number] = [along[start], along[i]]
      const from = Math.max(0, run[0] - BANK - RAMP)
      const to = Math.min(length, run[1] + BANK + RAMP)
      const last = found[found.length - 1]
      if (last && from <= last.to) { last.to = to; last.wet.push(run) }
      else found.push({ from, to, wet: [run] })
      start = -1
    }
    dry = true
  })
  const at = (s: number) => {
    const i = Math.max(1, along.findIndex((a) => a >= s))
    return ground(points[i][0], points[i][1])
  }
  return found.map((span) => {
    const [a, b] = [at(span.from), at(span.to)]
    return { ...span, height: (s: number) => {
      const t = Math.min(1, Math.max(0, Math.min(s - span.from, span.to - s) / RAMP))
      return a + (b - a) * Math.min(1, Math.max(0, (s - span.from) / (span.to - span.from || 1))) + RISE * t * t * (3 - 2 * t)
    } }
  })
}

/** a bar of rectangular section through the points, its top on them; one piece, so no seams show along it */
function bar(tops: { at: Vector3; side: Vector3; wide: number }[], tall: number) {
  const corners = tops.map(({ at, side, wide }) => {
    const left = at.clone().addScaledVector(side, -wide / 2)
    const right = at.clone().addScaledVector(side, wide / 2)
    return [left, right, right.clone().setY(right.y - tall), left.clone().setY(left.y - tall)]
  })
  const faces: Vector3[] = []
  const face = (a: Vector3, b: Vector3, c: Vector3, d: Vector3) => faces.push(a, b, c, a, c, d)
  corners.slice(1).forEach((next, i) => {
    for (let k = 0; k < 4; k++) face(corners[i][k], corners[i][(k + 1) % 4], next[(k + 1) % 4], next[k])
  })
  const [first, last] = [corners[0], corners[corners.length - 1]]
  face(first[3], first[2], first[1], first[0])
  face(last[0], last[1], last[2], last[3])
  const geometry = new BufferGeometry().setFromPoints(faces)
  geometry.computeVertexNormals()
  return geometry
}

const box = (wide: number, tall: number, long: number) => {
  const geometry = new BoxGeometry(wide, tall, long).toNonIndexed()
  geometry.deleteAttribute('uv')
  return geometry
}

/** the deck, railings and piers of every crossing: one builder for roads, paths and rails */
export function bridgeBuilder(ground: World['ground']) {
  const concrete: BufferGeometry[] = []
  const railing: BufferGeometry[] = []
  return {
    /** `way` has a point every 2 m along the span; `wide` is the deck's width at each */
    add({ line, along }: Way, span: Span, wide: (i: number) => number) {
      const on = along.flatMap((s, i) => (s >= span.from - 1 && s <= span.to + 1 && (!i || s > along[i - 1]) ? [i] : []))
      if (on.length < 2) return
      const side = normals(on.map((i) => line[i]))
      /** a point beside the way, `off` metres to the right and `up` over the deck's height */
      const spot = (k: number, off: number, up: number) => new Vector3(line[on[k]][0] + side[k][0] * off, span.height(along[on[k]]) + up, line[on[k]][1] + side[k][1] * off)
      const run = (off: (i: number) => number, up: number, broad: (i: number) => number) => on.map((i, k) => ({ at: spot(k, off(i), up), side: new Vector3(side[k][0], 0, side[k][1]), wide: broad(i) }))
      // just under the surface, which the road lays on it
      concrete.push(bar(run(() => 0, -0.02, wide), THICK))
      for (const way of [-1, 1]) {
        const out = (i: number) => way * (wide(i) / 2 - 0.08)
        railing.push(bar(run(out, 1.1, () => 0.08), 0.08), bar(run(out, 0.65, () => 0.04), 0.04))
        on.forEach((i, k) => railing.push(box(0.08, 1.1, 0.08).translate(...spot(k, out(i), 0.5).toArray())))
      }
      // over a long stretch of water the deck needs legs
      let pier = 0
      on.forEach((i) => {
        const s = along[i]
        const water = span.wet.find(([from, to]) => s > from && s < to)
        if (!water || water[1] - water[0] < PIER_STEP * 1.3 || s - water[0] < PIER_STEP * (pier + 0.5) || water[1] - s < PIER_STEP / 2) return
        pier++
        const [x, z] = line[i]
        const top = span.height(s) - THICK + 0.05
        const foot = ground(x, z) - 0.5
        const next = line[Math.min(line.length - 1, i + 1)]
        const last = line[Math.max(0, i - 1)]
        concrete.push(box(wide(i) * 0.7, top - foot, 0.9).rotateY(Math.atan2(next[0] - last[0], next[1] - last[1])).translate(x, (top + foot) / 2, z))
      })
    },
    build: () => ({ concrete: concrete.length ? mergeGeometries(concrete) : null, railing: railing.length ? mergeGeometries(railing) : null }),
  }
}
