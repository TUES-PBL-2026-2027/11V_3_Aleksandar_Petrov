import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Shape, Vector2, Vector3 } from 'three'
import { pathPoint, slotAt, slotLength, tierFront } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { beamMatrix } from './band'
import { frontOf } from './layout'

/**
 * one stand's own frame: `along` in metres from the middle of the stand (left to right as seen from the pitch),
 * `y` up, `back` in metres behind the stand's front wall (negative is towards the pitch)
 */
export function standFrame(slot: SlotId) {
  const { shape } = stadium
  const d0 = tierFront(frontOf(slot))
  const middle = slotAt(shape, slot, 0)
  const length = slotLength(shape, slot, 0)
  const at = (along: number, y: number, back: number) => {
    const p = pathPoint(shape, slot, middle + along / length, d0 + back)
    return new Vector3(p.x, y, p.z)
  }
  const [o, x, z] = [at(0, 0, 0), at(1, 0, 0), at(0, 0, 1)]
  const basis = new Matrix4().makeBasis(x.sub(o), new Vector3(0, 1, 0), z.sub(o))
  return {
    at,
    // this frame is left handed, which would turn the box inside out; a box is symmetric, so its width is mirrored back
    /** a box centred at (along, y, back), `w` long along the stand, `h` high, `d` deep */
    box: (along: number, y: number, back: number, w: number, h: number, d: number) =>
      new Matrix4().makeTranslation(at(along, y, back)).multiply(basis).multiply(new Matrix4().makeScale(-w, h, d)),
    beam: (a: [number, number, number], b: [number, number, number], width: number, height = width) => beamMatrix(at(...a), at(...b), width, height),
  }
}

export type Point = [along: number, y: number, back: number]

export function kit(slot: SlotId) {
  const f = standFrame(slot)
  const origin = f.at(0, 0, 0)
  const alongDir = f.at(1, 0, 0).sub(origin)
  const backDir = f.at(0, 0, 1).sub(origin)
  const up = new Vector3(0, 1, 0)
  return {
    ...f,
    /** a flat four-cornered sheet; uv is (metres along, metres back) unless given */
    quad(corners: Point[], uv = corners.map(([along, , back]) => new Vector2(along, back))) {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(corners.flatMap((c) => f.at(...c).toArray()), 3))
      g.setAttribute('uv', new Float32BufferAttribute(uv.flatMap((p) => p.toArray()), 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      return g
    },
    /** a side-view outline of (back, y) points, `thick` metres along the stand from `along` */
    prism(outline: [back: number, y: number][], along: number, thick: number) {
      const shape = new Shape(outline.map(([x, y]) => new Vector2(x, y)))
      const g = new ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false })
      g.applyMatrix4(new Matrix4().makeBasis(backDir, up, alongDir).setPosition(f.at(along, 0, 0)))
      return g
    },
    /** an upright picture facing the pitch (`side` 0) or along the stand (`side` 1 or -1), showing the u range of its texture */
    card([along, y, back]: Point, w: number, h: number, side: 0 | 1 | -1 = 0, u: [number, number] = [0, 1]) {
      const normal = side ? alongDir.clone().multiplyScalar(side) : backDir.clone().negate()
      const g = new PlaneGeometry(w, h)
      const uv = g.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setX(i, u[0] + uv.getX(i) * (u[1] - u[0]))
      g.applyMatrix4(new Matrix4().makeBasis(new Vector3().crossVectors(up, normal), up, normal).setPosition(f.at(along, y, back)))
      return g
    },
  }
}
export type Kit = ReturnType<typeof kit>
