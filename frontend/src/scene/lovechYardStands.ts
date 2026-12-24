import { ENDS, LONG_STAIRS } from '../demo/lovech'
import { pathPoint, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import { type Bag, path, type P, type V } from './ivayloYardKit'
import { BLACK, END_X, blockById, blockLine, blocks, CONCRETE, CZ, DARK, GREEN, GREY, ORANGE, PALE, profileOf, railing, shape, sideWall, steps } from './lovechYardKit'
import { BOARD_SIGNS, sign } from './lovechYardTex'

const GLASS = 'glass'
const DOOR = 'flat|#3c4048'
const EARTH = 'land|#5f6a45'
// lit as itself, so the backs never turn black at dusk
const BACK = 'flat|#77767a'
/** clear of the panels the shared bowl lays over every front wall */
const PROUD = 0.15
const [MAIN, , SIDE, GALLERY, LONG, END] = [0, 1, 2, 3, 4, 5].map(profileOf)

/** walls close every end and back that no neighbour covers */
function closing(bag: Bag) {
  const ends = blocks.filter((x) => x.profile !== GALLERY).flatMap((x) => [x.s0, x.s1].map((s) => {
    const [front, back] = [0, tierBack(x.profile)].map((d) => pathPoint(shape, x.slot, s, d))
    return { block: x, s, front, back }
  }))
  for (const e of ends) {
    const shared = ends.some((o) => o.block !== e.block && o.block.profile === e.block.profile
      && Math.hypot(o.front.x - e.front.x, o.front.z - e.front.z) < 0.5 && Math.hypot(o.back.x - e.back.x, o.back.z - e.back.z) < 0.5)
    if (!shared) sideWall(bag, e.block.profile, e.block.slot, e.s, CONCRETE, 0.12)
  }
  for (const x of blocks) {
    if (x.profile === GALLERY || x.standId === 'L') continue
    const t = x.profile
    const back = blockLine(x, tierBack(t) + 0.03)
    bag.wall(BACK, back, -0.05, tierTop(t) + (t === SIDE ? 1 : 0.05))
    if (t === END || t === LONG) {
      // doors in the plain back wall
      const line = path(blockLine(x, tierBack(t) + 0.08))
      for (let s = 3; s < line.length - 2; s += 9) {
        const [a, c] = [line.at(s), line.at(s + 1.3)]
        bag.quad(DOOR, [a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], 2.2, c[1]], [a[0], 2.2, a[1]])
      }
    }
    if (t === END) railing(bag, blockLine(x, tierBack(t) - 0.06), tierTop(t), tierTop(t) + 1.1)
  }
}

/** Сектор В: the low green wall with its railing and gates, and the glazed boxes on the back wall */
function long(bag: Bag) {
  const t = LONG
  const front = CZ + shape.b + shape.r0 + tierFront(t)
  const [from, to] = [LONG_STAIRS[LONG_STAIRS.length - 1], LONG_STAIRS[0]]
  // the gaps beside the corners, which stand higher
  for (const [x0, x1] of [[-shape.a + 5, from], [to, shape.a - 5]]) {
    steps(bag, x0, x1, t, 1)
    bag.wall(CONCRETE, [[x0, front + tierBack(t) + 0.02], [x1, front + tierBack(t) + 0.02]], 0, tierTop(t))
  }
  const [a, c] = [-shape.a + 5, shape.a - 5]
  bag.wall(GREEN, [[a, front - PROUD], [c, front - PROUD]], 0, t.h0)
  railing(bag, [[a, front - PROUD - 0.03], [c, front - PROUD - 0.03]], t.h0, t.h0 + 0.8)
  for (const x of LONG_STAIRS) {
    for (const dx of [-0.55, 0, 0.55]) bag.box('flat|#e9c62e', [x + dx, t.h0 + 0.4, front - PROUD - 0.07], 0.07, 0.85, 0.07)
    bag.box('flat|#e9c62e', [x, t.h0 + 0.82, front - PROUD - 0.07], 1.17, 0.07, 0.07)
    bag.box('flat|#e9c62e', [x, t.h0 + 0.1, front - PROUD - 0.07], 1.17, 0.07, 0.07)
  }

  const [y0, z0, z1] = [tierTop(t), front + tierBack(t) + 0.12, front + tierBack(t) + 1.6]
  for (let i = 0; i < LONG_STAIRS.length - 1; i++) {
    const [x0, x1] = [LONG_STAIRS[i + 1] + 1.5, LONG_STAIRS[i] - 1.5]
    const width = x1 - x0
    bag.box(GREY, [(x0 + x1) / 2, y0 + 1, (z0 + z1) / 2], width, 2, z1 - z0)
    bag.box(PALE, [(x0 + x1) / 2, y0 + 2.06, (z0 + z1) / 2], width + 0.2, 0.14, z1 - z0 + 0.2)
    // the middle one ends in a plain wall on the right, as seen from the pitch
    const glazed = i === 2 ? x0 + width / 3 : x0
    const n = i === 2 ? 8 : 12
    const w = (x1 - glazed) / n
    for (let k = 0; k < n; k++) {
      const x = glazed + w * (k + 0.5)
      bag.box(GLASS, [x, y0 + 1.25, z0 - 0.03], w - 0.22, 1.1, 0.04)
      bag.box(PALE, [x, y0 + 0.66, z0 - 0.05], w - 0.14, 0.07, 0.08)
    }
    for (const x of [x0, x1]) bag.wall(DARK, [[x + Math.sign(x - (x0 + x1) / 2) * 0.02, z0], [x + Math.sign(x - (x0 + x1) / 2) * 0.02, z1]], y0, y0 + 2)
  }
  // a railing over every stair between the boxes
  for (const x of LONG_STAIRS) railing(bag, [[x - 1.5, z0], [x + 1.5, z0]], y0, y0 + 1.1)
}

/** the high front wall of the ends and corners, orange panels in front of the orange seats */
function ends(bag: Bag) {
  const t = END
  const d = tierFront(t)
  const h = t.h0
  const front = (points: P[]) => {
    bag.wall(GREEN, points, 0, h)
    railing(bag, points, h, h + 1, 0.18)
  }
  for (const x of blocks.filter((v) => v.profile === t)) front(blockLine(x, d - PROUD))
  for (const side of [1, -1]) {
    const x = side * (END_X + d - PROUD - 0.05)
    for (const [z0, z1] of [[ENDS.z[0], ENDS.turns[0]], [ENDS.entrance[1], ENDS.turns[1]]]) {
      const n = Math.round((z1 - z0) / 4.3)
      for (let k = 0; k < n; k++) {
        const [a, c] = [z0 + (z1 - z0) * k / n, z0 + (z1 - z0) * (k + 1) / n]
        bag.wall(ORANGE, [[x, a + 0.1], [x, c - 0.1]], 0.45, h - 0.15)
        bag.box(GREY, [x, h / 2, a], 0.12, h, 0.16)
      }
    }
    entrance(bag, side as 1 | -1)
  }
}

/** the way in between the two blocks of an end: a landing, stairs, a dark way out under the sector's name */
function entrance(bag: Bag, side: 1 | -1) {
  const t = END
  const [z0, z1] = ENDS.entrance
  const mid = (z0 + z1) / 2
  const X = (d: number) => side * (END_X + d)
  const solid = (d0: number, d1: number, y: number) => bag.box(CONCRETE, [X((d0 + d1) / 2), y / 2, mid], d1 - d0, y, z1 - z0)
  const front = tierFront(t)
  bag.wall(GREEN, [[X(front - PROUD), z0], [X(front - PROUD), z1]], 0, t.h0)
  railing(bag, [[X(front - PROUD), z0], [X(front - PROUD), z1]], t.h0, t.h0 + 1, 0.18)
  const back = tierBack(t)
  const upper = t.h0 + 1.4
  solid(front, 2.6, t.h0)
  for (let k = 1; k <= 7; k++) solid(2.6 + (k - 1) * 0.3, 2.6 + k * 0.3, t.h0 + k * 0.2)
  solid(4.7, back, upper)
  railing(bag, [[X(2.6), mid], [X(4.7), mid]], upper - 0.4, upper + 0.6, 1)
  bag.wall(BLACK, [[X(back - 0.3), z0], [X(back - 0.3), z1]], upper, upper + 2)
  bag.wall(BACK, [[X(back + 0.03), z0], [X(back + 0.03), z1]], 0, upper + 2)
  bag.box(BLACK, [X(back - 0.45), upper + 2.45, mid], 0.5, 0.95, z1 - z0 + 0.3)
  const x = X(back - 0.72)
  const y = upper + 2.01
  // read from the pitch, so its left is at the smaller z of Б and the larger of Г
  sign(bag, side > 0 ? 'secB' : 'secG', [x, y, mid - side * 2.65], [x, y, mid + side * 2.65])
}

/** club boards on the lawn's edge along В and behind both goals */
function boards(bag: Bag) {
  const run = (from: P, to: P, first: number) => {
    const line = path([from, to])
    const n = Math.floor(line.length / 5.05)
    const spare = (line.length - n * 5.05) / 2
    for (let k = 0; k < n; k++) {
      const [a, c] = [line.at(spare + k * 5.05 + 0.02), line.at(spare + k * 5.05 + 5.02)]
      const A: V = [a[0], 0.06, a[1]]
      const C: V = [c[0], 0.06, c[1]]
      sign(bag, BOARD_SIGNS[(first + k) % BOARD_SIGNS.length], A, C)
      const length = Math.hypot(c[0] - a[0], c[1] - a[1])
      const [nx, nz] = [(c[1] - a[1]) / length * 0.04, -(c[0] - a[0]) / length * 0.04]
      bag.wall(DARK, [[a[0] + nx, a[1] + nz], [c[0] + nx, c[1] + nz]], 0.06, 1.06)
    }
  }
  const z = CZ + shape.b + shape.r0 - 1
  const x = shape.a - 1.2
  run([55, z], [-55, z], 0)
  run([x, -33], [x, 33], 2)
  run([-x, 33], [-x, -33], 4)
}

/** the two little open stands: low wall, railing, back wall, an earth bank behind and a stair beside the main stand */
function little(bag: Bag) {
  for (const id of ['A-3', 'A-4']) {
    const x = blockById(id)
    const t = x.profile
    const front = blockLine(x, tierFront(t) - PROUD)
    bag.wall(GREEN, front, 0, t.h0)
    railing(bag, front, t.h0, t.h0 + 0.8)
    const high = tierTop(t) + 0.9
    const [a, c] = [blockLine(x, tierBack(t) + 0.06), blockLine(x, tierBack(t) + 4.5)]
    for (let i = 1; i < a.length; i++) {
      bag.quad(EARTH, [a[i - 1][0], high, a[i - 1][1]], [a[i][0], high, a[i][1]], [c[i][0], 0, c[i][1]], [c[i - 1][0], 0, c[i - 1][1]])
    }
    for (const i of [0, a.length - 1]) bag.quad(EARTH, [a[i][0], 0, a[i][1]], [c[i][0], 0, c[i][1]], [a[i][0], high, a[i][1]], [a[i][0], high, a[i][1]])
    // the stair lies over the rows, 4 m from the end by the main stand
    const at = id === 'A-3' ? x.s1 - (x.s1 - x.s0) * 0.22 : x.s0 + (x.s1 - x.s0) * 0.22
    for (const off of [-0.012, 0.012]) {
      const point = (row: number): V => {
        const p = pathPoint(shape, x.slot, at + off, t.d0 + row * t.rowDepth)
        return [p.x, rowHeight(t, row) + 0.85, p.z]
      }
      bag.beam('flat|#c9ccd1', point(0), point(t.rows - 1), 0.06)
      for (let r = 0; r < t.rows; r += 2) {
        const [px, py, pz] = point(r)
        bag.box('flat|#c9ccd1', [px, py - 0.42, pz], 0.05, 0.84, 0.05)
      }
    }
  }
  // the main blocks' back railing shows from the street
  for (const id of ['A-1', 'A-2']) railing(bag, blockLine(blockById(id), tierBack(MAIN) - 0.05), tierTop(MAIN), tierTop(MAIN) + 1)
}

export function buildStands(bag: Bag) {
  closing(bag)
  long(bag)
  ends(bag)
  boards(bag)
  little(bag)
}
