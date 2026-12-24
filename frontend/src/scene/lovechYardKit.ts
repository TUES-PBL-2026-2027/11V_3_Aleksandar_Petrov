import { Color, Float32BufferAttribute, Shape } from 'three'
import { lovech } from '../demo/lovech'
import { pathPoint, rowDepth, rowHeight, samples, tierFront } from '../stadium/geometry'
import type { Block, SlotId, TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { type Bag, path, type P, type V, yardBag } from './ivayloYardKit'

export const { shape } = stadium
export const CZ = shape.centerZ!
/** where the ends' first row circle is */
export const END_X = shape.a + shape.r0
export const CONCRETE = 'concrete|#b3afa6'
export const GREY = 'flat|#8b8f96'
export const PALE = 'flat|#c9ccd1'
export const DARK = 'flat|#2b2e35'
export const BLACK = 'flat|#14151a'
export const GREEN = 'flat|#14503f'
export const ORANGE = 'flat|#e8702a'
export const RAIL = 'flat|#aab0b8'

export const profileOf = (i: number) => lovech.tiers[i]
export const blocks = stadium.blocks
export const blockById = (id: string) => blocks.find((b) => b.id === id)!

/** a line `d` metres behind the first row's circle, along a block */
export const blockLine = (b: Pick<Block, 'slot' | 's0' | 's1'>, d: number): P[] => samples(b.slot, b.s0, b.s1).map((s) => {
  const p = pathPoint(shape, b.slot, s, d)
  return [p.x, p.z]
})

/** posts, a handrail on top and thin upright bars */
export function railing(bag: Bag, points: P[], y0: number, y1: number, gap = 0.22) {
  const line = path(points)
  const n = Math.max(1, Math.round(line.length / gap))
  const every = Math.round(2.4 / gap)
  for (let i = 0; i <= n; i++) {
    const [x, z] = line.at((line.length * i) / n)
    const w = i % every ? 0.022 : 0.06
    bag.box(RAIL, [x, (y0 + y1) / 2, z], w, y1 - y0, w)
  }
  for (let i = 1; i < points.length; i++) {
    bag.beam(RAIL, [points[i - 1][0], y1, points[i - 1][1]], [points[i][0], y1, points[i][1]], 0.05)
  }
}

/** the closed side of a terrace, from the ground up to its steps */
export function sideWall(bag: Bag, t: TierProfile, slot: SlotId, s: number, name = CONCRETE, lip = 0) {
  const front = tierFront(t)
  const points: P[] = [[front, 0], [front, t.h0 + lip]]
  for (let r = 0; r < t.rows; r++) {
    points.push([rowDepth(t, r + 1), rowHeight(t, r) + lip])
    if (r < t.rows - 1) points.push([rowDepth(t, r + 1), rowHeight(t, r + 1) + lip])
  }
  points.push([rowDepth(t, t.rows), 0])
  const outline = new Shape()
  points.forEach(([d, y], i) => (i ? outline.lineTo(d, y) : outline.moveTo(d, y)))
  bag.mapped(name, outline, (d, y): V => {
    const p = pathPoint(shape, slot, s, d)
    return [p.x, y, p.z]
  })
}

/** solid steps between x0 and x1, climbing away from the pitch like the rows of `t`; `side` -1 is the main stand, 1 is Сектор В */
export function steps(bag: Bag, x0: number, x1: number, t: TierProfile, side: 1 | -1, maxD = Infinity) {
  const z = (d: number) => CZ + side * (shape.b + shape.r0 + d)
  const step = (from: number, to: number, y: number) => {
    const far = Math.min(to, maxD)
    if (far > from) bag.box(CONCRETE, [(x0 + x1) / 2, y / 2, (z(from) + z(far)) / 2], x1 - x0, y, far - from)
  }
  step(tierFront(t), t.d0, t.h0)
  for (let r = 0; r < t.rows; r++) {
    const [d, y] = [rowDepth(t, r), rowHeight(t, r)]
    step(d, d + t.rowDepth / 2, y)
    step(d + t.rowDepth / 2, d + t.rowDepth, y + (r < t.rows - 1 ? t.rise / 2 : 0))
  }
}

/** every piece gets the colour after the `|` of its name, so one material draws them all */
export function colouredPieces(build: (bag: Bag) => void) {
  const bag = yardBag()
  build(bag)
  const pieces: Bag['pieces'] = {}
  for (const [key, list] of Object.entries(bag.pieces)) {
    const [name, hex = '#ffffff'] = key.split('|')
    const { r, g, b } = new Color(hex)
    for (const piece of list) {
      const count = piece.getAttribute('position').count
      piece.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
      ;(pieces[name] ??= []).push(piece)
    }
  }
  return pieces
}
