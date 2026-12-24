import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/pirin'
import { boxMatrix } from './band'
import { path, type Bag, type P, type V } from './ivayloYardKit'
import { block, CONCRETE, DARK, fence, GREEN, off, PLASTER, range, RIM, STEEL, up, WHITE } from './pirinYardKit'
import { sign, type Sign } from './pirinYardTex'

const SEAT = 'flat|#12804a'

/** the low white wall, its boards and the netted fence on the left curve */
function fieldWall(bag: Bag) {
  for (let i = 1; i < RIM.length; i++) {
    const [a, b] = [RIM[i - 1], RIM[i]]
    for (const d of [-0.125, 0.125]) bag.quad(WHITE, up(off(a, d), -0.03), up(off(b, d), -0.03), up(off(b, d), 1.1), up(off(a, d), 1.1))
    bag.quad(WHITE, up(off(a, -0.125), 1.1), up(off(b, -0.125), 1.1), up(off(b, 0.125), 1.1), up(off(a, 0.125), 1.1))
  }
  for (const r of [RIM[0], RIM[RIM.length - 1]]) bag.box(WHITE, [r.p[0], 0.55, r.p[1]], 0.27, 1.12, 0.27)
  // the net on the left curve
  const left = RIM.filter((r, i) => i % 5 === 0 && r.p[0] < -66)
  for (let i = 0; i < left.length; i++) {
    bag.beam(DARK, up(left[i].p, 1.1), up(left[i].p, 2.25), 0.06)
    if (!i) continue
    const [p, q] = [left[i - 1].p, left[i].p]
    bag.beam(DARK, up(p, 2.2), up(q, 2.2), 0.05)
    bag.quad('clear|#101412', up(p, 1.1), up(q, 1.1), up(q, 2.2), up(p, 2.2))
  }
  // boards: `from` is the earlier point of the line, so the reader inside has it on the right
  const boards = (x0: number, x1: number, d: number, y0: number, y1: number, keys: Sign[], back: boolean) => {
    const run = RIM.filter((r) => r.p[1] > 25 && r.p[0] >= x0 && r.p[0] <= x1)
    const line = path(run.map((r) => off(r, d)))
    const rear = path(run.map((r) => off(r, d + 0.05)))
    for (let n = 0, s = 0; s + 3.95 <= line.length; n++, s += 4) {
      const [p, q] = [line.at(s), line.at(s + 3.95)]
      sign(bag, keys[n % keys.length], up(q, y0), up(p, y0), up(p, y1), up(q, y1))
      if (back) {
        const [u, v] = [rear.at(s), rear.at(s + 3.95)]
        bag.quad(STEEL, up(u, y0), up(v, y0), up(v, y1), up(u, y1))
        for (const w of [u, v]) bag.beam(STEEL, up(w, 0), up(w, y1 + 0.05), 0.08)
      }
    }
  }
  boards(-61, 61, -0.17, 0.02, 1.02, ['low0', 'low1', 'low2'], false)
  boards(-41, 81, 0.02, 1.25, 2.85, ['high0', 'high1', 'high2', 'high3', 'high4', 'high5'], true)
}

/** the white three storey club house behind the goal, its front to the pitch */
function clubHouse(bag: Bag) {
  const [x0, x1, z0, z1, h] = [90, 102, -13, 18.5, 9.6]
  block(bag, PLASTER, x0, x1, -0.04, h, z0, z1)
  block(bag, WHITE, x0 - 0.08, x1 + 0.08, h, h + 0.16, z0 - 0.08, z1 + 0.08)
  block(bag, 'flat|#6c6e70', x0 + 0.25, x1 - 0.25, h + 0.16, h + 0.2, z0 + 0.25, z1 - 0.25)
  for (const [x, z] of [[92, -9], [95, -3], [93, 3], [97, 8], [92, 13], [99, -7]]) block(bag, WHITE, x, x + 0.6, h + 0.2, h + 0.75, z, z + 0.6)
  /** a window on a face; `axis` is the way the face runs */
  const window = (axis: 'x' | 'z', face: number, out: number, mid: number, y0: number, y1: number, w: number) => {
    const put = (key: string, a: number, b: number, c: number, e: number, depth: number) => {
      const [f, g] = [face + out * depth, face - out * 0.05]
      if (axis === 'z') block(bag, key, Math.min(f, g), Math.max(f, g), c, e, a, b)
      else block(bag, key, a, b, c, e, Math.min(f, g), Math.max(f, g))
    }
    put(WHITE, mid - w / 2 - 0.08, mid + w / 2 + 0.08, y0 - 0.08, y1 + 0.08, 0.03)
    put('glass', mid - w / 2, mid + w / 2, y0, y1, 0.06)
    for (const k of [-1, 1]) put(WHITE, mid + k * w / 6 - 0.03, mid + k * w / 6 + 0.03, y0, y1, 0.09)
  }
  for (let i = 0; i < 8; i++) {
    const z = -12 + 2.5 * i + 1.25
    for (const y of [3.7, 6.3]) window('z', x0, -1, z, y, y + 1.55, 1.9)
    if (i !== 4 && i !== 5) window('z', x0, -1, z, 1.3, 2.1, i % 3 ? 0.8 : 1.3)
  }
  for (let x = 92; x < 101; x += 2.7) for (const y of [1.2, 3.7, 6.3]) {
    window('x', z0, -1, x, y, y + 1.4, 1.5)
    window('x', z1, 1, x, y, y + 1.4, 1.5)
  }
  for (let z = -10; z < 17; z += 3.6) for (const y of [1.2, 3.7, 6.3]) window('z', x1, 1, z, y, y + 1.4, 1.8)
  for (const z of [-10.5, -8.6, -3, 5.6]) {
    block(bag, WHITE, x0 - 0.35, x0, 0.35, 0.95, z, z + 0.9)
    block(bag, DARK, x0 - 0.37, x0 - 0.35, 0.45, 0.85, z + 0.15, z + 0.6)
  }
  block(bag, WHITE, x0 - 0.08, x0, 0, 2.4, 0.2, 2.2)
  // the letters and the crest, read from the pitch: -z is on the left
  const face = (key: Sign, z: number, y: number, w: number, high: number) =>
    sign(bag, key, [x0 - 0.04, y, z], [x0 - 0.04, y, z + w], [x0 - 0.04, y + high, z + w], [x0 - 0.04, y + high, z])
  face('club', -12.2, 8.06, 7.8, 1.3)
  face('crest', 12, 4.4, 3.4, 4.5)
  // the canopy, slightly turned, on its one green post
  const [a, b]: P[] = [[87.3, 8.5], [87.7, 17.5]]
  bag.flat(WHITE, [a, b, [x0, b[1]], [x0, a[1]]], 4.14)
  for (const [p, q] of [[b, [x0, b[1]]], [[x0, a[1]], a]] as P[][]) bag.quad(WHITE, up(p, 3.2), up(q, 3.2), up(q, 4.14), up(p, 4.14))
  bag.flat(WHITE, [a, b, [x0, b[1]], [x0, a[1]]], 3.2)
  sign(bag, 'canopy', up(a, 3.2), up(b, 3.2), up(b, 4.12), up(a, 4.12))
  bag.add(GREEN, new CylinderGeometry(0.13, 0.13, 3.2, 10).translate(88.1, 1.6, 14.5))
  // glass door and three steps
  block(bag, WHITE, x0 - 0.12, x0, 0.45, 2.75, 11.6, 14)
  block(bag, 'glass', x0 - 0.15, x0 - 0.1, 0.45, 2.6, 11.75, 13.85)
  block(bag, WHITE, x0 - 0.18, x0 - 0.14, 0.45, 2.6, 12.77, 12.83)
  for (let k = 0; k < 3; k++) block(bag, CONCRETE, x0 - 1.5 + k * 0.4, x0, k * 0.15 - 0.02, (k + 1) * 0.15, 11.2, 14.4)
  for (const [key, z] of [['eu', 9], ['bg', 16.4]] as const) {
    bag.beam(GREEN, [89.6, 4.1, z], [89, 6.6, z], 0.07)
    sign(bag, key, [88.98, 5.6, z - 1.25], [89.04, 5.6, z - 0.05], [89.04, 6.5, z - 0.05], [88.98, 6.5, z - 1.25])
    bag.quad(WHITE, [89.07, 5.6, z - 1.25], [89.11, 5.6, z - 0.05], [89.11, 6.5, z - 0.05], [89.07, 6.5, z - 1.25])
  }
}

/** the two team shelters at +z, open to the pitch */
function benches(bag: Bag) {
  for (const [x0, x1, key] of [[-7, -0.7, 'home'], [6, 12.5, 'away']] as const) {
    const [front, back, mid] = [37.6, 41, (x0 + x1) / 2]
    block(bag, 'flat|#6f8578', x0, x1, 2.2, 2.34, front, back)
    for (const x of [x0 + 0.08, mid, x1 - 0.08]) for (const z of [front + 0.1, back - 0.1]) bag.beam(STEEL, [x, 0, z], [x, 2.2, z], 0.09)
    for (const x of [x0 + 0.08, x1 - 0.08]) bag.quad('clear|#b9ccd2', [x, 0.1, front + 0.1], [x, 0.1, back - 0.1], [x, 2.2, back - 0.1], [x, 2.2, front + 0.1])
    bag.quad('clear|#b9ccd2', [x0, 0.1, back - 0.1], [x1, 0.1, back - 0.1], [x1, 2.2, back - 0.1], [x0, 2.2, back - 0.1])
    for (let row = 0; row < 2; row++) {
      for (let c = 0; c < 6; c++) {
        const [x, y, z] = [mid + (c - 2.5) * 0.8, 0.45 + row * 0.2, 39 + row * 0.95]
        bag.box(SEAT, [x, y, z], 0.55, 0.09, 0.5)
        bag.box(SEAT, [x, y + 0.34, z + 0.24], 0.55, 0.58, 0.09)
      }
      block(bag, CONCRETE, x0 + 0.3, x1 - 0.3, 0, 0.4 + row * 0.2, 38.8 + row * 0.95, 39.45 + row * 0.95)
    }
    sign(bag, key, [mid + 2.8, 1.86, front - 0.01], [mid - 2.8, 1.86, front - 0.01], [mid - 2.8, 2.26, front - 0.01], [mid + 2.8, 2.26, front - 0.01])
    sign(bag, 'crest', [mid + 0.9, 2.37, 38.1], [mid - 0.9, 2.37, 38.1], [mid - 0.9, 2.37, 40.48], [mid + 0.9, 2.37, 40.48])
  }
  const rail: P[] = [[-0.5, 37.8], [5.8, 37.8]]
  fence(bag, rail.map((p) => up(p, 0)), 1, { key: WHITE, gap: 0.9, post: 2 })
  block(bag, GREEN, -15.1, -13.9, 0, 1, 38.1, 38.9)
}

/** four square lattice towers, each with a tall head of round lamps turned to the pitch */
function masts(bag: Bag) {
  const lamps: Matrix4[] = []
  MASTS.feet.forEach(([mx, mz], i) => {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
    const foot = [7.5, 13, 3, 3][i]
    if (i === 0) {
      block(bag, WHITE, -73, -67.5, -0.04, foot, -52, -46)
      block(bag, DARK, -72.85, -67.65, 4.1, 6.9, -46.02, -45.95)
      sign(bag, 'mast', [-72.75, 4.5, -45.93], [-67.75, 4.5, -45.93], [-67.75, 6.5, -45.93], [-72.75, 6.5, -45.93])
    } else block(bag, WHITE, mx - 2, mx + 2, -0.04, foot, mz - 2, mz + 2)
    const neck = MASTS.lamps[i] - 4.5
    const half = (y: number) => 1.3 - 0.8 * (y - foot) / (neck - foot)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let y = foot; y < neck - 0.1;) {
      const next = neck - y < half(y) * 2.4 ? neck : y + half(y) * 1.7
      corners.forEach(([x, z], k) => {
        const [u, w] = corners[(k + 1) % 4]
        const [a, c] = [half(y), half(next)]
        bag.beam(STEEL, at(x * a, y, z * a), at(x * c, next, z * c), 0.17)
        bag.beam(STEEL, at(x * a, y, z * a), at(u * c, next, w * c), 0.08)
        bag.beam(STEEL, at(u * a, y, w * a), at(x * c, next, z * c), 0.08)
        bag.beam(STEEL, at(x * c, next, z * c), at(u * c, next, w * c), 0.08)
      })
      y = next
    }
    const top = neck + 9
    for (const x of [-2.4, -0.5, 0.5, 2.4]) bag.beam(STEEL, at(x, neck, 0), at(x, top, 0), 0.12)
    for (let r = 0; r < 6; r++) {
      const y = neck + 0.2 + r * 1.5
      bag.box(STEEL, at(0, y, -0.15), 5, 0.08, 0.7, turn)
      bag.beam(STEEL, at(-2.5, y + 0.55, -0.5), at(2.5, y + 0.55, -0.5), 0.05)
      for (const dy of [0.45, 1.05]) {
        bag.beam(STEEL, at(-2.5, y + dy, 0.05), at(2.5, y + dy, 0.05), 0.07)
        for (let c = 0; c < 5; c++) {
          const x = (c - 2) * 1.02 + (dy > 0.5 ? 0.14 : -0.14)
          bag.add(DARK, new CylinderGeometry(0.27, 0.2, 0.26, 10).rotateX(Math.PI / 2).rotateY(turn).translate(...at(x, y + dy, 0.2)))
          lamps.push(boxMatrix(...at(x, y + dy, 0.35), turn, 0.34, 0.34, 0.04))
        }
      }
    }
    // the pointed frame on top
    bag.beam(STEEL, at(-2.5, top, 0), at(2.5, top, 0), 0.12)
    for (const x of range(-2.4, 2.4, 4.8)) bag.beam(STEEL, at(x, top, 0), at(0, top + 1.6, 0), 0.1)
    bag.beam(STEEL, at(0, top, 0), at(0, top + 2.1, 0), 0.09)
  })
  return lamps
}

export function buildOuter(bag: Bag) {
  fieldWall(bag)
  clubHouse(bag)
  benches(bag)
  return masts(bag)
}
