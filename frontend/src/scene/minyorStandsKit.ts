import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three'
import { pathPoint, samples, slotLength } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { minyor } from '../demo/minyor'
import { beamMatrix } from './band'

const { shape } = minyor
export const GROUND = -0.62
export const length = (slot: SlotId) => slotLength(shape, slot, 0)
export const at = (slot: SlotId, s: number, d: number, y: number) => {
  const p = pathPoint(shape, slot, s, d)
  return new Vector3(p.x, y, p.z)
}
/** sample positions no further than `step` metres apart, ends included */
export const stations = (slot: SlotId, s0: number, s1: number, step = 3) => {
  const n = Math.max(samples(slot, s0, s1).length - 1, Math.ceil((s1 - s0) * length(slot) / step))
  return Array.from({ length: n + 1 }, (_, i) => s0 + (s1 - s0) * i / n)
}

/** a pile of triangles that becomes one geometry: uvs in metres unless given, one flat colour per piece */
export class Pile {
  private pos: number[] = []
  private uv: number[] = []
  private color: number[] = []

  tri(points: Vector3[], uvs?: [number, number][], colour = '#ffffff') {
    const c = new Color(colour)
    const [a, b, d] = points
    const n = b.clone().sub(a).cross(d.clone().sub(a))
    const [x, y, z] = [Math.abs(n.x), Math.abs(n.y), Math.abs(n.z)]
    points.forEach((p, i) => {
      this.pos.push(p.x, p.y, p.z)
      this.uv.push(...(uvs?.[i] ?? (y > x && y > z ? [p.x, p.z] : [x > z ? p.z : p.x, p.y])))
      this.color.push(c.r, c.g, c.b)
    })
  }

  quad(a: Vector3, b: Vector3, c: Vector3, d: Vector3, colour?: string, uvs?: [number, number][]) {
    this.tri([a, b, c], uvs && [uvs[0], uvs[1], uvs[2]], colour)
    this.tri([a, c, d], uvs && [uvs[0], uvs[2], uvs[3]], colour)
  }

  /** a box stretched from a to b */
  beam(a: Vector3, b: Vector3, width: number, height = width, colour?: string) {
    const box = new BoxGeometry(1, 1, 1).toNonIndexed().applyMatrix4(beamMatrix(a, b, width, height))
    const p = box.getAttribute('position')
    for (let i = 0; i < p.count; i += 3) this.tri([0, 1, 2].map((k) => new Vector3().fromBufferAttribute(p, i + k)), undefined, colour)
    box.dispose()
  }

  /** an upright strip along the ring from y0 to y1; u runs from uv[0] to uv[1] along it */
  strip(slot: SlotId, s0: number, s1: number, d: number, y0: number, y1: number, uv?: [u0: number, u1: number, v0: number, v1: number], colour?: string) {
    const list = stations(slot, s0, s1)
    for (let i = 1; i < list.length; i++) {
      const [a, b] = [list[i - 1], list[i]]
      const u = (s: number) => uv ? uv[0] + (uv[1] - uv[0]) * (s - s0) / (s1 - s0) : s * length(slot)
      const [v0, v1] = uv ? [uv[2], uv[3]] : [y0, y1]
      this.quad(at(slot, a, d, y0), at(slot, b, d, y0), at(slot, b, d, y1), at(slot, a, d, y1), colour,
        [[u(a), v0], [u(b), v0], [u(b), v1], [u(a), v1]])
    }
  }

  /** a rail that follows the ring */
  rail(slot: SlotId, s0: number, s1: number, d: number, y: number, width: number, colour: string) {
    const list = stations(slot, s0, s1, 4)
    for (let i = 1; i < list.length; i++) this.beam(at(slot, list[i - 1], d, y), at(slot, list[i], d, y), width, width, colour)
  }

  build() {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new Float32BufferAttribute(this.uv, 2))
    g.setAttribute('color', new Float32BufferAttribute(this.color, 3))
    g.computeVertexNormals()
    return g
  }
}
