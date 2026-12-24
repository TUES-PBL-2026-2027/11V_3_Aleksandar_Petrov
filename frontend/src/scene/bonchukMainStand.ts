import { MAIN } from '../demo/bonchuk'
import { rowHeight } from '../stadium/geometry'
import { BACK, BLUE, block, board, CLOTH, DARK, FACE, FLOOR, FRAME, FRONT, main, RED, STEEL, stepRail, stepSide, STONE, WHITE, z } from './bonchukMainKit'
import { uvOf } from './bonchukMainTex'
import type { Bag, V } from './ivayloYardKit'

const [E0, E1] = MAIN.ends
const WALL_Z = -51.2
const slopeUv = uvOf('slope')
/** the opening to the tunnel */
const GAP = [-1.2, 2.5] as const

/** the old wall with its white props and the mesh fence on it */
function fence(bag: Bag) {
  for (const [x0, x1] of [[-44, GAP[0]], [GAP[1], 29]]) {
    block(bag, STONE, x0, x1, 0, 0.9, WALL_Z - 0.09, WALL_Z + 0.09)
    const n = Math.round((x1 - x0) / 2.2)
    for (let i = 0; i <= n; i++) {
      const x = x0 + 0.05 + (x1 - x0 - 0.1) * i / n
      block(bag, STEEL, x - 0.035, x + 0.035, 0.9, 2.12, WALL_Z - 0.035, WALL_Z + 0.035)
      bag.beam(WHITE, [x, 0.05, WALL_Z + 0.5], [x, 0.82, WALL_Z + 0.12], 0.07)
    }
    bag.quad('mesh', [x0, 0.9, WALL_Z], [x1, 0.9, WALL_Z], [x1, 2.08, WALL_Z], [x0, 2.08, WALL_Z])
    block(bag, STEEL, x0, x1, 2.07, 2.11, WALL_Z - 0.025, WALL_Z + 0.025)
  }
}

/** closed ends, the landings at the top of the outer stairs and the stair railings */
function ends(bag: Bag) {
  for (const [x, s] of [[E0, -1], [E1, 1]]) {
    stepSide(bag, x + s * 0.02)
    const out = x + s * 1.4
    const [a, b] = s < 0 ? [out, x] : [x, out]
    block(bag, STONE, a, b, 0, FLOOR, FACE, BACK + 1.3)
    // painted rail up the steps, round the corner onto the landing
    stepRail(bag, x - s * 0.06, BLUE)
    stepRail(bag, x - s * 0.1, RED, 0.8)
    block(bag, BLUE, out - 0.04, out + 0.04, FLOOR + 1, FLOOR + 1.08, FACE, BACK + 1.3)
    block(bag, RED, out - 0.03, out + 0.03, FLOOR + 0.55, FLOOR + 0.61, FACE, BACK + 1.3)
    for (const at of [BACK + 0.05, BACK + 0.65, BACK + 1.26]) block(bag, BLUE, out - 0.04, out + 0.04, FLOOR, FLOOR + 1.05, at - 0.04, at + 0.04)
    for (let k = a; k <= b + 0.01; k += 0.2) block(bag, RED, k - 0.018, k + 0.018, FLOOR, FLOOR + 1, BACK + 1.27, BACK + 1.3)
    block(bag, BLUE, a, b, FLOOR + 1, FLOOR + 1.08, BACK + 1.26, BACK + 1.31)
    // the gate frame and its red leaf
    for (const k of [a + 0.06, b - 0.06]) block(bag, BLUE, k - 0.05, k + 0.05, FLOOR, FLOOR + 2.3, BACK + 0.3, BACK + 0.4)
    block(bag, BLUE, a, b, FLOOR + 2.3, FLOOR + 2.4, BACK + 0.3, BACK + 0.4)
    block(bag, RED, out - s * 0.2 - 0.02, out - s * 0.2 + 0.02, FLOOR + 0.1, FLOOR + 1.9, BACK + 0.4, BACK + 0.95)
  }
  // white-grey rails beside the inner stairs
  for (const x of MAIN.stairs) stepRail(bag, x + Math.sign(x) * 0.4, FRAME)
}

function shelters(bag: Bag) {
  const [back, out] = [-48.4, -45.9]
  for (const [x0, x1, seat, key] of [[-9.8, -1.5, RED, 'backRight'], [2.8, 11, 'flat|#3b63d6', 'backLeft']] as const) {
    const [mid, w] = [(x0 + x1) / 2, x1 - x0]
    block(bag, STONE, x0, x1, 0, 0.3, back + 0.05, out - 0.2)
    block(bag, CLOTH, x0, x1, 0, 2.2, back, back + 0.05)
    // seen from the seats: viewer's right is -x
    board(bag, key, mid, 0.02, back - 0.012, w, 2.16, -1)
    block(bag, CLOTH, x0 - 0.08, x1 + 0.08, 2.14, 2.22, back - 0.06, out + 0.1)
    block(bag, DARK, x0 - 0.08, x1 + 0.08, 2.07, 2.15, out + 0.1, out + 0.16)
    for (let i = 0; i <= 4; i++) {
      const x = x0 + 0.04 + (w - 0.08) * i / 4
      block(bag, DARK, x - 0.035, x + 0.035, 0.3, 2.14, back + 0.05, back + 0.12)
      block(bag, DARK, x - 0.035, x + 0.035, 2.06, 2.14, back + 0.12, out + 0.1)
    }
    for (const x of [x0 + 0.02, x1 - 0.02]) {
      block(bag, DARK, x - 0.035, x + 0.035, 0, 2.14, out, out + 0.07)
      bag.quad('clear', [x, 0.3, back + 0.05], [x, 0.3, out], [x, 2.14, out], [x, 2.14, back + 0.05])
    }
    for (let i = 0; i < 14; i++) {
      const x = x0 + 0.4 + i * (w - 0.8) / 13
      block(bag, seat, x - 0.23, x + 0.23, 0.6, 0.68, back + 0.35, back + 0.8)
      block(bag, seat, x - 0.23, x + 0.23, 0.66, 1.2, back + 0.3, back + 0.38)
      block(bag, DARK, x - 0.05, x + 0.05, 0.3, 0.6, back + 0.45, back + 0.55)
    }
  }
}

function tunnel(bag: Bag) {
  const [x0, x1, z0, z1] = [GAP[0], GAP[1], -52, -45.7]
  const mid = (x0 + x1) / 2
  const [eave, ridge] = [1.95, 2.6]
  for (const x of [x0, x1]) {
    block(bag, CLOTH, x - 0.03, x + 0.03, 0, eave, z0, z1)
    for (const at of [z0, (z0 + z1) / 2, z1]) block(bag, DARK, x - 0.05, x + 0.05, 0, eave, at - 0.05, at + 0.05)
  }
  // the slopes: cloth inside, the stripe and crest outside
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const low: V[] = [[x, eave, z0], [x, eave, z1]]
    const top: V[] = [[mid, ridge, z1], [mid, ridge, z0]]
    bag.quad(CLOTH, low[0], low[1], top[0], top[1])
    const lift = (p: V): V => [p[0] + s * 0.008, p[1] + 0.022, p[2]]
    const [a, b] = s < 0 ? [low[0], low[1]] : [low[1], low[0]]
    const [c, d] = s < 0 ? [top[0], top[1]] : [top[1], top[0]]
    bag.quad('panel', lift(a), lift(b), lift(c), lift(d), slopeUv)
  }
  bag.beam(DARK, [mid, ridge + 0.03, z0], [mid, ridge + 0.03, z1], 0.08)
  // the gable at the steps and the white clear end at the pitch
  bag.quad(CLOTH, [x0, eave, z0], [x1, eave, z0], [mid, ridge, z0], [mid, ridge, z0])
  bag.quad('clear', [x0, 0.1, z1], [x1, 0.1, z1], [x1, eave, z1], [x0, eave, z1])
  bag.quad('clear', [x0, eave, z1], [x1, eave, z1], [mid, ridge, z1], [mid, ridge, z1])
  for (const [a, b] of [[[x0, 0, z1], [x0, eave, z1]], [[x0, eave, z1], [mid, ridge, z1]], [[mid, ridge, z1], [x1, eave, z1]], [[x1, eave, z1], [x1, 0, z1]], [[x0, eave, z1], [x1, eave, z1]]] as [V, V][]) bag.beam(WHITE, a, b, 0.11)
  // the stair down under the seats
  block(bag, 'flat|#14171a', x0 + 0.08, x1 - 0.08, 0, rowHeight(main, 0) - 0.02, FRONT + 0.005, FRONT + 0.04)
  block(bag, STONE, x0 + 0.08, x1 - 0.08, 0, 0.05, FRONT, z(-0.4))
}

export function buildStand(bag: Bag) {
  fence(bag)
  ends(bag)
  shelters(bag)
  tunnel(bag)
}
