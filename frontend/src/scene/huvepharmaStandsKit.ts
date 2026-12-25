import type { BufferGeometry, Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { END_ENTRANCES, END_HALF, LONG_HALF, ROOF, V_ENTRANCES, newStand } from '../demo/huvepharmaArena'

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
