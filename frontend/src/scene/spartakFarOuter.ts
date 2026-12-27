import { BENDS } from '../demo/spartakVarna'
import { type Path, type Seg, along, band, carve } from './band'
import { BACK, type Bag, RUN, arc, deg, frame, length, paths, spot, sweep } from './spartakFarKit'
import { nosing } from './spartakFarSteps'

const DECK = { y: 4.9, width: 2.5, wide: 5, bank: 10, ground: -0.6, fence: 1.8 }
const OLD_TUNNEL_BAY = arc('SW', RUN.paintedEnd, RUN.closedFrom)
const GATEHOUSE = { x: -92.9, z: -42.1, angle: -34, width: 7.1, depth: 6.4, roof: 7, exit: 218 }
const STRETCHES: [Seg[], back: number, width: number][] = [
  [[arc('SE', BENDS.familyFrom, 90), { slot: 'S', s0: 0, s1: 1 }, arc('SW', 90, RUN.guestFrom)], BACK.bare, DECK.width],
  [[arc('SW', RUN.guestFrom, 180), arc('NW', 180, RUN.bayTo)], BACK.bare, DECK.wide],
  [[arc('NW', RUN.bayTo, BENDS.wingLeft)], BACK.wing, DECK.wide],
]

/** the paved deck behind the terraces, its blue mesh fence and the grass bank outside; it meets the main side's bank at its two ends */
function banks(bag: Bag) {
  for (const [segs, back, width] of STRETCHES) {
    const edge = back + width
    const terraceDeck = [[back + 0.02, DECK.ground], [back + 0.02, DECK.y], [edge, DECK.y]] as [number, number][]
    const solid = carve(segs, [{ slot: OLD_TUNNEL_BAY.slot, s: (OLD_TUNNEL_BAY.s0 + OLD_TUNNEL_BAY.s1) / 2,
      width: (OLD_TUNNEL_BAY.s1 - OLD_TUNNEL_BAY.s0) * length('SW') }], length)
    bag.add('concrete', sweep(solid, terraceDeck))
    if (solid.length > segs.length) {
      bag.add('bankEarth', sweep([OLD_TUNNEL_BAY], [[back - 4.7, 0.05], [back - 2.1, 2.8], [back + 0.02, DECK.y]]))
      bag.add('concrete', sweep([OLD_TUNNEL_BAY], terraceDeck.slice(1)))
    }
    bag.add('bank', sweep(segs, [[edge, DECK.y], [edge + DECK.bank, DECK.ground]]))
    const d = edge - 0.1
    const fence = carve(segs, [{ slot: 'NW', s: deg('NW', GATEHOUSE.exit), width: 1.9 }], length)
    bag.add('outerMesh', sweep(fence, [[d, DECK.y + 0.1], [d, DECK.y + DECK.fence]]))
    for (const y of [DECK.y + 0.12, DECK.y + DECK.fence]) bag.rail('cage', fence, d, y, 0.06)
    for (const p of along(paths(fence, d), 2.5)) bag.beam('cage', [p.x, DECK.y, p.z], [p.x, DECK.y + DECK.fence + 0.05, p.z], 0.09)
  }
  // closes the step between the narrow and the wide deck
  const at = spot('SW', deg('SW', RUN.guestFrom), BACK.bare + (DECK.width + DECK.wide) / 2)
  bag.block('concrete', at.box(0, DECK.y / 2 - 0.02, 0, 0.1, DECK.y, DECK.wide - DECK.width))
}

function visitors(bag: Bag) {
  // the concrete cheek at the first end
  for (let k = 0; k < 10; k++) {
    const d = k * 1.01
    const at = spot('SW', deg('SW', RUN.guestFrom), d + 0.5)
    const h = nosing(d + 1) + 0.25
    bag.block('concrete', at.box(0, h / 2, 0, 0.35, h, 1.02))
  }
  // crush barriers on every other step
  for (const [slot, from, to] of [['SW', RUN.guestFrom + 1.5, 179.5], ['NW', 180.5, RUN.guestTo - 3]] as const) {
    for (const row of [2, 4, 6, 8]) {
      const d = 1.1 + (row - 1) * 0.9 + 1.1
      const y = nosing(d - 0.35)
      const span = [{ slot, s0: deg(slot, from + (row % 4) * 0.4), s1: deg(slot, to) }]
      const points = along(paths(span, d), 3.4)
      points.slice(1).forEach((q, i) => {
        const p = points[i]
        const end = [p.x + (q.x - p.x) * 0.7, p.z + (q.z - p.z) * 0.7]
        bag.beam('blue', [p.x, y + 1.05, p.z], [end[0], y + 1.05, end[1]], 0.07)
        for (const [x, z] of [[p.x, p.z], end]) bag.beam('blue', [x, y - 0.05, z], [x, y + 1.05, z], 0.07)
      })
    }
  }
  const rail = [arc('SW', RUN.guestFrom, 180), arc('NW', 180, RUN.guestTo)]
  for (const y of [5.3, 5.85]) bag.rail('blue', rail, BACK.bare + 0.15, y, 0.06)
  for (const p of along(paths(rail, BACK.bare + 0.15), 2)) bag.beam('blue', [p.x, DECK.y, p.z], [p.x, 5.85, p.z], 0.07)
}

/** two white and blue site cabins end to end on the deck, behind the bend */
function cabins(bag: Bag) {
  for (const degrees of [160.6, 166.1]) {
    const at = spot('SW', deg('SW', degrees), BACK.bare + 2.2)
    // the narrow deck stops short of them
    bag.block('concrete', at.box(0, DECK.y / 2 - 0.04, 0.1, 6.1, DECK.y, 3))
    bag.box('cabin', at.box(0, DECK.y + 1.3, 0, 6, 2.6, 2.6))
    bag.box('blue', at.box(0, DECK.y + 2.68, 0, 6.1, 0.16, 2.7))
    bag.box('blue', at.box(0, DECK.y + 0.3, -1.32, 6.02, 0.4, 0.03))
    for (const x of [-1.8, 0.2, 2]) bag.box('black', at.box(x, DECK.y + 1.55, -1.32, 0.9, 0.8, 0.03))
  }
}

/** the white gatehouse on the bank, two of its sides open */
function gatehouse(bag: Bag) {
  const { x, z, angle, width: w, depth: d, roof: top } = GATEHOUSE
  const at = frame(x, z, angle * Math.PI / 180)
  bag.block('cabin', at.box(0, (DECK.y + DECK.ground) / 2, 0, w, DECK.y - DECK.ground, d))
  bag.box('cabin', at.box(0, top + 0.15, 0, w + 0.5, 0.3, d + 0.5))
  bag.box('cabin', at.box(0, (DECK.y + top) / 2, d / 2 - 0.15, w, top - DECK.y, 0.3))
  bag.box('cabin', at.box(0, (DECK.y + top) / 2, -d / 2 + 0.15, w, top - DECK.y, 0.3))
  for (const [x, z] of [[1, 1], [1, -1], [-1, 1]]) bag.box('cabin', at.box(x * (w / 2 - 0.15), (DECK.y + top) / 2, z * (d / 2 - 0.15), 0.3, top - DECK.y, 0.3))
  const deck = spot('NW', deg('NW', GATEHOUSE.exit), BACK.bare + DECK.wide - 0.2)
  const walk = [[-111.5, 0.3, -48.6], [-105.7, 1.15, -52.8], [-98.6, 3.6, -47.7],
    at.at(-w / 2, DECK.y, 0).toArray(), [x, DECK.y, z], at.at(w / 2, DECK.y, 0).toArray(),
    deck.at(0, DECK.y, 0).toArray()] as [number, number, number][]
  for (let i = 1; i < walk.length; i++) {
    const [a, b] = [walk[i - 1], walk[i]]
    const half = 0.85
    const run = Math.hypot(b[0] - a[0], b[2] - a[2])
    const dx = (a[2] - b[2]) * half / run
    const dz = (b[0] - a[0]) * half / run
    if (i <= 3 || i === 6) {
      // solid concrete ramp/bridge down to ground so the approach never floats in mid-air
      const leftBot: Path = [[a[0] - dx, a[2] - dz], [b[0] - dx, b[2] - dz]]
      const leftTop: Path = [[a[0] - dx, a[2] - dz, a[1]], [b[0] - dx, b[2] - dz, b[1]]]
      const rightTop: Path = [[a[0] + dx, a[2] + dz, a[1]], [b[0] + dx, b[2] + dz, b[1]]]
      const rightBot: Path = [[a[0] + dx, a[2] + dz], [b[0] + dx, b[2] + dz]]
      bag.add('concrete', band([
        { paths: [leftBot], y: DECK.ground },
        { paths: [leftTop], y: 0 },
        { paths: [rightTop], y: 0 },
        { paths: [rightBot], y: DECK.ground },
      ]))
      if (i === 1) {
        bag.add('concrete', band([
          { paths: [[[a[0] - dx, a[2] - dz], [a[0] + dx, a[2] + dz]]], y: DECK.ground },
          { paths: [[[a[0] - dx, a[2] - dz], [a[0] + dx, a[2] + dz]]], y: a[1] },
        ]))
      }
    } else {
      bag.beam('concrete', [a[0], a[1] - 0.12, a[2]], [b[0], b[1] - 0.12, b[2]], 2 * half, 0.22)
    }
    for (const side of i <= 3 || i >= 5 ? [-1, 1] : []) {
      bag.beam('cage', [a[0] + side * dx, a[1] + 0.95, a[2] + side * dz], [b[0] + side * dx, b[1] + 0.95, b[2] + side * dz], 0.05)
      bag.beam('cage', [a[0] + side * dx, a[1], a[2] + side * dz], [a[0] + side * dx, a[1] + 0.95, a[2] + side * dz], 0.06)
      bag.beam('cage', [b[0] + side * dx, b[1], b[2] + side * dz], [b[0] + side * dx, b[1] + 0.95, b[2] + side * dz], 0.06)
    }
  }
}

export function buildOuter(bag: Bag) {
  banks(bag)
  visitors(bag)
  cabins(bag)
  gatehouse(bag)
}
