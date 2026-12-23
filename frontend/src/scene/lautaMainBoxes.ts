import { MAIN_CENTRE, ROOF } from '../demo/lauta'
import { rng } from '../rng'
import { type MainBag, sheet } from './lautaMainKit'
import { axes, rowDepth } from './lautaParts'
import type { Kit } from './standKit'

/** the two glazed storeys over the lower deck: front plane, back wall, floor, the black band between them and the top */
export const BOXES = { face: 17, rear: 23.3, floor: 11.1, band: [13.8, 14.6], top: ROOF.underside } as const
const HALF = MAIN_CENTRE.half
const PIER = 0.45
const GLASS = BOXES.face + 0.12
/** the wall at the back of the boxes' rooms */
const INNER = 19.6

/** pane widths of one bay, relative; a negative one is a door */
type Panes = number[]
const P = 1
const D = -0.6
const RIBBON = [0.45, P, P, 0.45]
const lowerPanes = (k: number): Panes => (k === 0 ? [P, P, P, P] : k === 1 ? [D, P, P, P, D] : [P, P, D, P, P])

export function buildBoxes(k: Kit, { box, shared, parts }: MainBag) {
  const rand = rng(1926)
  const { floor, face, rear, band, top } = BOXES
  const deck = 20 * rowDepth
  // the walk in front of the lower boxes, on the top row
  box('step', 0, floor - 0.15, (deck + GLASS) / 2, 2 * HALF - 0.6, 0.3, GLASS - deck)
  box('black', 0, floor - 0.43, deck + 0.06, 2 * HALF - 0.6, 0.26, 0.1)
  for (let a = -36.5; a <= 36.5; a += 1.14) shared('steel', a, floor + 0.5, deck + 0.12, 0.04, 1, 0.04)
  shared('steel', 0, floor + 1.02, deck + 0.12, 2 * HALF - 0.6, 0.05, 0.07)
  parts.mesh.glass.push(sheet(k, -HALF + 0.3, HALF - 0.3, [floor + 0.15, deck + 0.12], [floor + 0.95, deck + 0.12]))

  for (const along of axes(18).filter((a) => Math.abs(a) < HALF - 1)) box('black', along, (floor + top) / 2, face + 0.08, PIER, top - floor, 0.3)
  // the ends are glazed as far back as the inner wall, so the upper terraces beside them see the whole pitch through
  for (const side of [-1, 1]) {
    const x = side * (HALF - 0.15)
    box('black', x, (9 + floor) / 2, (deck + rear) / 2, 0.3, floor - 9, rear - deck)
    box('black', x, (floor + top) / 2, (INNER + rear) / 2, 0.3, top - floor, rear - INNER)
    box('black', x, (16.9 + top) / 2, (deck + INNER) / 2, 0.3, top - 16.9, INNER - deck)
    parts.mesh.glass.push(k.quad([[x, floor, deck], [x, floor, INNER], [x, 16.9, INNER], [x, 16.9, deck]]))
    for (const back of [deck + 0.05, (deck + INNER) / 2]) box('black', x, (floor + 16.9) / 2, back, 0.09, 16.9 - floor, 0.09)
    for (const y of [floor + 0.05, band[1]]) box('black', x, y, (deck + INNER) / 2, 0.09, 0.09, INNER - deck)
  }
  box('black', 0, (band[0] + band[1]) / 2, face + 0.06, 2 * HALF - 0.6, band[1] - band[0], 0.36)
  box('black', 0, (16.9 + top) / 2, face + 0.14, 2 * HALF - 0.6, top - 16.9, 0.16)
  box('dark', 0, (floor + top) / 2, INNER, 2 * HALF - 0.6, top - floor, 0.1)
  box('dark', 0, band[1] - 0.06, (face + INNER) / 2, 2 * HALF - 0.6, 0.12, INNER - face - 0.2)

  /** frames and glass of one window from y0 to y1, a transom at `mid` */
  const window = (from: number, to: number, y0: number, y1: number, panes: Panes, mid?: number) => {
    const unit = (to - from) / panes.reduce((sum, p) => sum + Math.abs(p), 0)
    const centre = (from + to) / 2
    parts.mesh.glass.push(sheet(k, from, to, [y0, GLASS], [y1, GLASS]))
    for (const y of [y0 + 0.05, y1 - 0.05, ...(mid ? [mid] : [])]) box('black', centre, y, GLASS - 0.04, to - from, 0.1, 0.08)
    let x = from
    for (const p of [...panes, 0]) {
      box('black', x, (y0 + y1) / 2, GLASS - 0.05, 0.08, y1 - y0, 0.08)
      const width = Math.abs(p) * unit
      if (p < 0) {
        box('black', x + width / 2, y1 - 0.55, GLASS - 0.045, width, 0.08, 0.08)
        for (const edge of [0.09, width - 0.09]) box('black', x + edge, (y0 + y1 - 0.55) / 2, GLASS - 0.045, 0.07, y1 - 0.55 - y0, 0.07)
      }
      x += width
    }
  }
  /** some boxes have the light on: a warm interior on the wall behind the glass */
  const light = (from: number, to: number, y0: number, y1: number) => {
    if (rand() > 0.35) return
    parts.mesh.lit.push(sheet(k, from, to, [y0, INNER - 0.07], [y1, INNER - 0.07]))
  }

  for (let bay = -5; bay <= 5; bay++) {
    const centre = bay * ROOF.bay
    const from = Math.max(centre - ROOF.bay / 2 + PIER / 2, -HALF + 0.3)
    const to = Math.min(centre + ROOF.bay / 2 - PIER / 2, HALF - 0.3)
    const n = Math.abs(bay)
    window(from, to, floor, band[0], lowerPanes(n))
    light(from, to, floor, band[0])
    if (n === 0) {
      // the press opening: a black wall with one small window
      for (const [a, b] of [[from, -0.8], [0.8, to]]) box('black', (a + b) / 2, (band[1] + 16.9) / 2, GLASS - 0.02, b - a, 16.9 - band[1], 0.06)
      box('black', 0, (band[1] + 15) / 2, GLASS - 0.02, 1.6, 15 - band[1], 0.06)
      box('black', 0, (16.4 + 16.9) / 2, GLASS - 0.02, 1.6, 0.5, 0.06)
      window(-0.8, 0.8, 15, 16.4, [P, P], 15.7)
      parts.mesh.lit.push(k.card([0, 15.7, INNER - 0.1], 1.4, 1.2))
    } else if (n < 3) {
      window(from, to, band[1], 16.9, [P, P, D, P, P], 15.7)
      light(from, to, band[1], 16.9)
    } else {
      box('black', (from + to) / 2, (band[1] + 15.6) / 2, GLASS - 0.02, to - from, 15.6 - band[1], 0.06)
      window(from, to, 15.6, 16.9, RIBBON)
      light(from, to, 15.6, 16.9)
    }
  }
}
