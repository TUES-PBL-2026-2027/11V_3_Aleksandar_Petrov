import { MAIN_CUTS, oldStand } from '../demo/huvepharmaArena'
import { Shape } from 'three'
import { type Bag, type Span, wz } from './huvepharmaMainKit'

const { h0, rise, rowDepth, rows } = oldStand
/** the side terraces' parapet: its rear face, its top and the last tread in front of it */
const PARAPET = { back: rows * rowDepth, top: h0 + (rows - 1) * rise + 1.1, tread: h0 + (rows - 1) * rise }
const CABINS: { x: Span }[] = [{ x: [-50, -41.5] }, { x: [-36.5, -19] }]
const CABIN = { front: 9.6, back: 18.3, floor: 6.9, sill: 7.8, head: 9.05, top: 9.5 }
const FENCE = { back: PARAPET.back + 0.15, top: PARAPET.tread + 2.2 }
const LANDING = 8.9

function doors(b: Bag, xs: number[], y: number, back: number) {
  for (const x of xs) {
    b.box('steel', [x - 0.62, x + 0.62], [y, y + 2.25], [back - 0.02, back + 0.02])
    b.box('chair', [x - 0.55, x + 0.55], [y, y + 2.18], [back - 0.04, back + 0.04])
  }
}

/** two-storey cabins behind the left blocks, with the stair gap between them */
function cabins(b: Bag) {
  const { front, back, floor, sill, head, top } = CABIN
  for (const { x: [x0, x1] } of CABINS) {
    b.box('grey', [x0, x1], [0, floor], [front, back])
    b.box('white', [x0 - 0.05, x1 + 0.05], [floor, sill], [front - 0.15, back + 0.05])
    b.box('render', [x0, x1], [sill, head], [front + 0.1, back])
    b.box('dark', [x0 - 0.4, x1 + 0.4], [head, top], [front - 0.25, back + 0.4])
    b.box('render', [x0 - 0.2, x1 + 0.2], [top - 0.01, top + 0.02], [front - 0.05, back + 0.2])
    // the long lit window strip towards the pitch
    b.box('window', [x0 + 0.4, x1 - 0.4], [sill + 0.1, head - 0.1], [front + 0.06, front + 0.11])
    const panes = Math.round((x1 - x0 - 0.8) / 1.5)
    for (let k = 0; k <= panes; k++) {
      const x = x0 + 0.4 + (x1 - x0 - 0.8) * k / panes
      b.box('dark', [x - 0.04, x + 0.04], [sill, head], [front + 0.02, front + 0.08])
    }
    const mid = (x0 + x1) / 2
    doors(b, [mid - 2.5, mid + 2.5], 4.6, front)
    doors(b, [mid - 2, mid + 2], 0, back)
    for (const x of [mid - 2.5, mid + 2.5]) b.box('concrete', [x - 0.9, x + 0.9], [4.45, 4.6], [front - 0.8, front])
  }
  flight(b, [-39, 0], [-39, PARAPET.top], [15, 8.15], 1.8)
}

/** a steel stair between two [x, y] ends; `back` gives each end's depth, so it can run along the stand or out from it */
function flight(b: Bag, from: [number, number], to: [number, number], back: Span, width: number) {
  const steps = Math.ceil((to[1] - from[1]) / 0.2)
  const along = from[0] !== to[0]
  const at = (t: number, across: number, lift: number): [number, number, number] => [
    from[0] + (to[0] - from[0]) * t + (along ? 0 : across),
    from[1] + (to[1] - from[1]) * t + lift,
    back[0] + (back[1] - back[0]) * t + (along ? across : 0),
  ]
  for (let k = 0; k < steps; k++) {
    const [x, y, d] = at((k + 0.5) / steps, 0, 0)
    const run = Math.abs(along ? to[0] - from[0] : back[1] - back[0]) / steps + 0.03
    const [w, deep] = along ? [run, width] : [width, run]
    b.box('steel', [x - w / 2, x + w / 2], [y - 0.03, y + 0.03], [d - deep / 2, d + deep / 2])
  }
  for (const side of [-width / 2, width / 2]) {
    b.beam('dark', at(0, side, -0.08), at(1, side, -0.08), 0.06, 0.22)
    b.beam('silver', at(0, side, 1), at(1, side, 1), 0.05)
    for (let k = 0; k <= 4; k++) b.beam('silver', at(k / 4, side, 0), at(k / 4, side, 1), 0.04)
  }
  const [x, y, d] = at(0.5, 0, -0.15)
  b.box('dark', [x - 0.07, x + 0.07], [0, y], [d - 0.07, d + 0.07])
}

/** a railed steel platform on posts down to the ground */
function landing(b: Bag, [x0, x1]: Span, y: number, [b0, b1]: Span) {
  b.box('steel', [x0, x1], [y - 0.12, y], [b0, b1])
  for (const x of [x0 + 0.08, x1 - 0.08]) for (const d of [b0 + 0.08, b1 - 0.08]) b.box('dark', [x - 0.06, x + 0.06], [0, y - 0.1], [d - 0.06, d + 0.06])
  for (const h of [y + 0.55, y + 1]) b.box('silver', [x0, x1], [h, h + 0.05], [b0, b0 + 0.05])
  for (let x = x0 + 0.03; x <= x1; x += (x1 - x0 - 0.06) / 6) b.box('silver', [x - 0.02, x + 0.02], [y, y + 1.02], [b0 + 0.005, b0 + 0.045])
}

function stairsUp(b: Bag) {
  // left: one flight up along the cabins, then a walk back to the deck
  flight(b, [-24.6, PARAPET.tread], [-18.5, LANDING], [8.75, 8.75], 1.1)
  landing(b, [-18.5, -17.58], LANDING, [8.2, 13.6])
  // right: up and back again, ending on the deck
  flight(b, [18.6, PARAPET.tread], [22.6, 7.1], [9.95, 9.95], 1)
  landing(b, [22.6, 23.8], 7.1, [9.4, 13.6])
  flight(b, [22.6, 7.1], [20, LANDING], [13.05, 13.05], 1)
  landing(b, [17.58, 20], LANDING, [12.55, 13.6])
}

/** black bar fence behind the last row, its top bent towards the pitch */
function fence(b: Bag) {
  const { back, top } = FENCE
  const last = MAIN_CUTS[MAIN_CUTS.length - 1]
  for (const [from, to] of [[MAIN_CUTS[0], -17.95], [17.95, last]] as Span[]) {
    const count = Math.round((to - from) / 0.16)
    for (let k = 0; k <= count; k++) {
      const x = from + (to - from) * k / count
      const w = k % 16 ? 0.012 : 0.04
      b.box('fence', [x - w, x + w], [PARAPET.top - 0.02, top], [back - w, back + w])
      b.beam('fence', [x, top, back], [x, top + 0.3, back - 0.32], w * 2)
    }
    for (const y of [PARAPET.top + 0.12, top - 0.08]) b.box('fence', [from, to], [y, y + 0.05], [back - 0.03, back + 0.03])
  }
}

/** white tv cabins on legs behind the right blocks */
function tvCabins(b: Bag) {
  const [floor, half, front] = [3.5, 1.25, 13.05]
  for (const x of [33, 37, 55]) {
    for (const dx of [-half + 0.15, half - 0.15]) for (const d of [front + 0.15, front + 2.35]) b.box('steel', [x + dx - 0.07, x + dx + 0.07], [0, floor], [d - 0.07, d + 0.07])
    b.box('white', [x - half, x + half], [floor, floor + 2.3], [front, front + 2.5])
    b.box('dark', [x - half - 0.15, x + half + 0.15], [floor + 2.3, floor + 2.45], [front - 0.25, front + 2.65])
    b.box('window', [x - 0.9, x + 0.9], [floor + 1, floor + 1.9], [front - 0.03, front + 0.02])
  }
}

/** the lattice camera tower with its small open cabin and slanted roof */
function tvTower(b: Bag) {
  const [x, back, deck, half] = [27, 9.4, 8.2, 0.85]
  const corners: Span[] = [[-half, -half], [half, -half], [half, half], [-half, half]]
  corners.forEach(([dx, dz], i) => {
    const [nx, nz] = corners[(i + 1) % 4]
    b.box('steel', [x + dx - 0.05, x + dx + 0.05], [0, deck], [back + dz - 0.05, back + dz + 0.05])
    for (let y = 0; y < deck - 1; y += 2.05) {
      b.beam('steel', [x + dx, y, back + dz], [x + nx, y + 2.05, back + nz], 0.04)
      b.beam('steel', [x + dx, y + 2.05, back + dz], [x + nx, y + 2.05, back + nz], 0.04)
    }
    for (const h of [deck + 0.55, deck + 1.05]) b.beam('silver', [x + dx * 1.3, h, back + dz * 1.3], [x + nx * 1.3, h, back + nz * 1.3], 0.05)
    b.box('silver', [x + dx * 1.3 - 0.025, x + dx * 1.3 + 0.025], [deck, deck + 1.07], [back + dz * 1.3 - 0.025, back + dz * 1.3 + 0.025])
  })
  b.box('dark', [x - 1.15, x + 1.15], [deck, deck + 0.1], [back - 1.15, back + 1.15])
  b.box('white', [x - 0.8, x + 0.8], [deck + 0.1, deck + 2.1], [back + 0.6, back + 0.7])
  b.box('white', [x - 0.8, x - 0.72], [deck + 0.1, deck + 2.1], [back - 0.2, back + 0.6])
  b.side('white', [[back - 0.8, deck + 2.3], [back + 0.85, deck + 2.05], [back + 0.85, deck + 2.15], [back - 0.8, deck + 2.4]], [x - 1, x + 1])
  b.box('steel', [x + 0.68, x + 0.74], [deck, deck + 2.25], [back - 0.55, back - 0.49])
  b.box('black', [x - 0.15, x + 0.25], [deck + 1.25, deck + 1.55], [back - 0.75, back - 0.3])
  b.box('black', [x, x + 0.06], [deck, deck + 1.25], [back - 0.55, back - 0.49])
}

/** the low curved concrete walls closing the corner towards Г, with paving between them */
function curvedEnd(b: Bag) {
  const x = MAIN_CUTS[MAIN_CUTS.length - 1] + 0.05
  const thick = 0.3
  /** a strip `thick` wide along a bend from the stand's end to the end stand, in [x, world z] */
  const bend = (start: number, over: [number, number], end: [number, number], wide: number) => new Shape()
    .moveTo(x, wz(start))
    .quadraticCurveTo(over[0], over[1], end[0], end[1])
    .lineTo(end[0] - wide, end[1])
    .quadraticCurveTo(over[0] - wide, over[1] + wide, x, wz(start) + wide)
  b.plan('concrete', bend(0.1, [62.6, -43.3], [62.3, -38.4], thick), [0, 1.3])
  b.plan('concrete', bend(3.9, [64.6, -47], [64.3, -38.5], thick), [0, 1.75])
  b.plan('concrete', bend(7.9, [66.8, -51.2], [66.4, -38.6], thick), [0, 2.3])
  b.plan('render', new Shape()
    .moveTo(x, wz(0))
    .quadraticCurveTo(62.6, -43.3, 62.3, -38.4)
    .lineTo(66.4, -38.6)
    .quadraticCurveTo(66.8, -51.2, x, wz(7.9)), [0, 0.06])
}

/** plain rear walls with doors, windows and the media entrance, so nothing looks hollow */
function rearWalls(b: Bag) {
  doors(b, [-54, -46, -31, -23, 26, 31, 43, 49, 58], 0, PARAPET.back + 0.3)
  const back = 16.5
  doors(b, [-13, -8, 8, 13], 0, back)
  for (const x of [-14, -10, -6, 6, 10, 14]) {
    for (const y of [4.3, 9.9]) {
      b.box('steel', [x - 1, x + 1], [y - 0.08, y + 1.38], [back - 0.02, back + 0.03])
      b.box('window', [x - 0.9, x + 0.9], [y, y + 1.3], [back, back + 0.05])
    }
  }
  b.box('black', [-2.2, 2.2], [0, 2.7], [back - 0.02, back + 0.04])
  b.box('window', [-2, 2], [0.05, 2.55], [back, back + 0.06])
  for (const x of [-2, -0.7, 0.7, 2]) b.box('steel', [x - 0.04, x + 0.04], [0, 2.6], [back + 0.02, back + 0.09])
  b.box('dark', [-3.2, 3.2], [2.9, 3.15], [back, back + 2])
  for (const x of [-3, 3]) b.box('steel', [x - 0.06, x + 0.06], [0, 2.9], [back + 1.8, back + 1.92])
  b.box('lamp', [-1.5, 1.5], [2.87, 2.91], [back + 0.8, back + 1])
}

export function rear(b: Bag) {
  cabins(b)
  stairsUp(b)
  fence(b)
  tvCabins(b)
  tvTower(b)
  curvedEnd(b)
  rearWalls(b)
}
