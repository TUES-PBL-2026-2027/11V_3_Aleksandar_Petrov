import { LONG_ENTRANCES, MAIN_CENTRE, stand, TUNNEL_ROWS } from '../demo/lauta'
import { FIRST, type MainBag, rowY } from './lautaMainKit'
import { GROUND, rise, rowDepth } from './lautaParts'
import type { Kit } from './standKit'

const { half: SLOT, stair: STAIR } = stand.portal!
/** the parapet reaches just past the seats and their end walls */
const HALF = 58.1
const TOP = 1.9
const THICK = 0.25
const WALK = 1.1
const STEPS = { from: -0.6, count: 9 }
const TUNNEL_BACK = FIRST + TUNNEL_ROWS * rowDepth

// the stairs that reach the ground: under every side entrance, and both sides of the tunnel
const STAIRS = [...LONG_ENTRANCES.filter((m) => m).map((m) => ({ at: m, width: STAIR })), ...[-1, 1].map((side) => ({ at: side * (SLOT + STAIR / 2), width: STAIR }))]
const OPENINGS = [
  ...LONG_ENTRANCES.filter((m) => m).map((m) => [m - STAIR / 2, m + STAIR / 2]),
  [-SLOT - STAIR, SLOT + STAIR],
].sort((a, b) => a[0] - b[0])
const RUNS = [-HALF, ...OPENINGS.flat(), HALF].reduce<[number, number][]>((runs, x, i, all) => (i % 2 ? runs : [...runs, [x, all[i + 1]]]), [])

/** parapet, walkway with its railing and the steps through it */
function walkway({ box, shared }: MainBag) {
  for (const [from, to] of RUNS) {
    const [mid, length] = [(from + to) / 2, to - from]
    box('concrete', mid, (TOP + GROUND) / 2, THICK / 2, length, TOP - GROUND, THICK)
    const [a, b] = [Math.max(from, -HALF + 0.2), Math.min(to, HALF - 0.2)]
    box('step', (a + b) / 2, WALK - 0.05, (THICK + FIRST) / 2, b - a, 0.1, FIRST - THICK - 0.01)
    // the walkway's open sides beside the steps
    for (const x of [from, to]) if (Math.abs(x) < HALF) box('concrete', x + (x === from ? 0.06 : -0.06), WALK / 2, (THICK + FIRST) / 2, 0.12, WALK - 0.1, FIRST - THICK - 0.02)
    // steel panels on the parapet
    const panels = Math.round(length / 2.2)
    const step = length / panels
    for (let p = 0; p < panels; p++) {
      const [x0, x1] = [from + p * step + 0.06, from + (p + 1) * step - 0.06]
      for (const y of [TOP + 0.1, TOP + 0.45]) shared('steel', (x0 + x1) / 2, y, THICK / 2, x1 - x0, 0.04, 0.04)
      for (let k = 0, n = Math.round((x1 - x0) / 0.2); k <= n; k++) {
        shared('steel', x0 + ((x1 - x0) * k) / n, TOP + 0.23, THICK / 2, k % n ? 0.018 : 0.05, 0.46, 0.03)
      }
    }
  }
  for (const side of [-1, 1]) box('concrete', side * (HALF - 0.1), (TOP + GROUND) / 2, (THICK + FIRST) / 2, 0.2, TOP - GROUND, FIRST - THICK - 0.01)
  const d = (FIRST - STEPS.from) / STEPS.count
  for (const { at, width } of STAIRS) {
    for (let i = 0; i < STEPS.count; i++) {
      const y = (rowY(2) * (i + 1)) / STEPS.count
      box('step', at, y / 2, STEPS.from + (i + 0.5) * d, width - 0.02, y, d)
      box('concrete', at, y - 0.02, STEPS.from + i * d + 0.02, width - 0.02, 0.05, 0.05)
    }
  }
}

/** the players' way out: a light frame in the parapet and a dark lit corridor to a door */
function tunnel({ box, shared, parts }: MainBag, k: Kit) {
  const inner = SLOT - 0.2
  for (const side of [-1, 1]) {
    box('dark', side * (SLOT - 0.1), 1.48, (THICK + 4.9) / 2, 0.18, 2.96, 4.9 - THICK)
    box('concrete', side * (SLOT - 0.11), 1.45, 0.12, 0.26, 2.9, 0.34)
  }
  box('concrete', 0, 3.17, 0.12, 2 * SLOT + 0.06, 0.55, 0.36)
  box('sign', 0, 3.17, -0.07, 3.3, 0.42, 0.02)
  box('concrete', 0, 3.06, (0.3 + TUNNEL_BACK) / 2, 2 * SLOT - 0.02, 0.2, TUNNEL_BACK - 0.3)
  box('dark', 0, 2.98, (TUNNEL_BACK + 4.9) / 2, 2 * inner, 0.04, 4.9 - TUNNEL_BACK)
  box('step', 0, 0.015, 2.5, 2 * inner, 0.03, 5)
  box('dark', 0, 1.48, 4.96, 2 * SLOT - 0.02, 2.96, 0.1)
  box('concrete', 0, 1.2, 4.89, 1.9, 2.4, 0.04)
  box('door', 0, 1.14, 4.86, 1.7, 2.28, 0.03)
  box('dark', 0, 1.14, 4.84, 0.03, 2.28, 0.02)
  for (const side of [-1, 1]) shared('steel', side * 0.14, 1.1, 4.82, 0.04, 0.3, 0.04)
  for (const back of [1.1, 2.6, 4.3]) parts.mesh.lit.push(k.quad([[-0.6, 2.94, back - 0.07], [0.6, 2.94, back - 0.07], [0.6, 2.94, back + 0.07], [-0.6, 2.94, back + 0.07]]))
}

/** the presidential rows carry no seats, only a low wall in front and one near the back */
function presidential({ box }: MainBag) {
  const first = MAIN_CENTRE.vipFrom + 2
  for (const [row, height] of [[first, 0.85], [first + 3, 0.65]]) {
    box('step', 0, rowY(row) + height / 2, row * rowDepth + 0.1, 2 * MAIN_CENTRE.vip, height, 0.18)
    box('concrete', 0, rowY(row) + height + 0.03, row * rowDepth + 0.1, 2 * MAIN_CENTRE.vip, 0.06, 0.24)
  }
}

/** the upper terraces' second stair beside the outer entrance, which the base leaves out */
function joint({ box }: MainBag) {
  const width = LONG_ENTRANCES[4] - SLOT - MAIN_CENTRE.half
  for (const side of [-1, 1]) {
    for (let row = 20; row < stand.rows; row++) {
      for (const half of [0, 1]) {
        const top = rowY(row) + (half * rise) / 2
        box('step', side * (MAIN_CENTRE.half + width / 2), top - 0.3, (row + 0.25 + half / 2) * rowDepth, width - 0.01, 0.6, rowDepth / 2)
      }
    }
  }
}

export function buildFront(k: Kit, bag: MainBag) {
  walkway(bag)
  tunnel(bag, k)
  presidential(bag)
  joint(bag)
}
