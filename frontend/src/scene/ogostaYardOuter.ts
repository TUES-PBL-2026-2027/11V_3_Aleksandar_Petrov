import { Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/ogosta'
import { type Bag, type V } from './ivayloYardKit'
import { boxMatrix } from './band'
import { face } from './ogostaYardKit'
import { badge, BLUE, crestBoard, type Draw, RED, type Sheet, WHITE } from './ogostaYardTex'
import { GATE, WALL } from './ogostaYardTrack'

const STEEL = 'flat|#7f8da3'
const LEGS = 'flat|#2d5ea8'

/** four square lattice towers with rectangular heads of lamps */
export function buildMasts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [mx, mz] of MASTS.feet) {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
    const neck = MASTS.lamps - 1.8
    const half = (y: number) => 1.75 - 1.25 * y / neck
    bag.box('concrete|#b5b1a7', [mx, 0.2, mz], 4, 0.45, 4, turn)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let y = 0; y < neck - 0.1;) {
      const next = Math.min(neck, y + half(y) * 1.6)
      corners.forEach(([x, z], k) => {
        const [u, w] = corners[(k + 1) % 4]
        const [a, b] = [half(y), half(next)]
        bag.beam(STEEL, at(x * a, y, z * a), at(x * b, next, z * b), 0.17)
        bag.beam(STEEL, at(x * a, y, z * a), at(u * b, next, w * b), 0.07)
        bag.beam(STEEL, at(x * b, next, z * b), at(u * b, next, w * b), 0.07)
      })
      y = next
    }
    for (const x of [-0.5, 0.5]) bag.beam(STEEL, at(x, neck, 0), at(x, neck + 3.8, 0), 0.14)
    for (let r = 0; r < 4; r++) {
      const y = neck + 0.5 + r
      bag.beam(STEEL, at(-2.3, y - 0.32, 0.3), at(2.3, y - 0.32, 0.3), 0.1)
      for (let c = 0; c < 6; c++) {
        const x = (c - 2.5) * 0.8
        bag.box(STEEL, at(x, y, 0.36), 0.52, 0.52, 0.2, turn)
        const [px, py, pz] = at(x, y, 0.5)
        lamps.push(boxMatrix(px, py, pz, turn, 0.42, 0.42, 0.05))
      }
    }
  }
  return lamps
}

/** a white box on blue lattice legs with a blue stair */
function cabin(bag: Bag, x: number, z: number, side: 1 | -1) {
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.8, 0.8]) bag.box(LEGS, [x + dx, 2.2, z + dz], 0.14, 4.4, 0.14)
  for (const dz of [-0.8, 0.8]) for (const [a, b] of [[0, 2.2], [2.2, 4.4]]) {
    bag.beam(LEGS, [x - 0.8, a, z + dz], [x + 0.8, b, z + dz], 0.07)
    bag.beam(LEGS, [x + 0.8, a, z + dz], [x - 0.8, b, z + dz], 0.07)
  }
  bag.box('flat|#e4e6e8', [x, 5.55, z], 2.3, 2.3, 2.3)
  bag.box(LEGS, [x, 6.75, z], 2.5, 0.12, 2.5)
  bag.box('glass', [x, 5.8, z - Math.sign(z) * 1.17], 1.5, 0.8, 0.03)
  for (const dz of [-0.4, 0.4]) {
    bag.beam(LEGS, [x + side * 1.3, 4.4, z + dz], [x + side * 3.8, 0, z + dz], 0.1, 0.18)
    bag.beam(LEGS, [x + side * 1.3, 5.4, z + dz], [x + side * 3.8, 1, z + dz], 0.05)
  }
  for (let i = 1; i < 16; i++) bag.box(LEGS, [x + side * (1.3 + i * 0.156), 4.4 - i * 0.275, z], 0.24, 0.04, 0.8)
  bag.box(LEGS, [x + side * 1.1, 4.4, z], 0.5, 0.08, 1)
}

/** the tall condensed letters of the gate's beam, traced as strokes in a 6 by 10 box */
const GLYPHS: Record<string, string> = {
  С: '6,2 4.5,0 1.5,0 0,2 0,8 1.5,10 4.5,10 6,8', Т: '0,0 6,0|3,0 3,10', А: '0,10 3,0 6,10|1.2,6.6 4.8,6.6',
  Д: '0,11 0,8.6 6,8.6 6,11|1,8.6 2.2,0 5,0 5,8.6', И: '0,0 0,10 6,0 6,10', О: '1.5,0 4.5,0 6,2 6,8 4.5,10 1.5,10 0,8 0,2 1.5,0 3,0',
  Н: '0,0 0,10|6,0 6,10|0,5 6,5', Г: '0,10 0,0 6,0',
}
function trace(g: CanvasRenderingContext2D, word: string, cx: number, cy: number, cap: number) {
  const [w, gap, k] = [cap * 0.46, cap * 0.16, cap / 10]
  let x = cx - (word.length * (w + gap) - gap) / 2
  g.strokeStyle = WHITE
  g.lineWidth = cap * 0.14
  for (const letter of word) {
    for (const stroke of GLYPHS[letter].split('|')) {
      g.beginPath()
      stroke.split(' ').forEach((p, i) => {
        const [u, v] = p.split(',').map(Number)
        g[i ? 'lineTo' : 'moveTo'](x + u * w / 6, cy - cap / 2 + v * k)
      })
      g.stroke()
    }
    x += w + gap
  }
}
const beamSign: Draw = (g, w, h) => {
  g.fillStyle = '#3f7fc4'
  g.fillRect(0, 0, w, h)
  g.fillStyle = WHITE
  g.fillRect(0, h * 0.17, w, h * 0.68)
  g.fillStyle = '#8e2b34'
  g.fillRect(0, h * 0.21, w, h * 0.6)
  trace(g, 'ОГОСТА', w / 2, h * 0.51, h * 0.52)
  for (const side of [-1, 1]) {
    trace(g, 'СТАДИОН', w / 2 + side * w * 0.355, h * 0.51, h * 0.34)
    g.fillStyle = WHITE
    g.beginPath()
    g.arc(w / 2 + side * w * 0.215, h * 0.51, h * 0.055, 0, Math.PI * 2)
    g.fill()
  }
}

function gate(bag: Bag, boards: Sheet) {
  const [[x0, z0], [x1, z1]] = GATE
  const x = (x0 + x1) / 2
  for (const z of [z0, z1]) {
    bag.box(LEGS, [x, 2.2, z], 0.45, 4.4, 0.45)
    bag.box(LEGS, [x, 4.25, z], 0.7, 0.35, 0.7)
  }
  face(bag, 'flat|#2a5c9e', [x, z0], [x, z1], 0.05, 2.5)
  for (let z = z1; z <= z0; z += 0.55) bag.box(LEGS, [x + 0.06, 1.3, z], 0.05, 2.6, 0.08)
  bag.box('flat|#3f7fc4', [x, 5.05, (z0 + z1) / 2], 0.2, 1.3, z0 - z1 + 1.4)
  // read from outside, and again from inside
  boards.put(bag, 'gate', [x + 0.11, 4.4, z0 + 0.7], [x + 0.11, 4.4, z1 - 0.7], 1.3, beamSign, 110)
  boards.put(bag, 'gate', [x - 0.11, 4.4, z1 - 0.7], [x - 0.11, 4.4, z0 + 0.7], 1.3, beamSign, 110)
  const mid = (z0 + z1) / 2
  bag.box('flat|#3f7fc4', [x, 6.35, mid], 0.1, 1.3, 1.4)
  const top: Draw = (g, w, h, crest, marks) => {
    crestBoard(WHITE)(g, w, h, crest, marks)
    g.fillStyle = RED
    g.fillRect(0, h * 0.94, w, h * 0.06)
    g.fillStyle = BLUE
    g.fillRect(0, 0, w, h * 0.04)
    badge(g, crest, w / 2, h / 2, h * 0.84)
  }
  for (const side of [1, -1]) boards.put(bag, 'top', [x + side * 0.06, 5.75, mid + side * 0.65], [x + side * 0.06, 5.75, mid - side * 0.65], 1.2, top, 110)
}

export function buildOuter(bag: Bag, boards: Sheet) {
  for (let i = 1; i < WALL.length; i++) {
    const [a, b] = [WALL[i - 1], WALL[i]]
    face(bag, 'flat|#dfe1e6', a, b, -0.05, 1.5)
    face(bag, 'flat|#2a5c9e', a, b, 1.5, 2)
    bag.beam('flat|#c9ccd2', [a[0], 2.02, a[1]], [b[0], 2.02, b[1]], 0.28, 0.08)
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4)
    for (let k = 0; k <= n; k++) bag.box('flat|#b9bdc6', [a[0] + (b[0] - a[0]) * k / n, 1, a[1] + (b[1] - a[1]) * k / n], 0.34, 2.1, 0.34)
  }
  gate(bag, boards)

  // the small white-yellow house with a blue sheet roof
  bag.box('flat|#e8ddae', [85, 1.6, 42], 6, 3.2, 5)
  bag.box('flat|#2d5ea8', [85, 3.3, 42], 6.8, 0.2, 5.8)
  for (const z of [40.8, 43.2]) bag.box('glass', [81.97, 1.8, z], 0.04, 1.1, 1.2)
  bag.box('glass', [85, 1.8, 39.48], 1.4, 1.1, 0.04)

  cabin(bag, -35, -59, -1)
  cabin(bag, 36, -59, 1)
  cabin(bag, -71, -8.5, -1)
  cabin(bag, 70, -6.5, 1)
  // the low white container
  bag.box('flat|#e4e6e8', [64, 1.1, -18.5], 3.4, 2.2, 2.2)
  bag.box('flat|#9aa0a8', [64, 2.25, -18.5], 3.6, 0.12, 2.4)
}
