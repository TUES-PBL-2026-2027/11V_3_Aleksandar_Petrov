import { RING, STAIRS, TIERS, WALL } from '../demo/pirin'
import { rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import type { Bag, P, V } from './ivayloYardKit'
import { uvOf, type Picture } from './pirinMainTex'

const { main, low, high } = TIERS
/** d metres behind the first row of the straight stand */
export const z = (d: number) => -(RING + d)
export const LEFT = -67.3
export const RIGHT = 61.5
export const FRONT = tierFront(main)
export const YELLOW = 'flat|#e3b51c'
export const PALE = 'flat|#d9c873'
export const GREEN = 'flat|#0f5a3c'
export const WHITE = 'flat|#e9edec'
export const DARK = 'flat|#161a19'
const STONE = 'concrete|#a5a29a'
/** the two stairs that bound the middle block */
const [MID0, MID1] = [STAIRS.x[2], STAIRS.x[3]]
const isMiddle = (i: number) => i === 2
/** the seats of each of the five stands, between its two stairs */
export const SPANS = STAIRS.x.slice(1).map((to, i): [number, number] => [STAIRS.x[i] + (i ? main.aisle! : STAIRS.first), to - (i < 4 ? main.aisle! : STAIRS.last)])
/** the grass edge's wall starts and ends here */
const FENCE = { from: WALL[0][0], to: WALL[WALL.length - 1][0] }
export const FENCE_Z = -38.3
export const NET: [number, number][] = [[FENCE.from, -15], [15, FENCE.to]]

/** a picture facing the pitch, its middle at x and its bottom at y */
export function board(bag: Bag, key: Picture, x: number, y: number, at: number, w: number, h: number) {
  bag.quad('panel', [x - w / 2, y, at], [x + w / 2, y, at], [x + w / 2, y + h, at], [x - w / 2, y + h, at], uvOf(key))
}

/** a row of bent steel hoops from x0 to x1, standing at height y */
export function hoops(bag: Bag, mat: string, x0: number, x1: number, y: number, at: number) {
  const n = Math.floor((x1 - x0 + 0.35) / 1.1)
  const start = x0 + (x1 - x0 - (n * 1.1 - 0.35)) / 2
  for (let i = 0; i < n; i++) {
    const a = start + i * 1.1
    const pts: V[] = [[a, y, at], [a, y + 0.63, at], [a + 0.12, y + 0.75, at], [a + 0.63, y + 0.75, at], [a + 0.75, y + 0.63, at], [a + 0.75, y, at]]
    for (let k = 1; k < pts.length; k++) bag.beam(mat, pts[k - 1], pts[k], 0.05)
  }
}

function apron(bag: Bag) {
  const flat = (mat: string, x0: number, x1: number, z0: number, z1: number, y: number) => bag.flat(mat, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as P[], y)
  flat('track|#1d5a48', -58, 54, -38.2, -34.6, 0.015)
  flat('mark|#8f8d86', LEFT, -58, z(FRONT), -34.6, 0.012)
  flat('mark|#8f8d86', 54, RIGHT, z(FRONT), -34.6, 0.012)
  flat('mark|#8f8d86', -58, 54, z(FRONT), -38.2, 0.012)
  for (const [x0, x1] of NET) {
    const mid = (x0 + x1) / 2
    bag.box(WHITE, [mid, 0.175, FENCE_Z], x1 - x0, 0.35, 0.18)
    for (const y of [0.45, 1.33]) bag.box(DARK, [mid, y, FENCE_Z], x1 - x0, 0.05, 0.05)
    const n = Math.round((x1 - x0) / 0.16)
    for (let i = 0; i <= n; i++) bag.box(DARK, [x0 + (x1 - x0) * i / n, 0.85, FENCE_Z], 0.025, 1, 0.025)
  }
}

/** the white edge of the front wall, its hoops, the light posts with two wires and the signs */
function front(bag: Bag) {
  const edge = (x0: number, x1: number, h: number) => bag.box(WHITE, [(x0 + x1) / 2, h - 0.14, z(FRONT - 0.11)], x1 - x0, 0.3, 0.08)
  edge(LEFT, MID0, main.h0)
  edge(MID0, MID1, low.h0)
  edge(MID1, RIGHT, main.h0)
  SPANS.forEach(([x0, x1], i) => {
    const h = isMiddle(i) ? low.h0 : main.h0
    hoops(bag, PALE, x0, x1, h + 0.01, z(FRONT - 0.08))
    const n = Math.ceil((x1 - x0) / 4)
    for (let k = 0; k <= n; k++) bag.box('flat|#2c6b4c', [x0 + (x1 - x0) * k / n, h + 1.3, z(FRONT + 0.04)], 0.05, 2.6, 0.05)
    for (const y of [1.75, 2.55]) bag.box('flat|#77807c', [(x0 + x1) / 2, h + y, z(FRONT + 0.04)], x1 - x0, 0.012, 0.012)
    board(bag, `b${isMiddle(i) ? 6 : i + 1}` as Picture, x0 + 0.5, h + 0.2, z(FRONT - 0.14), 0.46, 0.46)
  })
}

/** the walk between the two parts of the middle block, its green parapet and closed sides */
function walkway(bag: Bag) {
  const [x0, x1, y] = [MID0, MID1, tierTop(low)]
  bag.quad(STONE, [x0, y + 0.005, z(tierBack(low))], [x1, y + 0.005, z(tierBack(low))], [x1, y + 0.005, z(high.d0)], [x0, y + 0.005, z(high.d0)])
  const face = high.d0 - 0.13
  bag.box(GREEN, [(x0 + x1) / 2, high.h0 - 0.22, z(face)], x1 - x0, 0.55, 0.09)
  const top = high.h0 + 0.055
  hoops(bag, GREEN, x0 + main.aisle!, x1 - main.aisle!, top, z(face))
  // the white patch over the foot of the middle letter
  const white = stadium.blocks.find((b) => b.id === 'A-6')!.seats.filter((s) => (s.color >> 16) > 128).map((s) => s.x)
  bag.box(WHITE, [(Math.min(...white) + Math.max(...white)) / 2, high.h0 - 0.22, z(face - 0.06)], Math.max(...white) - Math.min(...white) + 0.5, 0.5, 0.02)
  board(bag, 'b3', x0 + main.aisle! + 0.5, high.h0 - 0.45, z(face - 0.08), 0.46, 0.46)
  // the sides: under the raised lower rows and the walk, against the neighbours' rows
  for (const x of [x0, x1]) {
    for (let d = FRONT; d < high.d0; d += 0.245) {
      const next = Math.min(high.d0, d + 0.245)
      const m = (d + next) / 2
      const beside = main.h0 + Math.max(0, Math.floor((m - main.d0) / main.rowDepth)) * main.rise
      const own = m > tierBack(low) ? y : rowHeight(low, Math.max(0, Math.floor((m - low.d0) / low.rowDepth)))
      const h = Math.max(beside, own) - 0.006
      bag.box('flat|#9a9c95', [x, (1.9 + h) / 2, z(m)], 0.09, h - 1.9, next - d)
    }
  }
}

/** a yellow railing up the rows at x, `rows` rows high; sheet: a closed fence */
function rail(bag: Bag, x: number, rows: number, height: number, sheet = false) {
  const at = (r: number, up: number): V => [x, rowHeight(main, r) + up, z(r * main.rowDepth)]
  if (sheet) {
    const last = rows - 1
    bag.quad(YELLOW, [x, 0, z(FRONT)], [x, 0, z(last * main.rowDepth)], at(last, height), [x, main.h0 + height, z(FRONT)])
    bag.beam(YELLOW, [x, main.h0 + height, z(FRONT)], at(last, height), 0.09)
    for (let r = 0; r < rows; r += 2) bag.box(YELLOW, [x, (rowHeight(main, r) + height) / 2, z(r * main.rowDepth)], 0.1, rowHeight(main, r) + height, 0.08)
    return
  }
  bag.beam(YELLOW, at(0, height), at(rows - 1, height), 0.06)
  bag.beam(YELLOW, at(0, 0.45), at(rows - 1, 0.45), 0.04)
  for (let r = 0; r < rows; r += 0.5) bag.beam(YELLOW, [x, rowHeight(main, Math.floor(r)), z(r * main.rowDepth)], at(r, height), r % 2 ? 0.03 : 0.06)
}

/** the white steps from the grass up to the walk before the first row, either side of the teams' shelter */
function flights(bag: Bag) {
  for (const [x0, x1] of [[-15, -10.5], [11, 15]]) {
    const mid = (x0 + x1) / 2
    for (let k = 0; k < 8; k++) {
      const h = main.h0 * (k + 1) / 8
      bag.box('flat|#b9bbb4', [mid, h / 2, -38.2 - 0.3 * (k + 0.5)], x1 - x0 - 0.4, h, 0.3)
    }
    for (const x of [x0 + 0.1, x1 - 0.1]) {
      bag.quad(WHITE, [x, 0, -38.2], [x, 0, z(FRONT)], [x, main.h0 + 0.45, z(FRONT)], [x, 0.6, -38.2])
      bag.beam(WHITE, [x, 0.6, -38.2], [x, main.h0 + 0.45, z(FRONT)], 0.2, 0.08)
      bag.box(WHITE, [x, 0.3, -38.25], 0.22, 0.6, 0.1)
    }
    // the yellow gate at the top
    for (let x = x0 + 0.25; x <= x1 - 0.2; x += 0.2) bag.box(YELLOW, [x, main.h0 + 0.55, z(FRONT - 0.18)], 0.03, 1.1, 0.03)
    for (const y of [0.15, 1.1]) bag.box(YELLOW, [mid, main.h0 + y, z(FRONT - 0.18)], x1 - x0 - 0.4, 0.05, 0.05)
  }
}

/** built into the front under the middle block, open to the pitch */
function shelter(bag: Bag) {
  const [x0, x1, back, out] = [-10.5, 11, z(FRONT - 0.16), -38.2]
  const depth = out - back
  for (const x of [x0 + 0.2, x1 - 0.2]) bag.box(WHITE, [x, 1.175, (back + out) / 2], 0.4, 2.35, depth)
  bag.box('flat|#c9e6df', [(x0 + x1) / 2, 2.43, (back + out) / 2], x1 - x0, 0.16, depth)
  bag.wall('flat|#bfe0d0', [[x0, back], [x1, back]], 1.1, 2.35)
  bag.wall('flat|#146344', [[x0, back], [x1, back]], 0, 1.1)
  bag.flat('mark|#a3a19a', [[x0, back], [x1, back], [x1, out], [x0, out]], 0.03)
  for (let x = x0 + 0.9; x < x1 - 0.6; x += 0.6) {
    if (Math.abs(x) < 1.6) continue
    bag.box(GREEN, [x, 0.45, back + 0.4], 0.45, 0.08, 0.42)
    bag.box(GREEN, [x, 0.75, back + 0.19], 0.45, 0.5, 0.08)
    bag.box(DARK, [x, 0.22, back + 0.4], 0.08, 0.4, 0.08)
  }
  // the players' way out: closed and dark
  bag.wall(DARK, [[-1, back + 0.02], [1, back + 0.02]], 0, 1.95)
  for (const x of [-1.06, 1.06]) bag.box(GREEN, [x, 1, back + 0.05], 0.12, 2, 0.08)
  bag.box(GREEN, [0, 2.17, back + 0.04], 2.24, 0.34, 0.08)
  board(bag, 'exit', 0, 2.02, back + 0.09, 2.1, 0.3)
}

export function buildStand(bag: Bag) {
  apron(bag)
  front(bag)
  walkway(bag)
  shelter(bag)
  flights(bag)
  rail(bag, STAIRS.x[0] + 0.05, main.rows - 11, 1.1)
  rail(bag, STAIRS.x[5] + 0.04, main.rows / 2, 1.6, true)
  for (const x of [STAIRS.x[2], STAIRS.x[3]]) rail(bag, x + (x < 0 ? -0.3 : 0.3), 9, 1.05)
}
