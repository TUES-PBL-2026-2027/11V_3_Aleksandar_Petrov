import { Vector2, type BufferGeometry, type Matrix4 } from 'three'
import { ROOF, stand } from '../demo/lauta'
import type { Kit, Point } from './standKit'

export const { rows, rowDepth, rise } = stand
/** the back face of the last row; every stand counts `back` from its own front wall */
export const TOP_BACK = rows * rowDepth
/** the line through the front edges of the steps */
export const rake = (back: number) => stand.h0 + back * rise / rowDepth
/** the slanted concrete columns: [back, y] at the ground and at the top of the fin, front and back edge */
export const COLUMN = { front: [[17.6, 0], [24.2, 22]], back: [[19.5, 0], [25.9, 22]], thick: 0.55 } as const
/** how far back one edge of the columns is at height y */
export const columnAt = (face: 'front' | 'back', y: number) => {
  const [[b0, y0], [b1, y1]] = COLUMN[face]
  return b0 + (b1 - b0) * (y - y0) / (y1 - y0)
}
/** the dark ribbed band that hangs outside the columns */
export const BAND = { low: 3.1, high: 11.4, face: [23.2, 23.7] } as const
/** the plain grass round the stadium lies this low; everything outside reaches down to it */
export const GROUND = -0.6
/** columns every bay, centred on the stand; the long stands have 18, the short ones 12 */
export const axes = (count: number) => Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * ROOF.bay)

// every list is one draw call
const BOXES = ['white', 'grey', 'dark', 'steel', 'rail', 'tie', 'lamp', 'lampBody', 'green', 'red', 'window', 'roofTrim'] as const
const MESHES = ['roofTop', 'roofUnder', 'column', 'wall', 'band', 'steel', 'glass', 'lit', 'infill', 'beam'] as const
export interface Parts {
  box: Record<(typeof BOXES)[number], Matrix4[]>
  mesh: Record<(typeof MESHES)[number], BufferGeometry[]>
}
const lists = <K extends string, V>(keys: readonly K[]) => Object.fromEntries(keys.map((k) => [k, []])) as unknown as Record<K, V[]>
export const emptyParts = (): Parts => ({ box: lists(BOXES), mesh: lists(MESHES) })

/** an upright sheet from one ground point [along, back] to another, between two heights; uv is metres along and up */
export function wallQuad(k: Kit, [a, b]: [number, number], [c, d]: [number, number], y0: number, y1: number) {
  const len = Math.hypot(c - a, d - b)
  return k.quad(
    [[a, y0, b], [c, y0, d], [c, y1, d], [a, y1, b]],
    [new Vector2(0, y0), new Vector2(len, y0), new Vector2(len, y1), new Vector2(0, y1)],
  )
}

/** white framed wire panels standing on the line from one foot point to the other */
export function fencing(k: Kit, p: Parts, from: Point, to: Point, high = 1.05, bay = 1.9) {
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]) / bay))
  const at = (t: number, up: number): Point => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t + up, from[2] + (to[2] - from[2]) * t]
  for (let i = 0; i <= n; i++) p.box.rail.push(k.beam(at(i / n, 0), at(i / n, high), 0.06))
  for (const up of [0.12, high]) p.box.rail.push(k.beam(at(0, up), at(1, up), 0.05))
  const across = (t: number, up: number) => new Vector2(t * n * bay, up)
  p.mesh.infill.push(k.quad([at(0, 0.14), at(1, 0.14), at(1, high - 0.02), at(0, high - 0.02)], [across(0, 0), across(1, 0), across(1, high), across(0, high)]))
}
