import { BOARD, TIERS } from '../demo/hristoBotevVratsa'
import { tierBack, tierTop } from '../stadium/geometry'
import { A, BANK, type Bag, polar, R0, type V, WALK, WHITE } from './hristoBotevVratsaYardKit'
import { signUv } from './hristoBotevVratsaYardTex'

const Z = R0 + tierBack(TIERS.east)
const Y = tierTop(TIERS.east)
/** the stair between the red blocks */
const X = -0.2

function walk(bag: Bag) {
  bag.quad('concrete|#bcb4a2', [-A, Y, Z], [A, Y, Z], [A, Y, Z + WALK], [-A, Y, Z + WALK])
  const rail = `flat|${WHITE}`
  for (const [x0, x1] of [[-A, X - 1.7], [X + 1.7, A]]) {
    for (const h of [0.55, 1.05]) bag.beam(rail, [x0, Y + h, Z + WALK - 0.1], [x1, Y + h, Z + WALK - 0.1], 0.07)
    for (let x = x0; x <= x1; x += 1.6) bag.box(rail, [x, Y + 0.53, Z + WALK - 0.1], 0.06, 1.05, 0.06)
  }
  for (const x of [-30, -22, -16, 16, 22, 30]) {
    bag.beam('flat|#d4d6d8', [x, Y, Z + 2.6], [x, Y + 6, Z + 2.6], 0.09)
    bag.quad(`flat|${x % 4 ? '#1f7a48' : '#e8e6de'}`, [x, Y + 5, Z + 2.6], [x + 1.1, Y + 4.85, Z + 2.6], [x + 1.1, Y + 5.6, Z + 2.6], [x, Y + 5.9, Z + 2.6])
  }
  // the yellow stair from the walk down to the ground
  const [from, to] = [Z + WALK, 85]
  const n = 30
  for (let k = 0; k < n; k++) {
    const [z0, z1] = [from + (to - from) * k / n, from + (to - from) * (k + 1) / n]
    const y = Y * (1 - (k + 0.5) / n) + 0.25
    bag.box('flat|#d9b52c', [X, y / 2, (z0 + z1) / 2], 3, y, z1 - z0)
  }
  for (const x of [X - 1.55, X + 1.55]) bag.beam(rail, [x, Y + 1.1, from], [x, 1.1, to], 0.07)
}

/** a board on two posts at the back of the walk, read from the pitch */
function board(bag: Bag, x: number, y: number, w: number, h: number, key: 'portrait' | 'spirit' | 'will') {
  const z = Z + 2.3
  // the viewer faces +z, so +x is on the left
  bag.quad('sign', [x + w / 2, y, z], [x - w / 2, y, z], [x - w / 2, y + h, z], [x + w / 2, y + h, z], signUv(key))
  bag.box('flat|#c8cbc8', [x, y + h / 2, z + 0.1], w + 0.1, h + 0.1, 0.12)
  for (const u of [-w * 0.35, w * 0.35]) bag.beam('flat|#b8bcbc', [x + u, Y, z + 0.2], [x + u, y + h * 0.6, z + 0.2], 0.14)
}

/** the posts of the video board, and the way out below it at the back of the wide stair */
function screen(bag: Bag) {
  const d = BOARD.radius - R0
  const [x, z] = polar(BOARD.deg, d)
  const low = BOARD.y - BOARD.height / 2
  bag.box('flat|#15161a', [x - 0.25, BOARD.y, z], 0.4, BOARD.height + 0.3, BOARD.width + 0.3)
  for (const s of [-1, 1]) {
    bag.beam('flat|#2b2d33', [x - 0.3, 0, z + s * 2.2], [x - 0.3, low, z + s * 2.2], 0.32)
    bag.beam(`flat|${WHITE}`, [x - 0.35, low - 3, z + s * 2.2], [x - 0.35, low, z - s * 0.2], 0.12)
  }
  const back = tierBack(TIERS.bend)
  const y = tierTop(TIERS.bend)
  const [edge] = polar(BOARD.deg, back)
  const depth = Math.min(d - back - 0.8, BANK)
  bag.box('concrete|#b4ab98', [edge - depth / 2, y / 2, z], depth, y, 5)
  const door: V = [edge - depth + 0.3, y + 1.2, z]
  bag.box('concrete|#c4bba8', door, 0.5, 2.5, 3.2)
  bag.box('flat|#121419', [door[0] + 0.28, y + 1.05, z], 0.08, 2.1, 2.2)
}

export function buildSouth(bag: Bag) {
  walk(bag)
  board(bag, X, Y + 1.3, 3.4, 4, 'portrait')
  board(bag, X + 9.5, Y + 1.5, 10, 1, 'spirit')
  board(bag, X - 9.5, Y + 1.5, 10, 1, 'will')
  screen(bag)
}
