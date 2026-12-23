import { CABINS, stand } from '../demo/lauta'
import { buildColumn, buildEnd, buildEntrance, buildRoof, type Parts, TOP_BACK, rake, rise, rows } from './lautaParts'
import type { Stand } from './lautaStandsKit'
import { GATE_STEPS } from './layout'
import type { Kit } from './standKit'

/** the solid wall under the shared railing, from the ground to the top of the parapet */
export const FRONT = { back: -0.38, top: 1.9, thick: 0.41 }
const COMMENTARY = { from: 4.5, to: 8 }

/** the stretches of front wall between the gates */
export function frontRuns({ half, entrances }: Stand): [number, number][] {
  const cuts = [-half, ...entrances.flatMap((m) => [m - GATE_STEPS / 2 - 0.03, m + GATE_STEPS / 2 + 0.03]), half]
  return Array.from({ length: cuts.length / 2 }, (_, i) => [cuts[2 * i], cuts[2 * i + 1]])
}

function front(k: Kit, p: Parts, s: Stand) {
  for (const [a, b] of frontRuns(s)) {
    p.box.grey.push(k.box((a + b) / 2, (FRONT.top - 0.62) / 2, FRONT.back + FRONT.thick / 2, b - a, FRONT.top + 0.62, FRONT.thick))
    p.box.white.push(k.box((a + b) / 2, FRONT.top, FRONT.back + FRONT.thick / 2, b - a, 0.04, FRONT.thick + 0.03))
  }
}

function behind(k: Kit, p: Parts, { slot, half }: Stand) {
  // the dark wall behind the last row, open above it up to the roof
  p.box.dark.push(k.box(0, 14.1, TOP_BACK + 0.14, 2 * half + 0.1, 3, 0.18))
  // the two grey slabs that run between the columns
  for (const [y, deep, to] of [[13.78, 0.35, 22.45], [11.65, 0.4, 22.85]]) {
    p.box.grey.push(k.box(0, y, (TOP_BACK + 0.24 + to) / 2, 2 * half + 0.4, deep, to - TOP_BACK - 0.24))
    p.box.steel.push(k.box(0, y + deep / 2 + 0.03, (TOP_BACK + 0.24 + to) / 2, 2 * half + 0.4, 0.05, to - TOP_BACK - 0.18))
  }

  // cabins over an entrance, in place of the two highest rows
  const floor = rake(TOP_BACK) - 2 * rise - 0.5
  for (const m of CABINS[slot] ?? []) {
    const w = 2 * stand.portal!.half - 0.16
    const face = (rows - 2) * stand.rowDepth + 0.08
    p.box.grey.push(k.box(m, (floor + 15.3) / 2, (face + TOP_BACK + 0.02) / 2, w, 15.3 - floor, TOP_BACK + 0.02 - face))
    p.box.white.push(k.box(m, 15.36, (face + TOP_BACK) / 2, w + 0.14, 0.1, TOP_BACK - face + 0.14))
    p.box.window.push(k.box(m, 14.5, face - 0.02, w - 0.5, 0.75, 0.05))
    for (const x of [-w / 6, w / 6]) p.box.grey.push(k.box(m + x, 14.5, face - 0.05, 0.07, 0.75, 0.04))
  }
  if (slot !== 'S') return
  // the white commentary box, standing on the upper slab behind the last row
  const [mid, w] = [(COMMENTARY.from + COMMENTARY.to) / 2, COMMENTARY.to - COMMENTARY.from]
  p.box.white.push(k.box(mid, 15.2, 21.8, w, 2.44, 1.2))
  p.box.window.push(k.box(mid, 15.45, 21.18, w - 0.3, 1.1, 0.05))
  for (let i = 1; i < 4; i++) p.box.white.push(k.box(COMMENTARY.from + 0.15 + i * (w - 0.3) / 4, 15.45, 21.15, 0.08, 1.1, 0.04))
  p.box.window.push(k.box(mid - 0.6, 15.5, 22.42, 0.9, 0.7, 0.05))
}

export function buildBody(k: Kit, p: Parts, s: Stand) {
  buildRoof(k, p, { from: -s.roof, to: s.roof, columns: s.columns, lamps: s.lamps })
  for (const along of s.columns) buildColumn(k, p, along)
  // the middle of Спортклуб is open to the street
  for (const m of s.entrances) buildEntrance(k, p, m, s.slot === 'S' && m === 0)
  for (const side of [-1, 1] as const) buildEnd(k, p, side * s.half, side)
  front(k, p, s)
  behind(k, p, s)
}
