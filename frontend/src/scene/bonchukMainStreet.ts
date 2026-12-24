import { CylinderGeometry, Shape, ShapeGeometry } from 'three'
import { bars, block, board, DARK, END, FLOOR, FRAME, RED, STEEL, STREET, WHITE } from './bonchukMainKit'
import type { Bag, V } from './ivayloYardKit'

const LANDING = 1.02
const EDGE = STREET - 3
const BROWN = 'concrete|#8f584a'
const TRIM = 'flat|#f2f4f1'
/** a thing this far out of the street wall */
const out = (d: number) => STREET - d

/** an arched glass door, its frame proud of the wall */
function door(bag: Bag, x: number) {
  const arch = (r: number, y: number, mat: string, at: number) => {
    const shape = new Shape().moveTo(-r, 0).lineTo(r, 0).lineTo(r, y).absarc(0, y, r, 0, Math.PI, false)
    bag.add(mat, new ShapeGeometry(shape, 16).rotateY(Math.PI).translate(x, LANDING, at))
  }
  arch(1.3, 2.35, TRIM, out(0.02))
  arch(1.1, 2.35, FRAME, out(0.035))
  arch(1.0, 2.35, 'glass', out(0.05))
  for (const k of [-0.97, 0, 0.97]) block(bag, FRAME, x + k - 0.04, x + k + 0.04, LANDING, LANDING + 2.35, out(0.09), out(0.05))
  for (const y of [0.1, 0.55, 2.35]) block(bag, FRAME, x - 1, x + 1, LANDING + y - 0.05, LANDING + y + 0.05, out(0.09), out(0.05))
  for (const k of [-0.14, 0.14]) block(bag, DARK, x + k - 0.02, x + k + 0.02, LANDING + 1.05, LANDING + 1.3, out(0.13), out(0.09))
}

function portico(bag: Bag) {
  block(bag, BROWN, -10, 10, 0, LANDING, out(3), STREET)
  for (let i = 1; i < 6; i++) block(bag, BROWN, -10, 10, 0, LANDING - i * 0.17, out(3 + i * 0.36), out(3 + (i - 1) * 0.36))
  // the roof edge rises to the -x side
  const under = (x: number) => 8.45 - x * 0.055
  const face: V[] = [[10, under(10), EDGE - 0.3], [-10, under(-10), EDGE - 0.3], [-10, under(-10) + 0.95, EDGE - 0.3], [10, under(10) + 0.95, EDGE - 0.3]]
  bag.quad(TRIM, face[0], face[1], face[2], face[3])
  for (const lift of [0, 0.95]) bag.quad(TRIM, [10, under(10) + lift, EDGE - 0.3], [-10, under(-10) + lift, EDGE - 0.3], [-10, under(-10) + lift, STREET - 0.4], [10, under(10) + lift, STREET - 0.4])
  for (const x of [-10, 10]) bag.quad(TRIM, [x, under(x), EDGE - 0.3], [x, under(x), STREET - 0.4], [x, under(x) + 0.95, STREET - 0.4], [x, under(x) + 0.95, EDGE - 0.3])
  for (let x = -9.7; x < 9.9; x += 0.55) block(bag, 'flat|#aeb5b5', x - 0.012, x + 0.012, under(x) + 0.04, under(x) + 0.91, EDGE - 0.312, EDGE - 0.3)
  for (let i = 0; i < 6; i++) {
    const x = -8.5 + i * 3.4
    const h = under(x) - LANDING
    bag.add(TRIM, new CylinderGeometry(0.11, 0.11, h, 12).translate(x, LANDING + h / 2, EDGE + 0.4))
  }
  for (const x of [-5, -1, 3]) door(bag, x)
  block(bag, RED, -10, 10, LANDING, LANDING + 0.28, out(0.012), STREET)
  board(bag, 'sign', -1, 5.1, out(0.03), 8, 2.8, -1)
  board(bag, 'crest', 7.4, 2.1, out(0.03), 2.4, 2.81, -1)
}

/** a window on the street wall */
function window(bag: Bag, x: number, y: number, w: number, h: number) {
  block(bag, FRAME, x - w / 2 - 0.08, x + w / 2 + 0.08, y - h / 2 - 0.08, y + h / 2 + 0.08, out(0.05), STREET)
  block(bag, 'glass', x - w / 2, x + w / 2, y - h / 2, y + h / 2, out(0.07), out(0.05))
  block(bag, FRAME, x - 0.025, x + 0.025, y - h / 2, y + h / 2, out(0.09), out(0.07))
}

/** the two floors of the wings and the banner on the one at +x */
function wings(bag: Bag) {
  for (const s of [-1, 1]) {
    for (let x = 11.6; x < 27; x += 2.5) window(bag, s * x, 6.4, 1.9, 1.7)
    for (let x = 12; x < 27; x += 2.2) window(bag, s * x, 2, 0.6, 1.3)
    block(bag, 'flat|#8d8486', s < 0 ? -END : 10, s < 0 ? -10 : END, 0, 0.6, out(0.03), STREET)
  }
  board(bag, 'banner', 19, 3.5, out(0.12), 17, 1.6, -1)
  block(bag, STEEL, 10.5, 27.5, 3.5, 5.1, out(0.11), STREET)
}

/** the white ticket hut in front of the wing at -x */
function hut(bag: Bag) {
  const [x0, x1, z0, z1] = [-27.4, -25.4, out(2), out(0.2)]
  block(bag, TRIM, x0, x1, 0, 1.15, z0, z1)
  block(bag, 'glass', x0 + 0.08, x1 - 0.08, 1.15, 2.6, z0 + 0.05, z1 - 0.05)
  for (const x of [x0 + 0.05, x1 - 0.05]) for (const at of [z0 + 0.04, z1 - 0.04]) block(bag, TRIM, x - 0.05, x + 0.05, 1.15, 2.6, at - 0.04, at + 0.04)
  block(bag, TRIM, x0, x1, 2.6, 2.72, z0, z1)
  block(bag, 'flat|#7d8587', x0 - 0.2, x1 + 0.2, 2.72, 2.82, z0 - 0.4, z1 + 0.1)
  board(bag, 'kasa', (x0 + x1) / 2, 1.85, z0 + 0.02, 1.2, 0.45, -1)
  board(bag, 'crest', (x0 + x1) / 2, 0.2, z0 - 0.012, 0.66, 0.77, -1)
}

/** the outside stair up the building's -x end, to the level of the last row */
function stair(bag: Bag) {
  const [x0, x1, n] = [-30.3, -END, 24]
  const [from, to] = [STREET, -63]
  const step = (to - from) / n
  for (let i = 0; i < n; i++) block(bag, 'concrete|#b4b1a8', x0 + 0.2, x1, 0, (i + 1) * FLOOR / n, from + i * step, from + (i + 1) * step)
  block(bag, 'concrete|#b4b1a8', x0 + 0.2, x1, 0, FLOOR, to, to + 1.6)
  // the solid side wall and its rail
  bag.quad('concrete|#aaa79e', [x0, 0, from], [x0, 0, to + 1.6], [x0, FLOOR + 0.3, to + 1.6], [x0, 0.3, from])
  bag.quad('concrete|#aaa79e', [x0 + 0.2, 0, from], [x0 + 0.2, 0, to + 1.6], [x0 + 0.2, FLOOR + 0.3, to + 1.6], [x0 + 0.2, 0.3, from])
  bag.beam('concrete|#aaa79e', [x0 + 0.1, 0.3, from], [x0 + 0.1, FLOOR + 0.3, to], 0.2, 0.06)
  for (let i = 0; i <= 6; i++) {
    const at = from + (to - from) * i / 6
    const y = 0.3 + FLOOR * i / 6
    block(bag, STEEL, x0 + 0.07, x0 + 0.13, y, y + 0.9, at - 0.03, at + 0.03)
  }
  bag.beam(STEEL, [x0 + 0.1, 1.2, from], [x0 + 0.1, FLOOR + 1.2, to], 0.06)
  bars(bag, STEEL, x0 + 0.2, x1, FLOOR, to + 1.57)
}

export function buildStreet(bag: Bag) {
  block(bag, WHITE, -END, END, 0, 9.3, STREET, STREET + 0.3)
  portico(bag)
  wings(bag)
  hut(bag)
  stair(bag)
}
