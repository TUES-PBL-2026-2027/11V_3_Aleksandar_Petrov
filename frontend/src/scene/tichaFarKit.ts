import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, ShapeUtils, Vector2, Vector3 } from 'three'
import { pathPoint, samples } from '../stadium/geometry'
import type { BowlShape, SlotId } from '../stadium/types'
import { beamMatrix, boxMatrix } from './band'
import { GRASS } from './tichaMainKit'

export { FOOT } from './tichaMainKit'

export type V = [x: number, y: number, z: number]

export const NAMES = [
  'white', 'green', 'greenStep', 'greenEdge', 'yellow', 'darkSteel', 'steel', 'window',
  'asphalt', 'paving', 'sand', 'grass', 'wornConcrete', 'concrete', 'bare',
  'meshWhite', 'meshGreen', 'meshYellow', 'meshDark',
] as const
export type Name = (typeof NAMES)[number]

/** colour palette for flat and mesh materials; emissive stands in for night floodlight bounce */
export const FLAT_MATS: [Name, string, number, number?][] = [
  ['white', '#e0e2dd', 0.16, 0.84],
  ['green', '#12814f', 0.16, 0.84],
  ['greenStep', '#2c9360', 0.13, 0.86],
  ['greenEdge', '#78ba96', 0.15, 0.88],
  ['yellow', '#deb826', 0.16, 0.78],
  ['darkSteel', '#2e333a', 0.08, 0.76],
  ['steel', '#8e969c', 0.14, 0.72],
  ['window', '#171f29', 0.06, 0.65],
  ['asphalt', '#7a7e82', 0.09, 0.94],
  ['paving', '#9ea2a0', 0.1, 0.92],
  ['sand', '#cdc4af', 0.11, 0.95],
  ['grass', ...GRASS, 0.94],
  ['wornConcrete', '#bcbdb7', 0.1, 0.93],
]

export const MESH_MATS: [Name, string, number][] = [
  ['meshYellow', '#d8b818', 0.2],
  ['meshWhite', '#e6e8e4', 0.18],
  ['meshGreen', '#19945d', 0.16],
  ['meshDark', '#384049', 0.12],
]

const UP = new Vector3(0, 1, 0)

/** unit cylinder oriented along +z so beamMatrix stretches it like a box */
function tubeGeo(a: V, b: V, radius: number, segs = 8) {
  const g = new CylinderGeometry(radius, radius, 1, segs).rotateX(Math.PI / 2)
  g.applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), 1, 1))
  return g
}

export function farBag() {
  const pieces = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Record<Name, BufferGeometry[]>
  const add = (name: Name, g: BufferGeometry) => { pieces[name].push(g) }
  return {
    pieces,
    add,
    box(name: Name, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) {
      add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
    },
    beam(name: Name, a: V, b: V, width: number, height = width) {
      add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), width, height)))
    },
    tube(name: Name, a: V, b: V, radius: number, segs = 8) {
      add(name, tubeGeo(a, b, radius, segs))
    },
    quad(name: Name, pts: [V, V, V, V], u1 = 1, v1 = 1) {
      const g = new BufferGeometry()
      const [a, b, c, d] = pts
      g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
      g.setAttribute('uv', new Float32BufferAttribute([0, 0, u1, 0, u1, v1, 0, 0, u1, v1, 0, v1], 2))
      g.computeVertexNormals()
      add(name, g)
    },
    /** flat polygon in the xz plane at constant y, safely triangulated for concave corners too */
    flat(name: Name, pts: [number, number][], y: number, tile = 8) {
      if (pts.length < 3) return
      const tris = ShapeUtils.triangulateShape(pts.map(([x, z]) => new Vector2(x, z)), [])
      const pos: number[] = []
      const uv: number[] = []
      for (const tri of tris) {
        for (const i of tri) {
          const [x, z] = pts[i]
          pos.push(x, y, z)
          uv.push(x / tile, z / tile)
        }
      }
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(pos, 3))
      g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
      g.computeVertexNormals()
      add(name, g)
    },
  }
}
export type Bag = ReturnType<typeof farBag>

/** a metre-high tubular railing along a polyline of floor points */
export function railing(bag: Bag, name: Name, line: V[], height = 1, postEvery = 2.0, barEvery = 0.17) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const length = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (length < 0.05) continue
    const at = (t: number, up: number): V => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + up,
      a[2] + (b[2] - a[2]) * t,
    ]
    for (const up of [0.12, height]) bag.beam(name, at(0, up), at(1, up), 0.05)
    const posts = Math.max(1, Math.round(length / postEvery))
    for (let k = 0; k <= posts; k++) bag.beam(name, at(k / posts, 0), at(k / posts, height), 0.065)
    const bars = Math.floor(length / barEvery)
    for (let k = 1; k < bars; k++) bag.beam(name, at(k / bars, 0.12), at(k / bars, height), 0.022)
  }
}

/** sample world points along a slot range at ring depth d (with normals pointing outward from pitch) */
export function arcPoints(shape: BowlShape, slot: SlotId, s0: number, s1: number, d: number) {
  return samples(slot, s0, s1).map((s) => pathPoint(shape, slot, s, d))
}

/** helper to place a box rotated by an arbitrary 2D yaw around y */
export function localBasis(origin: V, rotY: number) {
  const c = Math.cos(rotY)
  const s = Math.sin(rotY)
  return (lx: number, ly: number, lz: number): V => [
    origin[0] + lx * c + lz * s,
    origin[1] + ly,
    origin[2] - lx * s + lz * c,
  ]
}

export function uprightCard(pos: V, normal: V, width: number, height: number) {
  const n = new Vector3(...normal).normalize()
  const right = new Vector3().crossVectors(UP, n).normalize()
  const g = new BufferGeometry()
  const c = new Vector3(...pos)
  const hw = right.clone().multiplyScalar(width / 2)
  const hh = UP.clone().multiplyScalar(height / 2)
  const p0 = c.clone().sub(hw).sub(hh)
  const p1 = c.clone().add(hw).sub(hh)
  const p2 = c.clone().add(hw).add(hh)
  const p3 = c.clone().sub(hw).add(hh)
  g.setAttribute('position', new Float32BufferAttribute([
    p0.x, p0.y, p0.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z,
    p0.x, p0.y, p0.z, p2.x, p2.y, p2.z, p3.x, p3.y, p3.z,
  ], 3))
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2))
  g.computeVertexNormals()
  return g
}
