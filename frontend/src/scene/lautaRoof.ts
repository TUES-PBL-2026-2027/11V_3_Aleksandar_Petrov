import { ROOF } from '../demo/lauta'
import { COLUMN, GROUND, type Parts, columnAt, wallQuad } from './lautaBase'
import type { Kit } from './standKit'

const TOP = ROOF.top - 0.06
/** the dark sheet under the roof; the rafters hang from it */
const UNDER = ROOF.top - 0.25
const RAFTER = { tip: 0.35, deep: 1.25 }
const PURLINS = [6.4, 9.4, 12.4, 15.4, 18.4, 21.4, 24.1]
const FIN = { front: 21.3, back: 22 }
const TIE = { from: 24.9, high: 21.35, to: 14, apart: 0.2 }
const LAMP = { y: ROOF.top + 0.5, back: ROOF.front + 0.05 }

/** the standard roof over `from`..`to` metres along a stand: sheet, edge, rafters, purlins, lamps on the front edge */
export function buildRoof(k: Kit, p: Parts, { from, to, columns, lamps }: { from: number; to: number; columns: number[]; lamps: number[] }) {
  const { front, back } = ROOF
  const mid = (from + to) / 2
  const long = to - from
  p.mesh.roofTop.push(k.quad([[from + 0.02, TOP, front + 0.02], [to - 0.02, TOP, front + 0.02], [to - 0.02, TOP, back], [from + 0.02, TOP, back]]))
  p.mesh.roofUnder.push(k.quad([[from + 0.04, UNDER, front + 0.04], [to - 0.04, UNDER, front + 0.04], [to - 0.04, UNDER, back - 0.04], [from + 0.04, UNDER, back - 0.04]]))

  // the ribbed edge round the front and both ends, with a capping on top and a lip below
  const [low, high] = [ROOF.underside, ROOF.top + 0.05]
  p.mesh.roofTop.push(wallQuad(k, [from, front], [to, front], low, high))
  for (const x of [from, to]) p.mesh.roofTop.push(wallQuad(k, [x, front], [x, back], low, high))
  for (const y of [low, high]) {
    p.box.roofTrim.push(k.box(mid, y, front, long + 0.1, 0.07, 0.1))
    for (const x of [from, to]) p.box.roofTrim.push(k.box(x, y, (front + back) / 2, 0.1, 0.066, back - front - 0.1))
  }
  p.box.roofTrim.push(k.box(mid, (UNDER + TOP) / 2, back - 0.02, long - 0.06, TOP - UNDER + 0.04, 0.06))

  for (const at of PURLINS) p.box.steel.push(k.box(mid, UNDER - 0.08, at, long - 0.16, 0.14, 0.1))

  const deepest = columnAt('front', UNDER - RAFTER.deep) + 0.2
  columns.forEach((along, i) => {
    // the raised strip in the top sheet, and the tapered rafter under it
    p.box.roofTrim.push(k.box(Math.min(to - 0.3, Math.max(from + 0.3, along)), TOP + 0.03, (front + back) / 2, 0.42, 0.05, back - front - 0.2))
    const ends: [number, number][] = [[front + 0.06, RAFTER.tip], [deepest, RAFTER.deep], [back - 0.06, RAFTER.tip]]
    p.mesh.steel.push(k.prism([
      [front + 0.06, UNDER + 0.01], [back - 0.06, UNDER + 0.01],
      ...[...ends].reverse().map(([at, deep]): [number, number] => [at, UNDER - deep]),
    ], along - 0.07, 0.14))
    for (let j = 0; j < 2; j++) p.box.steel.push(k.beam([along, UNDER - ends[j][1], ends[j][0]], [along, UNDER - ends[j + 1][1], ends[j + 1][0]], 0.3, 0.08))

    // wind bracing in the end bays and the middle one
    const next = columns[i + 1]
    if (next === undefined || ![0, columns.length - 2, (columns.length - 2) >> 1].includes(i)) return
    for (const [a, b] of [[PURLINS[0], PURLINS[3]], [PURLINS[3], PURLINS[6]]]) {
      p.box.steel.push(k.beam([along, UNDER - 0.2, a], [next, UNDER - 0.2, b], 0.07), k.beam([next, UNDER - 0.23, a], [along, UNDER - 0.23, b], 0.07))
    }
  })

  // on short posts along the front edge
  for (const along of lamps) {
    p.box.lampBody.push(k.box(along, high + 0.14, LAMP.back + 0.14, 0.1, 0.28, 0.1))
    buildLamp(k, p, along, LAMP.y, LAMP.back)
  }
}

/** a square floodlight head at (along, y, back), tipped down at the pitch */
export function buildLamp(k: Kit, p: Parts, along: number, y: number, back: number) {
  p.box.lampBody.push(k.beam([along, y - 0.04, back - 0.06], [along, y + 0.08, back + 0.22], 0.66, 0.48))
  // LampBank sizes a glow by how far its lenses spread: two halves make the lens, two specks widen the glow so it is no candle flame
  for (const [side, w, h] of [[-0.44, 0.001, 0.001], [-0.146, 0.288, 0.38], [0.146, 0.288, 0.38], [0.44, 0.001, 0.001]]) {
    p.box.lamp.push(k.beam([along + side, y - 0.074, back - 0.14], [along + side, y - 0.035, back - 0.049], w, h))
  }
}

/** one slanted column with its fin over the roof and the two tie rods */
export function buildColumn(k: Kit, p: Parts, along: number) {
  const x = along - COLUMN.thick / 2
  const [a, b] = [columnAt('front', FIN.front), columnAt('back', FIN.back)]
  p.mesh.column.push(k.prism([[columnAt('front', GROUND), GROUND], [columnAt('back', GROUND), GROUND], [b, FIN.back], [a, FIN.front]], x, COLUMN.thick))
  // the dark capping on the slanted top
  p.box.steel.push(k.beam([along, FIN.front + 0.05, a - 0.06], [along, FIN.back + 0.05, b + 0.06], COLUMN.thick + 0.08, 0.1))
  for (const side of [-TIE.apart, TIE.apart]) {
    p.box.tie.push(k.beam([along + side, TIE.high, TIE.from], [along + side, ROOF.top + 0.04, TIE.to], 0.1))
    p.box.tie.push(k.box(along + side, ROOF.top + 0.03, TIE.to, 0.18, 0.12, 0.5))
  }
}
