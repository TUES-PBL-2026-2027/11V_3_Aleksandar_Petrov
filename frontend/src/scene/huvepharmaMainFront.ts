import { centreLower, TUNNEL_BOX } from '../demo/huvepharmaArena'
import type { Bag } from './huvepharmaMainKit'

const { h0, rise, rowDepth, rows } = centreLower
const CENTRE = 17.6
// the lower, wider foot of the tunnel box with the doorway in it, and the narrower head above
const FOOT = { half: 3.5, top: 3.1, face: -0.25, back: 0.38 }
const HEAD = { top: 4.8, face: -0.12, back: 6.38 }
const DOOR = { half: 1.45, top: 2.5 }
const STEP = { rise: 0.17, run: 0.3, count: 10, from: 0.5 }
/** the yellow stair beside the box, stopping short of the first seat */
const STAIR = { from: 3.1, to: 4.87 }
const SHELTER = { from: 4.6, to: 7, front: -4, back: -2.6, lip: 1.45, top: 1.95 }
const SIDES = [-1, 1]
const span = (side: number, a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b])

/** flat grey cladding on the wall under the centre seats, in separate panels */
function cladding(b: Bag) {
  for (const side of SIDES) {
    const count = 6
    const width = (CENTRE - FOOT.half) / count
    b.box('dark', span(side, FOOT.half, CENTRE), [0, h0 + 0.005], [-0.12, 0.01])
    for (let k = 0; k < count; k++) {
      const from = FOOT.half + k * width
      b.box('grey', span(side, from + 0.01, from + width - 0.01), [0, h0 + 0.012], [-0.16, -0.1])
    }
  }
}

function tunnel(b: Bag) {
  const half = TUNNEL_BOX.half - 0.02
  for (const side of SIDES) {
    b.box('grey', span(side, DOOR.half, FOOT.half), [0, FOOT.top], [FOOT.face, FOOT.back])
    b.box('grey', span(side, DOOR.half, half), [0, FOOT.top], [FOOT.back, HEAD.back])
    // dark lining and the thick black frame
    b.box('black', span(side, DOOR.half - 0.03, DOOR.half + 0.01), [0, DOOR.top], [-0.2, 4.2])
    b.box('black', span(side, DOOR.half - 0.01, DOOR.half + 0.22), [0, DOOR.top + 0.2], [FOOT.face - 0.06, FOOT.face + 0.02])
  }
  b.box('black', [-DOOR.half - 0.01, DOOR.half + 0.01], [DOOR.top, DOOR.top + 0.2], [FOOT.face - 0.05, FOOT.face + 0.02])
  b.box('grey', [-DOOR.half, DOOR.half], [DOOR.top + 0.01, FOOT.top], [FOOT.face + 0.005, HEAD.back])
  b.box('black', [-DOOR.half, DOOR.half], [0, DOOR.top], [4.2, 4.3])
  b.box('black', [-DOOR.half, DOOR.half], [DOOR.top - 0.02, DOOR.top + 0.02], [-0.2, 4.2])
  for (let k = 0; k < STEP.count; k++) {
    const [from, top] = [STEP.from + k * STEP.run, (k + 1) * STEP.rise]
    b.box('brown', [-DOOR.half + 0.02, DOOR.half - 0.02], [0, top], [from, from + STEP.run])
    b.box('tan', [-DOOR.half + 0.03, DOOR.half - 0.03], [top - 0.025, top + 0.008], [from - 0.008, from + 0.04])
  }
  b.box('lamp', [-0.75, 0.75], [DOOR.top + 0.25, DOOR.top + 0.34], [FOOT.face - 0.04, FOOT.face + 0.01])

  // the head, the plate that carries the emblem and the thin rail on the roof
  b.box('grey', [-half, half], [FOOT.top + 0.002, HEAD.top], [HEAD.face, HEAD.back])
  b.box('silver', [-0.85, 0.85], [3.4, 4.4], [HEAD.face - 0.05, HEAD.face + 0.01])
  for (const x of [-half + 0.05, -half / 2, 0, half / 2, half - 0.05]) b.box('steel', [x - 0.025, x + 0.025], [HEAD.top, HEAD.top + 0.75], [0, 0.05])
  for (const y of [HEAD.top + 0.4, HEAD.top + 0.75]) b.box('steel', [-half, half], [y - 0.025, y + 0.025], [-0.005, 0.055])
}

/** yellow half steps beside the box, and plain concrete ones in the strip left between */
function stairs(b: Bag) {
  for (const side of SIDES) {
    const yellow = span(side, STAIR.from, STAIR.to)
    const strip = span(side, TUNNEL_BOX.half + 0.01, STAIR.from - 0.01)
    for (let r = 0; r < rows; r++) {
      const [d, y] = [r * rowDepth, h0 + r * rise]
      const half = d + rowDepth / 2
      // tread and riser plates of the row, then the half step on its rear half
      b.box('concrete', yellow, [r ? y - rise / 2 : y - 0.05, y], [d - 0.008, half])
      b.box('yellow', yellow, [y, y + 0.015], [d - 0.015, half])
      b.box('concrete', yellow, [y, y + rise / 2], [half, d + rowDepth])
      b.box('yellow', yellow, [y + rise * 0.15, y + rise / 2], [half - 0.008, half])
      b.box('yellow', yellow, [y - rise * 0.35, y], [d - 0.015, d - 0.008])
      b.box('yellow', yellow, [y + rise / 2, y + rise / 2 + 0.015], [half - 0.008, d + rowDepth])
      b.box('concrete', strip, [y, y + rise / 2], [half, d + rowDepth])
    }
  }
}

/** the two short shelters beside the tunnel, open to the pitch */
function shelters(b: Bag) {
  const { front, back, lip, top } = SHELTER
  const curve = Array.from({ length: 9 }, (_, k) => k / 8)
  const point = (t: number): [number, number] => [back - t * (back - front), lip + (top - lip) * (1 - t * t)]
  for (const side of SIDES) {
    const x = span(side, SHELTER.from, SHELTER.to)
    b.box('dark', x, [0, 0.05], [front, back])
    const roof = curve.map(point)
    b.side('glass', [...roof, ...[...roof].reverse().map(([d, y]): [number, number] => [d, y - 0.02])], x)
    for (const end of x) {
      b.side('glass', [[back, 0.06], ...roof, [front, 0.06]], [end - 0.008, end + 0.008])
      curve.slice(1).forEach((t, i) => b.beam('white', [end, point(curve[i])[1], point(curve[i])[0]], [end, point(t)[1], point(t)[0]], 0.06))
      for (const [d, h] of [point(0), point(1)]) b.box('white', [end - 0.03, end + 0.03], [0, h], [d - 0.03, d + 0.03])
    }
    b.beam('white', [x[0], lip, front], [x[1], lip, front], 0.05)
    b.beam('white', [x[0], top, back], [x[1], top, back], 0.05)
    // three bright green bench seats on the left, two dark green chairs on the right
    const seats = side < 0 ? [-0.6, 0, 0.6] : [-0.45, 0.45]
    for (const offset of seats) {
      const cx = side * (SHELTER.from + SHELTER.to) / 2 + offset
      const finish = side < 0 ? 'bright' : 'chair'
      b.box(finish, [cx - 0.27, cx + 0.27], [0.42, 0.52], [back - 0.75, back - 0.28])
      b.box(finish, [cx - 0.26, cx + 0.26], [0.52, side < 0 ? 0.82 : 1.15], [back - 0.34, back - 0.26])
      b.box('steel', [cx - 0.04, cx + 0.04], [0.05, 0.43], [back - 0.55, back - 0.47])
    }
  }
}

export function front(b: Bag) {
  cladding(b)
  tunnel(b)
  stairs(b)
  shelters(b)
}
