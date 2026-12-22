import { BufferGeometry, ExtrudeGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Shape, Vector2, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { END_ENTRANCES, END_HALF, LONG_HALF, ROOF, V_ENTRANCES, newStand } from '../demo/huvepharmaArena'
import { standFrame } from './huvepharmaShared'

/** the three new stands; В is the long one */
export const STANDS = [
  { id: 'V', slot: 'S', half: LONG_HALF, entrances: V_ENTRANCES },
  { id: 'B', slot: 'W', half: END_HALF, entrances: END_ENTRANCES },
  { id: 'G', slot: 'E', half: END_HALF, entrances: END_ENTRANCES },
] as const
export type Stand = (typeof STANDS)[number]

export const { rows, rowDepth, rise, h0 } = newStand
/** the back face of the last row */
export const TOP_BACK = rows * rowDepth
export const tread = (back: number) => h0 + Math.min(rows - 1, Math.floor(back / rowDepth)) * rise
/** the line through the front edges of the steps */
export const rake = (back: number) => h0 + back * rise / rowDepth
export const COLUMN = { back: 16, w: 0.55, d: 0.7 }
export const FALL = 0.3
export const roofY = (back: number) => ROOF.top - FALL * (back - ROOF.front) / (ROOF.back - ROOF.front)
/** column and rafter axes, centred so the outer ones sit just inside the ends */
export function axes(half: number) {
  const n = Math.floor((2 * half) / ROOF.bay) + 1
  return Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * ROOF.bay)
}

// every list is one draw call, shared by the three stands
const BOXES = ['fascia', 'joint', 'column', 'steel', 'galv', 'white', 'panel', 'cream', 'dark', 'concrete', 'darkRail', 'lamp'] as const
const MESHES = ['top', 'under', 'web', 'fin', 'cream', 'concrete', 'glass', 'lit', 'door', 'signs', 'crest'] as const
export interface Parts {
  box: Record<(typeof BOXES)[number], Matrix4[]>
  mesh: Record<(typeof MESHES)[number], BufferGeometry[]>
}
const lists = <K extends string, V>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, []])) as unknown as Record<K, V[]>
export const emptyParts = (): Parts => ({ box: lists(BOXES), mesh: lists(MESHES) })
export const merged = (parts: Parts) => Object.fromEntries(
  Object.entries(parts.mesh).map(([k, list]) => [k, list.length ? mergeGeometries(list) : null]),
) as Record<(typeof MESHES)[number], BufferGeometry | null>

export type Point = [along: number, y: number, back: number]

export function kit(slot: Stand['slot']) {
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
