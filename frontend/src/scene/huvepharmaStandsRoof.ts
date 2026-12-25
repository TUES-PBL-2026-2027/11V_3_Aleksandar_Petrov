import { ROOF } from '../demo/huvepharmaArena'
import { COLUMN, FALL, type Parts, type Stand, axes, roofY } from './huvepharmaStandsKit'
import type { Kit } from './standKit'

const OVERHANG = 0.7
const FASCIA = { h: ROOF.top - ROOF.underside, panel: 1.7, joint: 0.03 }
/** the underside sheet hangs this far below the top sheet */
const SOFFIT = 0.2
const RAFTER = { deep: 0.75, tip: 0.3 }
const FIN = { deep: 2.6, high: 1.9, thick: 0.35, tie: 7 }
const PURLINS = [7.35, 11.2, 15, 19]
// which bays carry a V brace, counted from the left end
const BRACED = { V: [1, 5, 10, 15], B: [3, 7], G: [3, 7] }

export function buildRoof(k: Kit, p: Parts, stand: Stand) {
  const { id, half } = stand
  const edge = half + OVERHANG
  const { front, back } = ROOF
  const sheet = (lift: number) => k.quad([
    [-edge, roofY(front) - lift, front + 0.05], [edge, roofY(front) - lift, front + 0.05],
    [edge, roofY(back) - lift, back], [-edge, roofY(back) - lift, back],
  ])
  p.mesh.top.push(sheet(0))
  p.mesh.under.push(sheet(SOFFIT))

  // metal cassettes along the front and round both short ends, the joints showing a darker backing
  const mid = ROOF.underside + FASCIA.h / 2
  const n = Math.round((2 * edge) / FASCIA.panel)
  const w = (2 * edge) / n
  p.box.joint.push(k.box(0, mid, front + 0.06, 2 * edge - 0.02, FASCIA.h - 0.04, 0.06))
  for (let i = 0; i < n; i++) p.box.fascia.push(k.box(-edge + (i + 0.5) * w, mid + 0.01, front, w - FASCIA.joint, FASCIA.h, 0.08))
  const m = Math.round((back - front) / FASCIA.panel)
  const d = (back - front) / m
  for (const side of [-1, 1]) {
    for (let i = 0; i < m; i++) {
      const [a, b] = [front + i * d, front + (i + 1) * d]
      const y = (at: number) => roofY(at) + 0.02 - FASCIA.h / 2
      p.box.fascia.push(k.beam([side * edge, y(a), a + FASCIA.joint / 2], [side * edge, y(b), b - FASCIA.joint / 2], 0.08, FASCIA.h))
    }
    p.box.joint.push(k.beam([side * (edge - 0.07), roofY(front) - 0.47, front + 0.1], [side * (edge - 0.07), roofY(back) - 0.47, back], 0.04, FASCIA.h - 0.08))
  }
  p.box.fascia.push(k.box(0, roofY(back) - 0.2, back, 2 * edge - 0.1, 0.42, 0.08))

  for (const at of PURLINS) p.box.steel.push(k.box(0, roofY(at) - SOFFIT - 0.09, at, 2 * edge - 0.2, 0.16, 0.1))

  const columns = axes(half)
  columns.forEach((along, i) => {
    const under = roofY(COLUMN.back) - SOFFIT
    p.box.column.push(k.box(along, under / 2, COLUMN.back, COLUMN.w, under, COLUMN.d))
    // tapered I-rafter: a web that narrows from the column to both edges, under a top and over a bottom flange
    const top = (at: number) => roofY(at) - SOFFIT + 0.01
    const ends: [number, number][] = [[front + 0.1, RAFTER.tip], [COLUMN.back, RAFTER.deep], [back - 0.05, RAFTER.tip]]
    p.mesh.web.push(k.prism([
      ...ends.map(([at]): [number, number] => [at, top(at)]),
      ...[...ends].reverse().map(([at, deep]): [number, number] => [at, top(at) - deep]),
    ], along - 0.04, 0.08))
    for (const [j, [at, deep]] of ends.slice(0, -1).entries()) {
      const [next, nextDeep] = ends[j + 1]
      p.box.steel.push(k.beam([along, top(at) - deep, at], [along, top(next) - nextDeep, next], 0.28, 0.07))
    }
    p.box.white.push(k.beam([along, roofY(front) + 0.025, front + 0.1], [along, roofY(back) + 0.025, back - FIN.deep], 0.26, 0.05))

    // the white fin on the back edge and the rod holding the roof from its top
    const [a, b, y] = [back - FIN.deep, back + 0.03, roofY(back)]
    const low = roofY(a) - 0.02
    p.mesh.fin.push(k.prism([[a, low], [b, y - 0.05], [b, y + FIN.high], [b - 0.55, y + FIN.high], [a, low + 0.4]], along - FIN.thick / 2, FIN.thick))
    p.box.galv.push(k.beam([along, y + FIN.high - 0.1, back - 0.35], [along, roofY(a - FIN.tie + FIN.deep), a - FIN.tie + FIN.deep], 0.07))

    if (i % 2) p.box.lamp.push(k.box(along, top(9.5) - 0.62, 9.5, 1.7, 0.07, 0.12))
    if (BRACED[id].includes(i)) {
      const to = columns[i + 1]
      const foot: [number, number, number] = [(along + to) / 2, 11, COLUMN.back - 0.32]
      for (const x of [along, to]) p.box.steel.push(k.beam([x, under - 0.3, COLUMN.back - 0.32], foot, 0.13, 0.06))
    }
  })

  // В has a thin rail between the fins
  if (id !== 'V') return
  const y = roofY(back)
  for (const lift of [0.55, 1.05]) p.box.galv.push(k.box(0, y + lift, back - 0.12, columns[columns.length - 1] - columns[0], 0.05, 0.05))
  columns.slice(1).forEach((to, i) => p.box.galv.push(k.box((columns[i] + to) / 2, y + 0.52, back - 0.12, 0.05, 1.08, 0.05)))
}

/** the white panel for the crest on the outer face of Г's last fin at the В end */
export function crestPanel(k: Kit, p: Parts, half: number) {
  const along = axes(half)[axes(half).length - 1] + FIN.thick / 2
  const y = roofY(ROOF.back) + FALL + 0.55
  p.box.white.push(k.box(along + 0.04, y, ROOF.back - 0.8, 0.08, 1.7, 1.7))
  p.mesh.crest.push(k.card([along + 0.1, y, ROOF.back - 0.8], 1.45, 1.45, 1))
}
