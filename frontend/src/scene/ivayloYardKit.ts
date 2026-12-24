import { BoxGeometry, BufferAttribute, BufferGeometry, Float32BufferAttribute, Matrix4, Shape, ShapeGeometry, Vector2, Vector3 } from 'three'
import { RING, WALL } from '../demo/ivaylo'
import { stadium } from '../store'
import { beamMatrix, boxMatrix } from './band'

export type V = [x: number, y: number, z: number]
export type P = [x: number, z: number]

export const A = stadium.shape.a
export const CZ = stadium.shape.centerZ!
export const R = WALL
export const WALL_Y = 1.3
export { RING }

export const PURPLE = '#5b3fa8'
export const DARK = '#2b2150'
export const LILAC = '#a79fd0'
export const PILASTER = '#6f5fae'
export const EAVES = '#54428f'
export const WHITE = '#e8e6ee'
export const STEEL = '#aab0ba'
export const YELLOW = '#d9b62e'

const rad = Math.PI / 180
/** degrees clockwise from +x round the bend on that side, as in the spec */
export const polar = (deg: number, r: number): P => [(Math.cos(deg * rad) >= 0 ? A : -A) + r * Math.cos(deg * rad), CZ + r * Math.sin(deg * rad)]
export const steps = (from: number, to: number, size = 3) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / size))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}

/** pieces are kept by `material|colour`; uvs are in metres so tiled maps keep their size */
export function yardBag() {
  const pieces: Record<string, BufferGeometry[]> = {}
  const add = (name: string, g: BufferGeometry) => { (pieces[name] ??= []).push(g) }
  const box = (name: string, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) =>
    add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
  const beam = (name: string, a: V, b: V, w: number, h = w) =>
    add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), w, h)))
  const quad = (name: string, a: V, b: V, c: V, d: V, uv?: number[]) => {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
    const [w, h] = [new Vector3(...a).distanceTo(new Vector3(...b)), new Vector3(...a).distanceTo(new Vector3(...d))]
    const [u0, v0, u1, v1] = uv ?? [0, 0, w, h]
    g.setAttribute('uv', new Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2))
    g.computeVertexNormals()
    add(name, g)
  }
  /** a flat polygon at height y */
  const flat = (name: string, points: P[], y: number, hole?: P[]) => {
    const shape = new Shape(points.map(([x, z]) => new Vector2(x, -z)))
    if (hole) shape.holes.push(new Shape(hole.map(([x, z]) => new Vector2(x, -z))))
    const g = new ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0)
    const at = g.getAttribute('position')
    g.setAttribute('uv', new BufferAttribute(Float32Array.from({ length: at.count * 2 }, (_, i) => (i % 2 ? at.getZ(i >> 1) : at.getX(i >> 1))), 2))
    add(name, g)
  }
  /** an upright wall along a line of points, from y0 to y1 */
  const wall = (name: string, points: P[], y0: number, y1: number) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      quad(name, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]])
    }
  }
  /** a strip round a bend between two (radius, height) lines */
  const sweep = (name: string, from: number, to: number, [r0, y0]: P, [r1, y1]: P) => {
    const list = steps(from, to)
    for (let i = 1; i < list.length; i++) {
      const [a, b, c, d] = [polar(list[i - 1], r0), polar(list[i], r0), polar(list[i], r1), polar(list[i - 1], r1)]
      quad(name, [a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]])
    }
  }
  /** a gently lifted copy of a picture shape, mapped by `to` */
  const mapped = (name: string, shape: Shape, to: (u: number, v: number) => V) => {
    const g = new ShapeGeometry(shape)
    const at = g.getAttribute('position')
    for (let i = 0; i < at.count; i++) at.setXYZ(i, ...to(at.getX(i), at.getY(i)))
    g.computeVertexNormals()
    add(name, g)
  }
  const matrix = (name: string, g: BufferGeometry, m: Matrix4) => add(name, g.applyMatrix4(m))
  return { pieces, add, box, beam, quad, flat, wall, sweep, mapped, matrix }
}
export type Bag = ReturnType<typeof yardBag>

/** points of a line with the direction towards the pitch, by distance walked along it */
export function path(points: P[]) {
  const lengths = points.slice(1).map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]))
  const length = lengths.reduce((a, b) => a + b, 0)
  /** `lift` metres towards the pitch */
  const at = (s: number, lift = 0): P => {
    let i = 0
    let rest = Math.max(0, Math.min(length, s))
    while (i < lengths.length - 1 && rest > lengths[i]) rest -= lengths[i++]
    const [a, b] = [points[i], points[i + 1]]
    const [dx, dz] = [(b[0] - a[0]) / (lengths[i] || 1), (b[1] - a[1]) / (lengths[i] || 1)]
    return [a[0] + dx * rest - dz * lift, a[1] + dz * rest + dx * lift]
  }
  /** the distance along the line nearest to a point */
  const near = ([x, z]: P) => {
    let best = 0
    let dist = Infinity
    for (let s = 0; s <= length; s += 0.2) {
      const [px, pz] = at(s)
      const d = Math.hypot(px - x, pz - z)
      if (d < dist) [best, dist] = [s, d]
    }
    return best
  }
  return { length, at, near }
}
