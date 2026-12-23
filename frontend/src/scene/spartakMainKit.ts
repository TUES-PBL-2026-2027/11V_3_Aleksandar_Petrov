import { BoxGeometry, BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, PlaneGeometry, Shape, Vector2, Vector3 } from 'three'
import { spartakVarna } from '../demo/spartakVarna'
import { pathPoint } from '../stadium/geometry'
import { beamMatrix, boxMatrix } from './band'

export type V = [x: number, y: number, z: number]
export type Bend = 'NE' | 'SE' | 'SW' | 'NW'

/** the degree each bend starts at, as BENDS counts them */
const START: Record<Bend, number> = { NE: -90, SE: 0, SW: 90, NW: 180 }
export const bendS = (slot: Bend, degrees: number) => (degrees - START[slot]) / 90
export const bend = (slot: Bend, degrees: number, d: number) => pathPoint(spartakVarna.shape, slot, bendS(slot, degrees), d)

const NAMES = [
  'stucco', 'pale', 'teal', 'dark', 'window', 'frame', 'soffit', 'beam', 'blue', 'rust', 'yellow', 'black', 'stone', 'paving', 'asphalt',
  'grass', 'inside', 'lamp', 'glass', 'blueGlass', 'mesh', 'roofTop', 'roofUnder', 'steps',
  'fascia', 'tunnel', 'crest', 'rearSigns', 'low', 'highIn', 'highOut',
] as const
/** the grass banks round the bowl: colour and its share given back as light */
export const GRASS: [color: string, glow: number] = ['#3c5236', 0.11]

export type Name = (typeof NAMES)[number]

/** every piece of my half, sorted by material */
export function mainBag() {
  const pieces = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Record<Name, BufferGeometry[]>
  const add = (name: Name, g: BufferGeometry) => { pieces[name].push(g) }
  const box = (name: Name, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) => add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
  return {
    pieces,
    add,
    box,
    /** a box given by its extents */
    span: (name: Name, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
      box(name, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)),
    beam: (name: Name, a: V, b: V, width: number, height = width) => add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), width, height))),
    /** an upright picture, facing +z at rotY 0 */
    card(name: Name, [x, y, z]: V, w: number, h: number, rotY = 0) {
      add(name, new PlaneGeometry(w, h).rotateY(rotY).translate(x, y, z))
    },
    /** four corners anticlockwise seen from the front, the picture's lower edge first */
    quad(name: Name, corners: [V, V, V, V]) {
      const g = new BufferGeometry()
      g.setAttribute('position', new Float32BufferAttribute(corners.flat(), 3))
      g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2))
      g.setIndex([0, 1, 2, 0, 2, 3])
      g.computeVertexNormals()
      add(name, g)
    },
    /** a side-view outline of (z, y) points, from x0 to x1 */
    slab(name: Name, outline: [z: number, y: number][], x0: number, x1: number) {
      const shape = new Shape(outline.map(([z, y]) => new Vector2(-z, y)))
      add(name, new ExtrudeGeometry(shape, { depth: x1 - x0, bevelEnabled: false }).rotateY(Math.PI / 2).translate(x0, 0, 0))
    },
  }
}
export type Bag = ReturnType<typeof mainBag>

const FENCE = { post: 2, bar: 0.05, barW: 0.025 }

/** a railing along floor points: posts, a top and a foot rail, and bars every `gap` metres (none when 0) */
export function fence(bag: Bag, name: Name, line: V[], height: number, gap: number) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const length = Math.hypot(b[0] - a[0], b[2] - a[2])
    const at = (t: number, up: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]
    for (const up of [0.15, height]) bag.beam(name, at(0, up), at(1, up), FENCE.bar)
    const posts = Math.max(1, Math.round(length / FENCE.post))
    for (let k = 0; k <= posts; k++) bag.beam(name, at(k / posts, 0), at(k / posts, height), 0.07)
    const bars = gap ? Math.floor(length / gap) : 0
    for (let k = 1; k < bars; k++) bag.beam(name, at(k / bars, 0.15), at(k / bars, height), FENCE.barW)
  }
}
