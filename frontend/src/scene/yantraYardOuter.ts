import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/yantra'
import { boxMatrix } from './band'
import type { Bag, P, V } from './ivayloYardKit'
import { range, up } from './yantraMainKit'

const STEEL = 'flat|#8b9096'
const BLACK = 'flat|#222428'
const COLS = 6
const ROWS = 5

/** round grey poles with a caged ladder, a barred platform and five rows of six lamp boxes */
function masts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [mx, mz] of MASTS.feet) {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => {
      const v = new Vector3(x, y, z).applyMatrix4(base)
      return [v.x, v.y, v.z]
    }
    // the hill ones stand on their tall bases
    const foot = mz < 0 ? 12 : 1
    const head = MASTS.lamps
    if (mz > 0) bag.box('concrete|#d2d0c8', [mx, 0.5, mz], 4, 1, 4)
    bag.add(STEEL, new CylinderGeometry(0.22, 0.45, head + 2 - foot, 12).translate(mx, (head + 2 + foot) / 2, mz))
    // ladder and its round cage at the back
    for (const x of [-0.22, 0.22]) bag.beam(STEEL, at(x, foot, -0.6), at(x, head - 3, -0.6), 0.05)
    for (let y = foot + 0.4; y < head - 3; y += 0.45) bag.beam(STEEL, at(-0.22, y, -0.6), at(0.22, y, -0.6), 0.03)
    const hoop = [[-0.3, -0.55], [-0.4, -0.95], [0, -1.2], [0.4, -0.95], [0.3, -0.55]]
    for (let y = foot + 2.5; y < head - 3; y += 1.3) for (let i = 1; i < hoop.length; i++) bag.beam(STEEL, at(hoop[i - 1][0], y, hoop[i - 1][1]), at(hoop[i][0], y, hoop[i][1]), 0.04)
    for (const x of [-0.4, 0, 0.4]) bag.beam(STEEL, at(x, foot + 2.5, x ? -0.95 : -1.2), at(x, head - 3, x ? -0.95 : -1.2), 0.03)

    const deck = head - 3.4
    bag.box(BLACK, at(0, deck, -0.1), 5, 0.12, 1.4, turn)
    for (const z of [-0.75, 0.55]) {
      for (const y of [deck + 0.55, deck + 1.1]) bag.beam(BLACK, at(-2.5, y, z), at(2.5, y, z), 0.06)
      for (const x of range(-2.5, 2.5, 1.25)) bag.beam(BLACK, at(x, deck, z), at(x, deck + 1.1, z), 0.06)
    }
    bag.beam(BLACK, at(0, deck, 0), at(0, head + 2.2, 0), 0.3)
    for (let r = 0; r < ROWS; r++) {
      const y = head + (r - (ROWS - 1) / 2) * 0.95
      bag.beam(BLACK, at(-2.9, y - 0.4, 0.1), at(2.9, y - 0.4, 0.1), 0.1)
      for (let c = 0; c < COLS; c++) {
        const x = (c - (COLS - 1) / 2) * 1.0
        bag.box(BLACK, at(x, y, 0.3), 0.74, 0.6, 0.3, turn)
        const [lx, ly, lz] = at(x, y, 0.47)
        lamps.push(boxMatrix(lx, ly, lz, turn, 0.6, 0.46, 0.05))
      }
    }
    for (const x of [-2, -1, 1, 2]) bag.beam(BLACK, at(x, deck + 1.1, 0.05), at(x, head + 2.2, 0.05), 0.06)
  }
  return lamps
}

/** car park without cars, paving by the house, the bank up to the long white hall, grass and fence */
function yard(bag: Bag) {
  const rect = (key: string, x0: number, z0: number, x1: number, z1: number, y: number) => bag.flat(key, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y)
  rect('land|#62646a', -77, 46.1, -21, 64, -0.02)
  for (let x = -73; x <= -25; x += 3) rect('mark|#d8d8d2', x, 47.5, x + 0.12, 52.5, -0.008)
  rect('land|#77746d', -21, 46.1, 27, 64, -0.015)
  rect('land|#4a4b30', 27, 46.5, 66, 64, -0.02)

  // the bank, its ends closed, and the level ground on top
  const [x0, x1] = [-58, 63]
  bag.quad('land|#414a2b', [x0, -0.03, 66], [x1, -0.03, 66], [x1, 3, 75], [x0, 3, 75])
  bag.quad('land|#3a4028', [x0, 3, 75], [x1, 3, 75], [x1, 3, 106], [x0, 3, 106])
  bag.quad('land|#3a4028', [x0, -0.03, 109], [x1, -0.03, 109], [x1, 3, 106], [x0, 3, 106])
  for (const [x, out] of [[x0, -1], [x1, 1]]) {
    const foot: V[] = [[x + out * 4, -0.03, 66], [x + out * 4, -0.03, 109]]
    bag.quad('land|#3f462a', foot[0], foot[1], [x, 3, 106], [x, 3, 75])
    bag.quad('land|#3f462a', foot[0], foot[0], [x, 3, 75], [x, -0.03, 66])
    bag.quad('land|#3f462a', foot[1], foot[1], [x, 3, 106], [x, -0.03, 109])
  }

  const block = (key: string, a: number, b: number, z0: number, z1: number, y0: number, y1: number) =>
    bag.box(key, [(a + b) / 2, (y0 + y1) / 2, (z0 + z1) / 2], b - a, y1 - y0, z1 - z0)
  block('flat|#8a4a3c', -45, 50, 77, 100, 3, 7)
  block('flat|#d8d6ce', -44.95, 49.95, 77.05, 99.95, 7, 11.6)
  block('flat|#ecebe6', -45.4, 50.4, 76.6, 100.4, 11.6, 12)
  for (let x = -42; x < 49; x += 4.2) {
    for (const z of [77, 100]) {
      block('glass', x, x + 2.4, z - 0.02, z + 0.02, 9.2, 10.8)
      block('glass', x + 0.4, x + 2, z - 0.06, z + 0.06, 4, 5.8)
    }
  }
  for (const z of [82, 88, 94]) for (let x = -18; x < 30; x += 7) block('flat|#232c44', x, x + 5, z, z + 3.6, 12.02, 12.14)

  const fence: P[] = [[-112, 0], [-112, 112], [112, 112], [112, 0]]
  for (let i = 1; i < fence.length; i++) {
    const [a, b] = [fence[i - 1], fence[i]]
    for (const y of [0.9, 1.8]) bag.beam('flat|#b9bcbc', up(a, y), up(b, y), 0.06)
    for (const t of range(0, 1, 2.5 / Math.hypot(b[0] - a[0], b[1] - a[1]))) {
      const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      bag.beam('flat|#b9bcbc', up(p, 0), up(p, 1.9), 0.08)
    }
  }
}

export function buildOuter(bag: Bag) {
  yard(bag)
  return masts(bag)
}
