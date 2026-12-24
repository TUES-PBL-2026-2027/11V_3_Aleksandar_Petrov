import { CylinderGeometry, Matrix4 } from 'three'
import { MAIN, RING } from '../demo/hebar'
import { rowDepth, rowHeight, tierBack } from '../stadium/geometry'
import type { Bag, P, V } from './ivayloYardKit'
import { BACK, board, DARK, FLOOR, FRONT, GALLERY, main, X1 as END, PASSAGE, rail, screen, STEEL, stepRail, stepSide, STONE, WHITE, z } from './hebarMainKit'

const [[L0, L1], [R0, R1]] = MAIN.wings
const [X0, X1] = MAIN.roofed
const FENCE_Z = -RING - 0.25
const CLOTH = 'flat|#0b5b41'

const strip = (bag: Bag, mat: string, x0: number, x1: number, z0: number, z1: number, y: number) =>
  bag.flat(mat, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as P[], y)

/** the pale walk before the first row and its glass fence */
function front(bag: Bag) {
  for (const [x0, x1] of [[L0 - 0.6, -PASSAGE], [PASSAGE, R1 + 0.6]]) {
    strip(bag, 'mark|#c9c8c1', x0, x1, z(FRONT), -RING, 0.02)
    bag.box(WHITE, [(x0 + x1) / 2, 0.05, -RING], x1 - x0, 0.1, 0.14)
  }
  for (const [x0, x1] of [[-42, -9.6], [9.6, 41.5]]) {
    const n = Math.round((x1 - x0) / 1.45)
    const w = (x1 - x0) / n
    for (let i = 0; i <= n; i++) bag.box(DARK, [x0 + i * w, 0.89, FENCE_Z], 0.05, 1.78, 0.05)
    for (let i = 0; i < n; i++) bag.quad('clear', [x0 + i * w + 0.05, 0.12, FENCE_Z], [x0 + (i + 1) * w - 0.05, 0.12, FENCE_Z], [x0 + (i + 1) * w - 0.05, 1.75, FENCE_Z], [x0 + i * w + 0.05, 1.75, FENCE_Z])
    for (const y of [0.28, 0.36, 0.44, 0.52]) bag.box(WHITE, [(x0 + x1) / 2, y, FENCE_Z + 0.004], x1 - x0, 0.012, 0.004)
  }
}

/** every end of the terraces closed down to the ground, and the backs of them */
function walls(bag: Bag) {
  for (const x of [L0 - 0.03, L1 + 0.02, R0 - 0.02, R1 + 0.03]) stepSide(bag, x, main)
  stepSide(bag, X0 - 0.02, screen)
  stepSide(bag, X1 + 0.02, main)
  for (const x of [-PASSAGE - 0.02, PASSAGE + 0.02]) stepSide(bag, x, main, 'concrete|#a8abaa')
  const back = (x0: number, x1: number, top: number, at: number) => bag.wall('flat|#a6aaa8', [[x0, at], [x1, at]], 0, top)
  for (const [x0, x1] of MAIN.wings) back(x0 - 0.06, x1 + 0.06, rowHeight(main, main.rows - 1), z(BACK) - 0.02)
  // the gallery reaches half a metre past the last seats on the right
  back(X1, END - 0.02, FLOOR - 0.02, z(BACK) + 0.02)
}

/** dark steel rails down the wings' outer sides and along behind their last rows, grey gates in the gaps */
function wingRails(bag: Bag) {
  for (const x of [L0 - 0.1, L1 + 0.1, R0 - 0.1, R1 + 0.1]) stepRail(bag, x, main)
  for (const [x0, x1] of MAIN.wings) rail(bag, x0 - 0.1, x1 + 0.1, rowHeight(main, main.rows - 1), z(BACK) + 0.04)
  for (const [x0, x1] of [[L1 + 0.1, X0 - 0.1], [X1 + 0.1, R0 - 0.1]]) {
    const at = z(FRONT) - 0.05
    for (let x = x0; x <= x1; x += 0.16) bag.box(STEEL, [x, 0.85, at], 0.035, 1.7, 0.035)
    for (const y of [0.15, 1.65]) bag.box(STEEL, [(x0 + x1) / 2, y, at], x1 - x0, 0.07, 0.07)
    strip(bag, 'mark|#a9a8a1', x0 - 0.1, x1 + 0.1, GALLERY, -RING - 0.1, 0.022)
  }
}

/** the cut through the middle: turf, the dark doorway, the rails, the white panel and the tunnel on wheels */
function passage(bag: Bag) {
  strip(bag, 'land|#2f7a3c', -PASSAGE, PASSAGE, -49, -RING, 0.025)
  for (const x of [-PASSAGE - 0.03, PASSAGE + 0.03]) {
    stepRail(bag, x, main, 1)
    bag.wall(STONE, [[x, z(BACK)], [x, -49]], 0, FLOOR - 0.05)
  }
  bag.wall('flat|#141819', [[-PASSAGE, -49], [PASSAGE, -49]], 0, FLOOR - 0.05)
  for (const x of [-0.92, 0, 0.92]) bag.box(STEEL, [x, 1.2, -48.96], 0.08, 2.4, 0.04)
  bag.box(STEEL, [0, 2.42, -48.96], 1.92, 0.08, 0.04)
  // the landing that carries the panel, over the back of the cut
  const d = rowDepth(main, 6)
  const y = rowHeight(main, 6)
  bag.box(STONE, [0, y - 0.18, (z(d) + z(tierBack(main))) / 2], 2 * PASSAGE - 0.04, 0.3, tierBack(main) - d)
  bag.box(WHITE, [0, y + 0.47, z(d) - 0.08], 2.08, 1.04, 0.06)
  board(bag, 'passage', 0, y - 0.03, z(d) - 0.045, 2, 1)
  bag.box(DARK, [0, y + 0.99, z(d) - 0.05], 2.1, 0.04, 0.08)
  tunnel(bag)
}

function tunnel(bag: Bag) {
  const [z0, z1] = [-46, -41]
  // the arch, seen from the pitch: left foot over the top to the right foot
  const arch: [number, number][] = [[-1.25, 0.14], [-1.25, 1.95], [-1.15, 2.2], [-0.95, 2.38], [-0.65, 2.45], [0.65, 2.45], [0.95, 2.38], [1.15, 2.2], [1.25, 1.95], [1.25, 0.14]]
  for (let i = 1; i < arch.length; i++) {
    const [[ax, ay], [bx, by]] = [arch[i - 1], arch[i]]
    bag.quad(CLOTH, [ax, ay, z0], [bx, by, z0], [bx, by, z1], [ax, ay, z1])
    bag.beam(WHITE, [ax, ay, z1], [bx, by, z1], 0.07)
  }
  for (const x of [-1.21, 1.21]) {
    for (let at = z0; at < z1 - 0.1; at += 1.25) {
      const [a, b]: V[] = [[x, 0.2, at], [x, 1.9, at + 1.25]]
      bag.beam(DARK, a, b, 0.04)
      bag.beam(DARK, [x, 1.9, at], [x, 0.2, at + 1.25], 0.04)
    }
    for (const at of [z0 + 0.2, z1 - 0.2]) {
      const g = new CylinderGeometry(0.14, 0.14, 0.09, 12).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2))
      bag.add(DARK, g.translate(x * 1.03, 0.16, at))
    }
  }
}

/** the two teams' shelters, just before the first row */
function shelters(bag: Bag) {
  const [back, out] = [z(FRONT) + 0.04, -41.45]
  for (const [x0, x1, plate] of [[-9.4, -1.7, 'home'], [1.7, 9.4, 'away']] as const) {
    const mid = (x0 + x1) / 2
    const w = x1 - x0
    bag.box('flat|#9aa09f', [mid, 0.17, (back + out) / 2], w, 0.34, out - back)
    for (let i = 0; i < 12; i++) {
      const x = x0 + 0.35 + i * (w - 0.7) / 11
      const mat = i % 2 ? WHITE : 'flat|#0c8a52'
      bag.box(mat, [x, 0.62, back + 0.45], 0.48, 0.07, 0.4)
      bag.box(mat, [x, 0.92, back + 0.22], 0.48, 0.52, 0.07)
      bag.box(DARK, [x, 0.46, back + 0.4], 0.1, 0.25, 0.1)
    }
    const roof: V[] = [[x0 - 0.1, 2.34, back - 0.25], [x1 + 0.1, 2.34, back - 0.25], [x1 + 0.1, 2.24, out + 0.3], [x0 - 0.1, 2.24, out + 0.3]]
    bag.quad(STEEL, roof[0], roof[1], roof[2], roof[3])
    const [a, b, c, e] = roof.map(([x, y, at]): V => [x, y - 0.07, at])
    bag.quad(STEEL, a, b, c, e)
    bag.beam(DARK, roof[3], roof[2], 0.06, 0.1)
    bag.quad('clear', [x0, 0.34, back], [x1, 0.34, back], [x1, 2.25, back], [x0, 2.25, back])
    for (let i = 0; i <= 4; i++) bag.box(STEEL, [x0 + w * i / 4, 1.3, back], 0.06, 1.95, 0.06)
    for (const x of [x0, x1]) {
      bag.quad('clear', [x, 0.34, back], [x, 0.34, out], [x, 2.2, out], [x, 2.25, back])
      bag.box(STEEL, [x, 1.27, out], 0.07, 1.9, 0.07)
    }
    board(bag, plate, plate === 'home' ? x0 + 0.75 : x1 - 0.75, 1.9, out + 0.06, 1.2, 0.3)
  }
}

export function buildStand(bag: Bag) {
  front(bag)
  walls(bag)
  wingRails(bag)
  passage(bag)
  shelters(bag)
}
