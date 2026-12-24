import { MAIN, TIERS } from '../demo/lokomotivGo'
import { tierBack, tierFront } from '../stadium/geometry'
import { uvOf } from './lokomotivGoMainTex'
import { BLACK, block, board, CREAM, GREY, prism, rake, STONE, WHITE, YELLOW, z } from './lokomotivGoMainKit'
import type { Bag } from './ivayloYardKit'

const { roofed, short, t17 } = TIERS
const [[L0, L1], [R0, R1]] = MAIN.roofed
const [OUT0, OUT1] = MAIN.sides
/** the low wall in front of the seated blocks */
const WALL_Z = -57.5
/** the players' stair between the blocks */
const [S0, S1] = [L1 + 0.25, R0 - 0.25]

/** a cream wall from x0 to x1 that climbs 0.9 m over a terrace's slope */
function side(bag: Bag, x0: number, x1: number, t: typeof roofed, front: number) {
  const [d0, d1] = [front, tierBack(t)]
  prism(bag, CREAM, x0, x1, [[z(d0), 0], [z(d0), rake(t, d0) + 0.9], [z(t.d0), t.h0 + 0.9], [z(d1), rake(t, d1) + 0.9], [z(d1), 0]])
  // a thin black handrail along it
  const x = (x0 + x1) / 2
  bag.beam(BLACK, [x, t.h0 + 1.25, z(t.d0)], [x, rake(t, d1) + 1.25, z(d1)], 0.05)
  for (let d = t.d0; d <= d1; d += 1.6) block(bag, BLACK, x - 0.025, x + 0.025, rake(t, d) + 0.88, rake(t, d) + 1.25, z(d) - 0.025, z(d) + 0.025)
}

/** the pale wall with the white mesh fence on it, and the closed front behind it */
function front(bag: Bag) {
  for (const [x0, x1] of [[L0, S0 - 0.25], [S1 + 0.25, R1]]) {
    const n = Math.round((x1 - x0) / 2)
    for (let i = 0; i < n; i++) {
      const [a, b] = [x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n]
      block(bag, STONE, a, b - 0.015, 0, 1.1, WALL_Z - 0.12, WALL_Z + 0.12)
      for (const y of [1.14, 2.1]) block(bag, WHITE, a, b, y - 0.025, y + 0.025, WALL_Z - 0.025, WALL_Z + 0.025)
    }
    for (let i = 0; i <= n; i++) {
      const x = x0 + (x1 - x0) * i / n
      block(bag, WHITE, x - 0.03, x + 0.03, 1.1, 2.12, WALL_Z - 0.03, WALL_Z + 0.03)
    }
    bag.quad('mesh', [x0, 1.1, WALL_Z], [x1, 1.1, WALL_Z], [x1, 2.1, WALL_Z], [x0, 2.1, WALL_Z])
    // the floor between the wall and the first row's face
    block(bag, STONE, x0, x1, 0, 0.3, z(tierFront(roofed)), WALL_Z - 0.12)
  }
}

/** the covered stair: steps up between the blocks under a sloped black cloth */
function stair(bag: Bag) {
  const [from, to] = [tierFront(roofed) - 0.6, tierBack(roofed)]
  const n = 22
  const top = rake(roofed, to)
  for (let i = 0; i < n; i++) {
    const d = from + (to - from) * i / n
    block(bag, i % 2 ? STONE : 'concrete|#aca99f', S0, S1, 0, top * (i + 1) / n, z(d + (to - from) / n), z(d))
  }
  // the cloth keeps 1.6 m over the slope and stops under the balcony
  const [d0, d1] = [from, 9.6]
  const y = (d: number) => 2.5 + (d - d0) / roofed.rowDepth * roofed.rise
  const [a, b] = [S0 - 0.15, S1 + 0.15]
  // the picture's top edge is at +x, so the word climbs the slope
  const [u0, v0, u1, v1] = uvOf('slope')
  bag.quad('panel', [b, y(d0), z(d0)], [b, y(d1), z(d1)], [a, y(d1), z(d1)], [a, y(d0), z(d0)], [u0, v0, u1, v1])
  bag.quad(BLACK, [a, y(d0) - 0.05, z(d0)], [b, y(d0) - 0.05, z(d0)], [b, y(d1) - 0.05, z(d1)], [a, y(d1) - 0.05, z(d1)])
  for (const x of [a, b]) {
    bag.beam(GREY, [x, y(d0) - 0.02, z(d0)], [x, y(d1) - 0.02, z(d1)], 0.08)
    for (const d of [d0 + 0.05, (d0 + d1) / 2, d1]) block(bag, GREY, x - 0.035, x + 0.035, rake(roofed, d), y(d), z(d) - 0.035, z(d) + 0.035)
  }
  block(bag, YELLOW, a, b, y(d0) - 0.4, y(d0), z(d0) - 0.04, z(d0))
  board(bag, 'lip', (a + b) / 2, y(d0) - 0.4, z(d0) + 0.006, 3.6, 0.4)
}

/** worn asphalt with a few white lines and the two team shelters */
function court(bag: Bag) {
  const [back, out] = [WALL_Z + 0.12, -44.5]
  bag.flat('track|#8d8d8b', [[-15, back], [15, back], [15, out], [-15, out]], 0.012)
  for (const [x0, x1, z0, z1] of [[-6, -5.9, -47, out], [5.9, 6, -47, out], [-14, 14, -45.6, -45.5]]) {
    bag.flat('mark|#d9dad5', [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0.014)
  }
}

function shelter(bag: Bag, x0: number, x1: number, chairs: number) {
  const [back, open] = [-49.6, -47.4]
  const roof = (at: number) => 2.28 - (at - back) / (open - back) * 0.14
  const posts = 4
  for (let i = 0; i <= posts; i++) {
    const x = x0 + (x1 - x0) * i / posts
    block(bag, WHITE, x - 0.035, x + 0.035, 0, roof(back), back - 0.035, back + 0.035)
  }
  for (const x of [x0, x1]) {
    block(bag, WHITE, x - 0.035, x + 0.035, 0, roof(open), open - 0.035, open + 0.035)
    bag.quad('clear', [x, 0.15, back], [x, 0.15, open], [x, roof(open), open], [x, roof(back), back])
    bag.beam(WHITE, [x, 1, back], [x, 1, open], 0.05)
  }
  bag.quad('clear', [x0, 0.15, back], [x1, 0.15, back], [x1, roof(back), back], [x0, roof(back), back])
  for (const y of [0.15, 1]) block(bag, WHITE, x0, x1, y - 0.025, y + 0.025, back - 0.025, back + 0.025)
  prism(bag, WHITE, x0 - 0.1, x1 + 0.1, [[back - 0.15, roof(back)], [open + 0.3, roof(open + 0.3)], [open + 0.3, roof(open + 0.3) + 0.09], [back - 0.15, roof(back) + 0.09]])
  board(bag, 'crest', (x0 + x1) / 2, roof(open + 0.3) - 0.2, open + 0.32, 0.45, 0.45)
  for (let i = 0; i < chairs; i++) {
    const x = x0 + 0.35 + i * (x1 - x0 - 0.7) / (chairs - 1)
    block(bag, BLACK, x - 0.21, x + 0.21, 0.45, 0.52, back + 0.25, back + 0.68)
    block(bag, BLACK, x - 0.21, x + 0.21, 0.52, 1, back + 0.2, back + 0.28)
    block(bag, GREY, x - 0.04, x + 0.04, 0, 0.45, back + 0.4, back + 0.48)
  }
}

export function buildStand(bag: Bag) {
  side(bag, OUT0, L0, t17, tierFront(t17))
  side(bag, R1, OUT1, t17, tierFront(t17))
  side(bag, L1, S0, roofed, z(0) - WALL_Z - 0.1)
  side(bag, S1, R0, short, z(0) - WALL_Z - 0.1)
  front(bag)
  stair(bag)
  court(bag)
  shelter(bag, -8.7, -2.5, 10)
  shelter(bag, 2.3, 10, 12)
}
