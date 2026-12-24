import { pathPoint, rowDepth, rowHeight } from '../stadium/geometry'
import type { Block } from '../stadium/types'
import { stadium } from '../store'
import { path, type Bag, type P, type V } from './ivayloYardKit'

/** the street behind the wall: its full height on the main side, half of it at the ends and the far side */
export const STREET = 6
export const streetY = ([, z]: P) => STREET / 2 + (STREET / 2) * Math.min(1, Math.max(0, (-z - 20) / 50))
/** the big oval of the grey wall at the site's edge */
export const SITE: P[] = [[-60, -84], [-20, -84], [20, -84], [45, -84], [85, -62], [115, -25], [116, 30], [75, 75], [50, 81], [-45, 82], [-75, 70], [-108, 20], [-118, -20], [-105, -45], [-85, -65]]

export const up = ([x, z]: P, y: number): V => [x, y, z]
export const range = (from: number, to: number, size: number) => {
  const n = Math.max(1, Math.ceil(Math.abs(to - from) / size))
  return Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
}
export const block = (bag: Bag, key: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
  bag.box(key, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

/** every block of this half: the two under the roof are the main part's */
export const terraces = () => stadium.blocks.filter((b) => b.standId !== 'A')

export function at(b: Block, s: number, d: number): P {
  const p = pathPoint(stadium.shape, b.slot, s, d)
  return [p.x, p.z]
}
export const metres = (b: Block, s0: number, s1: number, d: number) => {
  const points = range(s0, s1, (s1 - s0) / 8).map((s) => at(b, s, d))
  return path(points).length
}
/** rows really built at s: the highest ones stop short towards the gates */
export const rowsAt = (b: Block, s: number) => b.profile.rows - Math.max(0, ...(b.cutouts ?? []).filter((c) => c.top && s > c.s0 && s < c.s1).map((c) => c.rows))
export const backPoint = (b: Block, s: number, rows: number) => ({ p: at(b, s, rowDepth(b.profile, rows)), y: rowHeight(b.profile, rows - 1) })

/** the pieces of a block with the same number of rows */
export function runs(b: Block) {
  const cuts = (b.cutouts ?? []).flatMap((c) => [c.s0, c.s1]).filter((s) => s > b.s0 && s < b.s1)
  const marks = [...new Set([b.s0, ...cuts, b.s1])].sort((x, y) => x - y)
  return marks.slice(1).map((s1, i) => ({ s0: marks[i], s1, rows: rowsAt(b, (marks[i] + s1) / 2) }))
}

/** the low front wall as unbroken lines, open at the gates, the far passage and the court before the main stand */
export function frontLines() {
  const lines: P[][] = []
  for (const b of terraces()) {
    const n = Math.max(1, Math.ceil(metres(b, b.s0, b.s1, 0) / 2))
    const points = range(b.s0, b.s1, (b.s1 - b.s0) / n).map((s): P => {
      const [x, z] = at(b, s, 0)
      return z < -44 && Math.abs(x) < 15 ? [Math.sign(x) * 15, z] : [x, z]
    })
    const last = lines[lines.length - 1]
    const end = last?.[last.length - 1]
    if (last && end && Math.hypot(end[0] - points[0][0], end[1] - points[0][1]) < 0.5) last.push(...points.slice(1))
    else lines.push(points)
  }
  return lines
}
