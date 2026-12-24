import { HOUSE, MAIN } from '../demo/lovech'
import { rowDepth, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Bag, V } from './ivayloYardKit'
import { BLACK, blockById, CONCRETE, CZ, DARK, GREY, ORANGE, PALE, profileOf, railing, shape, sideWall, steps } from './lovechYardKit'
import { sign } from './lovechYardTex'

const [SEATS, BOX, GALLERY] = [0, 1, 3].map(profileOf)
const Z = (d: number) => CZ - (shape.b + shape.r0 + d)
const FRONT = Z(tierFront(SEATS))
/** the low window row right behind the boxes' last row */
export const LOW = { z: Z(tierBack(BOX)), h: 4.4 }
const [WING_FRONT, WING_BACK] = HOUSE.wing.z
/** the glass of the first floor, just ahead of the gallery's front */
const PANE = Z(GALLERY.d0) + 0.25
const BACK_WALL = Z(tierBack(GALLERY)) - 0.15
const POST = 'flat|#e8702a'
const ROD = 'flat|#b9bdc4'
const RED = 'flat|#7a3528'

/** the low wall with its club panels and light railing, along the whole stand */
function front(bag: Bag) {
  const [from, to] = [MAIN.south[0], MAIN.north[1]]
  const [t0, t1] = MAIN.tunnel
  for (const [x0, x1] of [[from, t0], [t1, to]]) {
    bag.wall(GREY, [[x0, FRONT + 0.15], [x1, FRONT + 0.15]], 0, SEATS.h0)
    railing(bag, [[x0, FRONT + 0.18], [x1, FRONT + 0.18]], SEATS.h0, SEATS.h0 + 0.85, 1.2)
    const n = Math.floor((x1 - x0) / 3.1)
    const w = (x1 - x0) / n
    for (let k = 0; k < n; k++) {
      const x = x0 + w * (k + 0.5)
      sign(bag, k % 2 ? 'f1' : 'f0', [x - 1.45, 0.14, FRONT + 0.19], [x + 1.45, 0.14, FRONT + 0.19])
    }
  }
}

/** stairs beside the boxes between their slanted walls */
function stairs(bag: Bag) {
  const low = tierFront(SEATS) + FRONT - LOW.z
  const [[b0, b1], [b2, b3]] = MAIN.boxes
  const [t0, t1] = MAIN.tunnel
  const flight = (x0: number, x1: number, full: boolean) => {
    steps(bag, x0, x1, SEATS, -1, full ? undefined : low)
    if (full) bag.wall(CONCRETE, [[x0, Z(tierBack(SEATS)) - 0.03], [x1, Z(tierBack(SEATS)) - 0.03]], 0, tierTop(SEATS))
  }
  flight(MAIN.south[1], HOUSE.x[0], true)
  flight(HOUSE.x[0], b0, false)
  flight(b1, t0 - 0.2, false)
  flight(t1 + 0.2, b2, false)
  flight(b3, HOUSE.x[1], false)
  flight(HOUSE.x[1], MAIN.north[0], true)
  for (const x of [MAIN.south[1] + 0.2, b0 - 0.2, b1 + 0.2, b2 - 0.2, b3 + 0.2, MAIN.north[0] - 0.2]) {
    const [y0, y1] = [SEATS.h0 + 0.75, SEATS.h0 + 5.5 * SEATS.rise + 0.75]
    const a: V = [x, y0, Z(0.1)]
    const b: V = [x, y1, Z(rowDepth(SEATS, 5.5))]
    bag.beam(PALE, a, b, 0.24, 0.4)
    for (const [px, py, pz] of [a, b]) bag.box(PALE, [px, py / 2, pz], 0.2, py, 0.2)
  }
}

/** the players' way out: red-brown sides, steps, a glass door and a green canopy */
function tunnel(bag: Bag) {
  const [x0, x1] = MAIN.tunnel
  const mid = (x0 + x1) / 2
  const end = LOW.z + 0.06
  for (const x of [x0 - 0.1, x1 + 0.1]) bag.box(RED, [x, 1.2, (FRONT + end) / 2 + 0.05], 0.2, 2.4, FRONT - end + 0.1)
  bag.flat('mark|#3a3c40', [[x0, FRONT], [x1, FRONT], [x1, end], [x0, end]], 0.006)
  for (let k = 0; k < 4; k++) bag.box(CONCRETE, [mid, 0.08 * (k + 1), end + 1.2 - k * 0.3], x1 - x0, 0.16 * (k + 1), 0.3)
  bag.wall(BLACK, [[x0, end + 0.01], [x1, end + 0.01]], 0, 2.4)
  bag.box('glass', [mid, 1.65, end + 0.05], 1.6, 1.9, 0.04)
  bag.box(PALE, [mid, 1.65, end + 0.08], 0.07, 1.9, 0.03)
  bag.box('flat|#1f8a5c', [mid, 2.52, (end + FRONT + 0.3) / 2], x1 - x0 + 0.5, 0.18, FRONT + 0.3 - end)
  bag.box('flat|#14503f', [mid, 2.35, FRONT + 0.28], x1 - x0 + 0.5, 0.22, 0.06)
}

/** the team shelters on the walk, yellow-green frames with clear backs */
function shelters(bag: Bag) {
  const FRAME = 'flat|#b9cf3a'
  for (const x of [-21.8, 23.7]) {
    const [a, b, back, lip] = [x - 2.25, x + 2.25, FRONT + 0.3, FRONT + 1.6]
    bag.quad('clear', [a, 0.2, back], [b, 0.2, back], [b, 1.65, back], [a, 1.65, back])
    bag.quad('flat|#e8eaec', [a, 1.85, back], [b, 1.85, back], [b, 1.72, lip], [a, 1.72, lip])
    for (let k = 0; k <= 4; k++) {
      const px = a + (b - a) * k / 4
      bag.beam(FRAME, [px, 0, back], [px, 1.85, back], 0.07)
      bag.beam(FRAME, [px, 1.85, back], [px, 1.72, lip], 0.07)
    }
    for (const px of [a, b]) bag.beam(FRAME, [px, 0, lip], [px, 1.72, lip], 0.07)
    bag.beam(FRAME, [a, 1.72, lip], [b, 1.72, lip], 0.08)
    for (let k = 0; k < 7; k++) {
      const px = a + 0.35 + k * 0.63
      bag.box('flat|#0f8268', [px, 0.45, back + 0.5], 0.5, 0.1, 0.45)
      bag.box('flat|#0f8268', [px, 0.75, back + 0.25], 0.5, 0.5, 0.08)
      bag.box(DARK, [px, 0.22, back + 0.45], 0.08, 0.42, 0.08)
    }
  }
}

/** the two long galleries: a closed room round the ВИП seats with a nearly clear front, a canopy under it and the wing behind */
function wings(bag: Bag) {
  const [floor, lintel, high] = [GALLERY.h0, 8.7, HOUSE.wing.h]
  const under = floor - GALLERY.fascia
  for (const [i, [x0, x1]] of MAIN.gallery.entries()) {
    const mid = (x0 + x1) / 2
    const width = x1 - x0
    const slab = (colour: string, y0: number, y1: number, za: number, zb: number) =>
      bag.box(colour, [mid, (y0 + y1) / 2, (za + zb) / 2], width + 0.4, y1 - y0, Math.abs(za - zb))
    // grey edges below and above, the ceiling and the back wall of the room
    slab(GREY, under - 0.02, floor + 0.1, PANE + 0.1, PANE - 0.1)
    slab(GREY, lintel, high, PANE + 0.2, PANE - 0.15)
    slab(PALE, lintel + 0.1, lintel + 0.25, PANE - 0.15, BACK_WALL)
    slab('flat|#d8d9dc', high - 0.12, high, PANE - 0.15, BACK_WALL)
    bag.wall('flat|#4a4c52', [[x0, BACK_WALL], [x1, BACK_WALL]], under, lintel + 0.1)
    for (let x = x0 + 2.5; x < x1 - 1; x += 3.6) bag.box(BLACK, [x, floor + 1.6, BACK_WALL + 0.04], 1.1, 2.1, 0.05)
    for (const x of [x0 - 0.12, x1 + 0.12]) bag.wall(GREY, [[x, PANE], [x, Z(tierBack(SEATS)) - 0.45]], under, high)

    bag.quad('clear', [x0, floor + 0.1, PANE], [x1, floor + 0.1, PANE], [x1, lintel, PANE], [x0, lintel, PANE])
    const n = Math.round(width / 3.6)
    for (let k = 0; k <= n; k++) {
      const x = x0 + width * k / n
      bag.box(POST, [x, (under + high) / 2, PANE + 0.24], 0.1, high - under, 0.1)
    }

    // the dark ribbed canopy over the side block, hung on slanted rods
    const [lip, root] = [HOUSE.canopy.z[0], PANE + 0.1]
    const [cx0, cx1] = [x0 - 0.1, x1 + 0.1]
    bag.quad('flat|#3a3d44', [cx0, 4.78, root], [cx1, 4.78, root], [cx1, 4.62, lip], [cx0, 4.62, lip])
    for (let x = x0; x <= x1; x += 0.8) bag.beam('flat|#52565e', [x, 4.82, root], [x, 4.66, lip], 0.09, 0.07)
    bag.box('flat|#5c6069', [mid, 4.64, lip], width + 0.2, 0.16, 0.1)
    for (let k = 0; k <= n; k += 2) {
      const x = x0 + width * k / n
      bag.beam(ROD, [x, 4.68, lip + 0.2], [x + (i ? -0.9 : 0.9), lintel + 0.2, PANE + 0.3], 0.09)
    }

    // thin columns behind the last row, the ground floor and the body of the wing
    const rear = Z(tierBack(SEATS)) - 0.45
    for (let x = x0 + 0.5; x <= x1; x += 5) bag.box(PALE, [x, under / 2, rear + 0.2], 0.18, under, 0.18)
    bag.box(GREY, [mid, high / 2, (rear + WING_BACK) / 2], width + 0.3, high, rear - WING_BACK)
    bag.box(PALE, [mid, high + 0.06, (WING_FRONT + WING_BACK) / 2], width + 0.7, 0.12, WING_FRONT - WING_BACK + 0.4)
    for (let x = x0 + 1.2; x < x1 - 1; x += 3.6) {
      bag.box('glass', [x + 0.6, 2, rear + 0.02], 2.6, 1.6, 0.03)
      for (const y of [2.2, 6.9]) bag.box('glass', [x + 0.6, y, WING_BACK - 0.03], 2, 1.5, 0.04)
    }
    bag.box(ORANGE, [mid, 4.7, WING_BACK - 0.04], width + 0.3, 0.5, 0.05)
  }
  // the grey links to the middle building, over the stairs
  for (const [x0, x1] of [[MAIN.gallery[0][1] + 0.2, HOUSE.x[0]], [HOUSE.x[1], MAIN.gallery[1][0] - 0.2]]) {
    const mid = (x0 + x1) / 2
    bag.box(GREY, [mid, (4.9 + HOUSE.wing.h) / 2, (WING_FRONT - 61.5) / 2], x1 - x0, HOUSE.wing.h - 4.9, 61.5 + WING_FRONT)
    bag.box(GREY, [mid, 2.45, (Z(tierBack(SEATS)) - 61.5) / 2 - 0.05], x1 - x0, 4.9, 61.45 + Z(tierBack(SEATS)))
    bag.box(PALE, [mid, HOUSE.wing.h + 0.08, (WING_FRONT - 61.5) / 2], x1 - x0 + 0.2, 0.16, 61.7 + WING_FRONT)
    bag.box('glass', [mid, 7.1, WING_FRONT + 0.03], x1 - x0 - 1.2, 1.7, 0.04)
  }
}

/** the ends of the boxes are closed against the stairs */
function boxes(bag: Bag) {
  for (const id of ['L-1', 'L-2']) {
    const x = blockById(id)
    for (const s of [x.s0, x.s1]) sideWall(bag, x.profile, x.slot, s)
  }
}

export function buildMainStand(bag: Bag) {
  front(bag)
  stairs(bag)
  tunnel(bag)
  shelters(bag)
  wings(bag)
  boxes(bag)
}
