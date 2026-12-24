import { CylinderGeometry, Matrix4 } from 'three'
import { rowHeight } from '../stadium/geometry'
import type { Bag, V } from './ivayloYardKit'
import { BACK, board, DARK, FLOOR, GALLERY, main, PANEL, PASSAGE, prism, rail, ROOF, roofY, screen, SILVER, STEEL, STONE, X0, X1, z } from './hebarMainKit'

const BOARD = { x0: -18.9, x1: -13.5, y0: 3.5, y1: 6.6, z: -48.78 }
export const SCREEN = { x: (BOARD.x0 + BOARD.x1) / 2, y: (BOARD.y0 + BOARD.y1) / 2, z: BOARD.z + 0.02, w: BOARD.x1 - BOARD.x0 - 0.2, h: BOARD.y1 - BOARD.y0 - 0.2 }
const PRESS = 13
const POSTS = [-19.4, -13.2, -7.4, -1.5, 1.5, 7.4, 13.2, 19.4]
const POST_Z = z(BACK) - 0.23
const RAIL_Z = z(BACK) - 0.08

function gallery(bag: Bag) {
  const low = rowHeight(main, screen.rows)
  const edge = -13.4
  // the lower ledge the screen stands over, then the floor itself
  bag.box(STONE, [(X0 + 0.3 + edge) / 2, low - 0.15, (z(BACK) - 0.01 - 49) / 2], edge - X0 - 0.3, 0.3, 49 + z(BACK) - 0.01)
  bag.box(STONE, [(edge + X1 - 0.3) / 2, FLOOR - 0.12, (z(BACK) + GALLERY + 0.08) / 2], X1 - 0.3 - edge, 0.24, z(BACK) - GALLERY - 0.08)
  bag.box(STONE, [(X0 + 0.3 + edge) / 2, FLOOR - 0.12, (-49 + GALLERY + 0.08) / 2], edge - X0 - 0.3, 0.24, -49 - GALLERY - 0.08)
  // under the block with one row less, up to the ledge
  bag.wall(STONE, [[X0, -48.99], [edge, -48.99]], 0, low)
  // the closed back and ends, seen from the street
  bag.wall(PANEL, [[X0, GALLERY], [X1, GALLERY]], 0, roofY(GALLERY) - 0.15)
  for (const x of [X0, X1]) {
    bag.wall(STONE, [[x, z(BACK)], [x, GALLERY]], 0, FLOOR)
    bag.quad(PANEL, [x, FLOOR, z(BACK) - 0.5], [x, FLOOR, GALLERY], [x, roofY(GALLERY) - 0.15, GALLERY], [x, roofY(z(BACK) - 0.5) - 0.15, z(BACK) - 0.5])
  }
  // joints in the wall, doors to the street and its windows
  for (let x = X0 + 2.4; x < X1; x += 2.4) bag.box(STEEL, [x, 4.95, GALLERY + 0.02], 0.05, 2.3, 0.02)
  for (let x = X0 + 2; x < X1 - 1; x += 3.6) bag.box('glass', [x, 5.2, GALLERY - 0.03], 1.6, 1.1, 0.04)
  // glass balustrade
  for (let x = -13.3; x < PRESS; x += 1.5) {
    const next = Math.min(PRESS, x + 1.5)
    bag.quad('clear', [x, FLOOR, RAIL_Z], [next, FLOOR, RAIL_Z], [next, FLOOR + 1.05, RAIL_Z], [x, FLOOR + 1.05, RAIL_Z])
    bag.box(DARK, [x, FLOOR + 0.56, RAIL_Z], 0.05, 1.12, 0.05)
  }
  bag.box(DARK, [(-13.3 + PRESS) / 2, FLOOR + 1.11, RAIL_Z], PRESS + 13.3, 0.05, 0.07)
  for (let x = -12.6; x < PRESS - 0.5; x += 0.82) {
    if (Math.abs(x) < 1.6 || Math.abs(Math.abs(x) - 7.4) < 0.5) continue
    bag.box(DARK, [x, FLOOR + 0.46, -49.2], 0.48, 0.06, 0.45)
    bag.box(DARK, [x, FLOOR + 0.78, -49.43], 0.48, 0.44, 0.05)
    for (const s of [-0.2, 0.2]) bag.box(DARK, [x + s, FLOOR + 0.23, -49.2], 0.04, 0.46, 0.4)
  }
  for (const x of [-12, -4.2, 4.2, 12]) {
    bag.add(DARK, new CylinderGeometry(0.38, 0.38, 0.05, 14).translate(x, FLOOR + 1.05, -50.3))
    bag.box(STEEL, [x, FLOOR + 0.52, -50.3], 0.07, 1.04, 0.07)
  }
  for (const x of [-10.3, 10.3]) {
    bag.box(SILVER, [x, FLOOR + 1.35, GALLERY + 0.04], 2, 2.4, 0.04)
    board(bag, 'wreath', x, FLOOR + 0.2, GALLERY + 0.08, 1.9, 2.3)
  }
  // the press room: tall dark glass
  const at = z(BACK) - 0.1
  bag.wall('glass', [[PRESS, GALLERY + 0.1], [PRESS, at], [X1, at]], FLOOR, roofY(at) - 0.2)
  for (let x = PRESS; x <= X1; x += (X1 - PRESS) / 5) bag.box(DARK, [x, (FLOOR + roofY(at) - 0.2) / 2, at + 0.02], 0.08, roofY(at) - 0.2 - FLOOR, 0.08)
  for (const y of [FLOOR + 0.05, FLOOR + 1.1]) bag.box(DARK, [(PRESS + X1) / 2, y, at + 0.02], X1 - PRESS, 0.07, 0.07)
  rail(bag, PRESS, X1, FLOOR - 0.02, z(BACK) - 0.02)
}

function posts(bag: Bag) {
  for (const x of POSTS) {
    const foot = x < -13.4 ? rowHeight(main, screen.rows) : Math.abs(x) <= PASSAGE + 0.5 ? rowHeight(main, 6) - 0.1 : FLOOR - 0.1
    bag.box('flat|#7d8486', [x, (foot + roofY(POST_Z) - 0.2) / 2, POST_Z], 0.42, roofY(POST_Z) - 0.2 - foot, 0.42)
    if (Math.abs(x) > 2) board(bag, x < 0 ? 'plate2' : 'plate1', x, 5.15, POST_Z + 0.22, 0.36, 0.45)
    // the reaching beam, deepest over the post
    const under = (at: number, depth: number): [number, number] => [at, roofY(at) - depth]
    prism(bag, DARK, x - 0.08, 0.16, [under(ROOF.front - 0.15, 0.1), under(ROOF.front - 0.15, 0.34), under(POST_Z, 0.72), under(ROOF.back + 0.1, 0.4), under(ROOF.back + 0.1, 0.1)])
    // the post's head stands out of the roof
    bag.box(STEEL, [x, roofY(POST_Z) + 0.22, POST_Z], 0.3, 0.44, 0.3)
  }
  for (const [a, b] of [[-1.3, 1.3], [1.3, -1.3]]) bag.beam(DARK, [a, 4.7, POST_Z], [b, 6.6, POST_Z], 0.09, 0.05)
}

/** the screen's grey frame, standing on the ledge behind the seventh row */
function frame(bag: Bag) {
  const { x0, x1, y0, y1, z: at } = BOARD
  const foot = rowHeight(main, screen.rows)
  bag.box('flat|#656c6f', [(x0 + x1) / 2, (foot + y1 + 0.15) / 2, at - 0.12], x1 - x0 + 0.3, y1 + 0.15 - foot, 0.2)
  for (const x of [x0 - 0.075, x1 + 0.075]) bag.box(STEEL, [x, (y0 + y1) / 2, at], 0.15, y1 - y0 + 0.3, 0.08)
  for (const y of [y0 - 0.075, y1 + 0.075]) bag.box(STEEL, [(x0 + x1) / 2, y, at], x1 - x0, 0.15, 0.08)
}

/** a level sheet following the roof's slope, `lift` over its line */
function sheet(bag: Bag, mat: string, x0: number, x1: number, z0: number, z1: number, lift: number) {
  const p = (x: number, at: number): V => [x, roofY(at) + lift, at]
  bag.quad(mat, p(x0, z0), p(x1, z0), p(x1, z1), p(x0, z1))
}

function roof(bag: Bag) {
  const { front, back } = ROOF
  sheet(bag, 'flat|#bdb6a6', X0, X1, front, back, 0.04)
  sheet(bag, 'flat|#4c5354', X0, X1, front, back, -0.1)
  for (const x of [-10.3, 10.3]) {
    sheet(bag, 'flat|#eef1ee', x - 1.2, x + 1.2, front - 0.05, back + 0.05, 0.075)
    sheet(bag, 'flat|#a9b4b4', x - 1.2, x + 1.2, front - 0.05, back + 0.05, -0.115)
  }
  for (const x of POSTS) bag.box(DARK, [x + 0.9 * (x < 0 ? 1 : -1), roofY(-49.5) + 0.12, -49.5], 0.35, 0.18, 0.5)
  for (let at = front - 0.4; at > back; at -= 0.45) bag.box('flat|#5d6566', [(X0 + X1) / 2, roofY(at) - 0.12, at], X1 - X0, 0.03, 0.07)
  for (let at = front - 0.9; at > back; at -= 1.7) bag.box(DARK, [(X0 + X1) / 2, roofY(at) - 0.19, at], X1 - X0, 0.16, 0.1)
  // edges closed all round
  for (const x of [X0, X1]) prism(bag, SILVER, x - 0.04, 0.08, [[front, roofY(front) - 0.14], [back, roofY(back) - 0.14], [back, roofY(back) + 0.08], [front, roofY(front) + 0.08]])
  bag.box(SILVER, [(X0 + X1) / 2, roofY(back) - 0.05, back], X1 - X0, 0.28, 0.08)
  // the fascia: three round rails over a dark gap
  const mid = (X0 + X1) / 2
  bag.box('flat|#2e3436', [mid, 7.34, front - 0.02], X1 - X0, 0.98, 0.06)
  for (const y of [7.01, 7.35, 7.69]) {
    bag.add('flat|#cdd2d2', new CylinderGeometry(0.11, 0.11, X1 - X0 + 0.1, 8).applyMatrix4(new Matrix4().makeRotationZ(Math.PI / 2)).translate(mid, y, front + 0.06))
  }
  for (let x = X0; x <= X1; x += (X1 - X0) / 15) bag.box(STEEL, [x, 7.35, front + 0.12], 0.08, 1, 0.08)
}

/** flag poles and the thin mast */
function poles(bag: Bag) {
  const at = -45.2
  for (const [x, key] of [[-14, 'eu'], [-11.5, 'bg'], [-9, 'town']] as const) {
    const foot = roofY(at)
    bag.box(SILVER, [x, foot + 2.25, at], 0.08, 4.5, 0.08)
    board(bag, key, x + 0.69, foot + 3.55, at, 1.29, 0.86)
    board(bag, key, x + 0.69, foot + 3.55, at - 0.01, 1.29, 0.86, -1)
  }
  bag.box(DARK, [1, roofY(at) + 1.8, at], 0.05, 3.6, 0.05)
}

export function buildRoof(bag: Bag) {
  gallery(bag)
  posts(bag)
  frame(bag)
  roof(bag)
  poles(bag)
}
