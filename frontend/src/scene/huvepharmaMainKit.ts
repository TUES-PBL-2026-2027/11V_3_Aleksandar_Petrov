import { BoxGeometry, type BufferGeometry, CylinderGeometry, ExtrudeGeometry, Shape, Vector3 } from 'three'
import { beamMatrix } from './band'
import { standFrame } from './huvepharmaShared'

/** one batch, and so one draw call, per finish */
export type Finish = 'grey' | 'render' | 'dark' | 'black' | 'steel' | 'fence' | 'concrete' | 'yellow' | 'teal' | 'pink' |
  'brown' | 'tan' | 'chair' | 'bright' | 'silver' | 'white' | 'fascia' | 'lamp' | 'window' | 'glass'
export type Bag = ReturnType<typeof bag>
export type Span = [from: number, to: number]

const FRONT = standFrame('N').at(0, 0, 0).z
/** world z of a point `back` metres behind the main stand's front wall; x is the same as `along` */
export const wz = (back: number) => FRONT - back

export function bag() {
  const parts = new Map<Finish, BufferGeometry[]>()
  const add = (finish: Finish, g: BufferGeometry) => {
    const list = parts.get(finish) ?? []
    list.push(g.index ? g.toNonIndexed() : g)
    parts.set(finish, list)
  }
  const at = (x: number, y: number, back: number) => new Vector3(x, y, wz(back))
  return {
    parts,
    add,
    /** a box given by its extents along the stand, in height and behind the front wall */
    box(finish: Finish, [x0, x1]: Span, [y0, y1]: Span, [b0, b1]: Span) {
      add(finish, new BoxGeometry(x1 - x0, y1 - y0, b1 - b0).translate((x0 + x1) / 2, (y0 + y1) / 2, wz((b0 + b1) / 2)))
    },
    /** a square bar from one [x, y, back] point to another */
    beam(finish: Finish, a: [number, number, number], b: [number, number, number], width: number, height = width) {
      add(finish, new BoxGeometry().applyMatrix4(beamMatrix(at(...a), at(...b), width, height)))
    },
    /** an outline seen from the pitch, [x, y], pushed back between two depths */
    front(finish: Finish, outline: [number, number][], [b0, b1]: Span) {
      const shape = new Shape()
      outline.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
      add(finish, new ExtrudeGeometry(shape, { depth: b1 - b0, bevelEnabled: false }).translate(0, 0, wz(b1)))
    },
    /** an outline seen from the side, [back, y], pushed along the stand */
    side(finish: Finish, outline: [number, number][], [x0, x1]: Span) {
      const shape = new Shape()
      outline.forEach(([back, y], i) => (i ? shape.lineTo(-wz(back), y) : shape.moveTo(-wz(back), y)))
      add(finish, new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0))
    },
    /** an outline on the ground, [x, world z], raised from y0 to y1 */
    plan(finish: Finish, shape: Shape, [y0, y1]: Span) {
      add(finish, new ExtrudeGeometry(shape, { depth: y1 - y0, bevelEnabled: false, curveSegments: 16 }).rotateX(Math.PI / 2).translate(0, y1, 0))
    },
    /** a round lamp facing the pitch */
    lamp(x: number, y: number, back: number, radius: number) {
      add('lamp', new CylinderGeometry(radius, radius, 0.08, 12).rotateX(Math.PI / 2).translate(x, y, wz(back)))
    },
  }
}
