import { BENDS, FAR_STAIRS, MAIN } from '../demo/spartakVarna'
import { slotAt } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { BOARD_CREST, BOARD_PANEL } from './spartakFarArt'
import { type Cut, type Seg, along, carve, whole } from './band'
import { type Bag, PAINTED, RUN, arc, deg, length, paths, shape, southS, spot, sweep } from './spartakFarKit'

const WALL = { thick: 0.3, height: 1 }
const BOARD = { d: -0.155, y0: 0.1, y1: 0.95 }
const FENCE = { d: 0.08, height: 1.1, lean: 0.15, post: 2.5, bar: 0.13 }
const GATE = { width: 2, height: 2.1, split: 1.05, d: -0.19 }

const GATES: [SlotId, number][] = [
  ['NW', deg('NW', BENDS.wingStair)], ['NE', 0],
  // both mast bays and the three stairs of „Соколъ“
  ['NE', deg('NE', (BENDS.wingRight + BENDS.falconFrom) / 2)], ['SE', deg('SE', (BENDS.falconTo + BENDS.familyFrom) / 2)],
  ['NE', deg('NE', BENDS.falconStair)], ['SE', 0], ['SE', deg('SE', BENDS.falconStair2)],
  ['SE', deg('SE', BENDS.familyFrom) + 0.02], ...FAR_STAIRS.map((x): [SlotId, number] => ['S', southS(x)]),
  ['SW', deg('SW', 112.6)], ['SW', deg('SW', RUN.guestFrom) + 0.018], ['NW', deg('NW', RUN.guestTo) - 0.022],
]
const gateCuts: Cut[] = GATES.map(([slot, s]) => ({ slot, s, width: GATE.width }))
const between = (slot: 'N', x0: number, x1: number): Cut => ({ slot, s: slotAt(shape, slot, (x0 + x1) / 2), width: x1 - x0 })
// left open: the officials' platform with the way beside it, and the mouth of the old tunnel
const openings: Cut[] = [between('N', MAIN.wingLeft, MAIN.wingRight), { slot: 'SW', s: deg('SW', RUN.tunnel), width: 6.9 }]
const cutOf = ({ slot, s0, s1 }: Seg): Cut => ({ slot, s: (s0 + s1) / 2, width: (s1 - s0) * length(slot) })

const ring = whole(['N', 'NE', 'E', 'SE', 'S', 'SW', 'NW'])
const cut = (segs: Seg[], cuts: Cut[]) => carve(segs, cuts, length).filter((g) => (g.s1 - g.s0) * length(g.slot) > 0.15)
const WINGS: Seg[] = [{ slot: 'N', s0: 0, s1: 1 }, arc('NE', -90, BENDS.wingRight), arc('NW', BENDS.wingLeft, 270)]

/** the missing front wall, the boards along all of it, the white fence on top and the yellow gates */
export function buildFront(bag: Bag) {
  const terraces: Seg[] = [
    ...stadium.blocks, ...PAINTED, arc('SW', RUN.closedFrom, RUN.guestFrom), arc('NW', RUN.guestTo, RUN.bayFrom), arc('NW', RUN.bayTo, BENDS.wingLeft),
  ]
  const bare = cut(ring, [...terraces.map(cutOf), ...openings])
  bag.add('concrete', sweep(bare, [[0, 0], [0, WALL.height], [WALL.thick, WALL.height], [WALL.thick, 0]]))

  const walled = cut(ring, [...openings, ...gateCuts])
  bag.add('concrete', sweep(walled, [[-0.28, 0], [-0.28, BOARD.y0 - 0.02], [-0.01, BOARD.y0 - 0.02]]))
  let panel = 0
  for (const seg of walled) {
    const face = sweep([seg], [[BOARD.d, BOARD.y0], [BOARD.d, BOARD.y1]])
    const uv = face.getAttribute('uv')
    const metres = uv.getX(uv.count - 2)
    const count = Math.round(metres / BOARD_PANEL)
    const stretch = metres / count / BOARD_PANEL
    // a stretch too short for whole panels shows the crest alone, at its real size
    const whole = metres > BOARD_PANEL * 1.4 || (stretch > 0.87 && stretch < 1.15)
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i)
      uv.setX(i, whole ? (panel + count * x / metres) * BOARD_PANEL : BOARD_CREST * BOARD_PANEL + x - metres / 2)
    }
    if (whole) panel += count
    bag.add('boards', face)
  }
  bag.add('boardBack', sweep(walled, [[BOARD.d + 0.01, BOARD.y1], [-0.012, BOARD.y1]]))

  for (const segs of [cut(walled, WINGS.map(cutOf)), cut(walled, cut(ring, WINGS.map(cutOf)).map(cutOf))]) {
    const rail = segs.some((g) => g.slot === 'N') ? 'blue' : 'white'
    const top = WALL.height + FENCE.height
    bag.rail(rail, segs, FENCE.d, WALL.height + 0.12, 0.05)
    bag.rail(rail, segs, FENCE.d, top - 0.18, 0.05)
    bag.rail(rail, segs, FENCE.d - FENCE.lean, top, 0.065)
  }
  const bent = WALL.height + FENCE.height - 0.18
  for (const p of along(paths(walled, FENCE.d), FENCE.bar)) bag.beam('white', [p.x, WALL.height, p.z], [p.x, bent, p.z], 0.02)
  const [inner, outer] = [along(paths(walled, FENCE.d), FENCE.post), paths(walled, FENCE.d - FENCE.lean)]
  const lean = along(outer, FENCE.post)
  for (const [i, p] of inner.entries()) {
    bag.beam('white', [p.x, WALL.height - 0.02, p.z], [p.x, bent, p.z], 0.06)
    // the nearest point of the outer rail takes the bent head of the post
    const q = lean.reduce((m, c) => (Math.hypot(c.x - p.x, c.z - p.z) < Math.hypot(m.x - p.x, m.z - p.z) ? c : m), lean[i % lean.length])
    bag.beam('white', [p.x, bent, p.z], [q.x, WALL.height + FENCE.height, q.z], 0.05)
  }

  for (const [slot, s] of GATES) buildGate(bag, slot, s)
}

/** two leaves, sheet steel below and mesh above, between their posts */
function buildGate(bag: Bag, slot: SlotId, s: number) {
  const at = spot(slot, s, GATE.d)
  const half = GATE.width / 2
  for (const side of [-1, 1]) {
    bag.box('yellow', at.box(side * half, (GATE.height + 0.1) / 2, 0, 0.1, GATE.height + 0.1, 0.1))
    const middle = (side * half) / 2
    bag.box('yellow', at.box(middle, GATE.split / 2 + 0.04, 0, half - 0.09, GATE.split - 0.08, 0.04))
    for (const y of [GATE.split + 0.04, GATE.height - 0.04]) bag.box('yellow', at.box(middle, y, 0, half - 0.06, 0.07, 0.06))
    for (const x of [0.04, half - 0.08]) bag.box('yellow', at.box(side * x, GATE.height / 2, 0, 0.06, GATE.height - 0.04, 0.06))
    for (let x = 0.16; x < half - 0.1; x += 0.11) bag.box('yellow', at.box(side * x, (GATE.split + GATE.height) / 2, 0, 0.022, GATE.height - GATE.split, 0.022))
  }
}
