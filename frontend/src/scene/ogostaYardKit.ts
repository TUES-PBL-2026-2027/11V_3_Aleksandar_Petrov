import { Color, Float32BufferAttribute, type BufferGeometry } from 'three'
import { rowHeight } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { type Bag, type P, type V, yardBag } from './ivayloYardKit'
import { type Sheet, sheet } from './ogostaYardTex'

export type Pieces = Record<string, BufferGeometry[]>

/** one list per material, each piece carrying its colour by vertex */
export function assemble(build: (bag: Bag, boards: Sheet) => void) {
  const bag = yardBag()
  const boards = sheet()
  build(bag, boards)
  const pieces: Pieces = {}
  for (const [key, list] of Object.entries(bag.pieces)) {
    const [name, hex = '#ffffff'] = key.split('|')
    const { r, g, b } = new Color(hex)
    for (const piece of list) {
      const count = piece.getAttribute('position').count
      piece.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
      ;(pieces[name] ??= []).push(piece)
    }
  }
  return { pieces, boards }
}

/** an upright quad between two ground points */
export const face = (bag: Bag, name: string, a: P, b: P, y0: number, y1: number, uv?: number[]) =>
  bag.quad(name, [a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], uv)

/** the stepped closing wall at the end of a terrace; `at` turns metres behind the first row's circle into the ground point */
export function cheek(bag: Bag, name: string, at: (d: number) => P, t: TierProfile, lip = 0.12, rows = t.rows) {
  face(bag, name, at(t.d0 - (t.apron ?? 0)), at(t.d0), -0.05, t.h0 + lip)
  for (let r = 0; r < rows; r++) face(bag, name, at(t.d0 + r * t.rowDepth), at(t.d0 + (r + 1) * t.rowDepth), -0.05, rowHeight(t, r) + lip)
}

/** a thin fence: posts, a top tube and see-through wire */
export function fence(bag: Bag, a: V, b: V, height: number, post = '#b9bec6', gap = 2.5) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / gap))
  const at = (i: number, up: number): V => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n + up, a[2] + (b[2] - a[2]) * i / n]
  for (let i = 0; i <= n; i++) bag.beam(`flat|${post}`, at(i, 0), at(i, height), 0.05)
  bag.beam(`flat|${post}`, at(0, height), at(n, height), 0.04)
  bag.quad('wire', a, b, at(n, height), at(0, height))
}
