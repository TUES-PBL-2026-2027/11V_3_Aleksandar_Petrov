import { BufferGeometry, Float32BufferAttribute, Matrix4, Object3D, Vector3 } from 'three'
import { pathPoint, samples } from '../stadium/geometry'
import type { BowlShape, SlotId } from '../stadium/types'

export const noRaycast = () => {}

/** points on the ground plan, with an optional height that a row's y is added to */
export type Path = [x: number, z: number, y?: number][]
export interface Row { paths: Path[]; y: number }
export interface Seg { slot: SlotId; s0: number; s1: number }
/** an opening of `width` metres centred at fraction s of a slot */
export interface Cut { slot: SlotId; s: number; width: number }

export const whole = (slots: SlotId[]): Seg[] => slots.map((slot) => ({ slot, s0: 0, s1: 1 }))

export function carve(segs: Seg[], cuts: Cut[], length: (slot: SlotId) => number): Seg[] {
  return cuts.reduce((list, c) => list.flatMap((g) => {
    const h = c.width / 2 / length(g.slot)
    if (g.slot !== c.slot || c.s + h <= g.s0 || c.s - h >= g.s1) return [g]
    return [{ ...g, s1: Math.min(g.s1, c.s - h) }, { ...g, s0: Math.max(g.s0, c.s + h) }].filter((x) => x.s1 > x.s0)
  }), segs)
}

/** one path per segment at ring depth d (or per slot); the point count depends only on the segment, so rows at different depths line up */
export function segPaths(shape: BowlShape, segs: Seg[], d: number | ((slot: SlotId) => number)): Path[] {
  return segs.map(({ slot, s0, s1 }) => samples(slot, s0, s1).map((s) => {
    const p = pathPoint(shape, slot, s, typeof d === 'number' ? d : d(slot))
    return [p.x, p.z]
  }))
}

/** sharp-cornered rectangle round the pitch, clockwise from the north-west corner, cut like the ring */
export function rectPaths(x: number, z: number, cuts: Cut[]): Path[] {
  const sides: Record<string, [[number, number], [number, number]]> = {
    N: [[-x, -z], [x, -z]], E: [[x, -z], [x, z]], S: [[x, z], [-x, z]], W: [[-x, z], [-x, -z]],
  }
  const length = (slot: SlotId) => Math.hypot(sides[slot][1][0] - sides[slot][0][0], sides[slot][1][1] - sides[slot][0][1])
  return carve(whole(['N', 'E', 'S', 'W']), cuts, length).map(({ slot, s0, s1 }) => {
    const [a, b] = sides[slot]
    return [s0, s1].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
  })
}

/**
 * quad strips between consecutive rows, facing the pitch for a clockwise path that rises or runs outwards.
 * uvs are metres: along the first row (continuing from one path to the next), and across the rows
 */
export function band(rows: Row[]): BufferGeometry {
  const pos: number[] = []
  const uv: number[] = []
  const at = (row: Row, r: number, i: number) => {
    const [x, z, y = 0] = row.paths[r][i]
    return [x, y + row.y, z]
  }
  let u = 0
  for (let r = 0; r < rows[0].paths.length; r++) {
    for (let i = 0; i < rows[0].paths[r].length - 1; i++) {
      const u1 = u + Math.hypot(...at(rows[0], r, i + 1).map((c, k) => c - at(rows[0], r, i)[k]))
      let v = 0
      for (let k = 0; k < rows.length - 1; k++) {
        const a = at(rows[k], r, i)
        const b = at(rows[k], r, i + 1)
        const c = at(rows[k + 1], r, i + 1)
        const d = at(rows[k + 1], r, i)
        const v1 = v + Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2])
        pos.push(...a, ...b, ...c, ...a, ...c, ...d)
        uv.push(u, v, u1, v, u1, v1, u, v, u1, v1, u, v1)
        v = v1
      }
      u = u1
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** evenly spaced points (with the heading) along each path, ends included */
export function along(paths: Path[], spacing: number) {
  return paths.flatMap((p) => {
    const lengths = p.slice(1).map((q, i) => Math.hypot(q[0] - p[i][0], q[1] - p[i][1]))
    const total = lengths.reduce((a, b) => a + b, 0)
    const n = Math.max(1, Math.round(total / spacing))
    let i = 0
    let walked = 0
    return Array.from({ length: n + 1 }, (_, k) => {
      const target = (total * k) / n
      while (i < lengths.length - 1 && walked + lengths[i] < target) walked += lengths[i++]
      const t = lengths[i] ? (target - walked) / lengths[i] : 0
      const [a, b] = [p[i], p[i + 1]]
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, rot: Math.atan2(b[0] - a[0], b[1] - a[1]) }
    })
  })
}

const up = new Vector3(0, 1, 0)
const pivot = new Object3D()

/** a unit box stretched from a to b */
export function beamMatrix(a: Vector3, b: Vector3, width: number, height = width) {
  const transform = new Matrix4().lookAt(a, b, up)
  transform.scale(new Vector3(width, height, a.distanceTo(b) + 0.03))
  return transform.setPosition(a.clone().lerp(b, 0.5))
}

/** a unit box of the given size centred at x, y, z and turned about the vertical axis */
export function boxMatrix(x: number, y: number, z: number, rotY: number, sx: number, sy: number, sz: number) {
  pivot.position.set(x, y, z)
  pivot.rotation.set(0, rotY, 0)
  pivot.scale.set(sx, sy, sz)
  pivot.updateMatrix()
  return pivot.matrix.clone()
}
