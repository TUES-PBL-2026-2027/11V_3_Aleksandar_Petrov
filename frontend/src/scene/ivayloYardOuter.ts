import { Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/ivaylo'
import { A, type Bag, CZ, DARK, PURPLE, type V, WHITE } from './ivayloYardKit'
import { boxMatrix } from './band'
import { INSIDE } from './ivayloYardTrack'

const STEELWORK = 'flat|#4a4a52'
const HEAD = 12
const SHELTERS = [[-20, -16], [-12.8, -9], [-6.8, -5], [6.5, 9], [10.8, 14.3], [17.5, 21]] as const

/** four tall square lattice towers with a ladder of cross arms full of lamps */
function masts(bag: Bag) {
  const lamps: Matrix4[] = []
  MASTS.feet.forEach(([mx, mz], i) => {
    const ground = MASTS.ground[i]
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => {
      const v = new Vector3(x, y, z).applyMatrix4(base)
      return [v.x, v.y, v.z]
    }
    const neck = MASTS.lamps - HEAD / 2
    const half = (y: number) => 2.5 - 1.8 * (y - ground) / (neck - ground)
    bag.box('concrete|#b9b5aa', [mx, ground + 0.3, mz], 6, 0.8, 6, turn)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let y: number = ground; y < neck - 0.1;) {
      const next = Math.min(neck, y + half(y) * 1.7)
      corners.forEach(([x, z], k) => {
        const [u, w] = corners[(k + 1) % 4]
        const [a, b] = [half(y), half(next)]
        bag.beam(STEELWORK, at(x * a, y, z * a), at(x * b, next, z * b), 0.2)
        bag.beam(STEELWORK, at(x * a, y, z * a), at(u * b, next, w * b), 0.09)
        bag.beam(STEELWORK, at(u * a, y, w * a), at(x * b, next, z * b), 0.09)
        bag.beam(STEELWORK, at(x * b, next, z * b), at(u * b, next, w * b), 0.09)
      })
      y = next
    }
    const top = neck + HEAD
    for (const x of [-0.7, 0.7]) for (const z of [-0.5, 0.3]) bag.beam(STEELWORK, at(x, neck - 0.2, z), at(x, top + 0.6, z), 0.14)
    for (let r = 0; r < 8; r++) {
      const y = neck + 0.6 + r * (HEAD - 1) / 7
      bag.beam(STEELWORK, at(-1.7, y - 0.35, 0.3), at(1.7, y - 0.35, 0.3), 0.12)
      for (const x of [-1.7, 1.7]) bag.beam(STEELWORK, at(x, y - 0.35, 0.3), at(x, y + 0.6, 0.3), 0.06)
      bag.beam(STEELWORK, at(-0.7, y - 0.35, -0.5), at(0.7, y + 1, -0.5), 0.07)
      for (let c = 0; c < 5; c++) {
        const [x, ly, z] = at((c - 2) * 0.66, y, 0.5)
        bag.box(STEELWORK, at((c - 2) * 0.66, y, 0.36), 0.46, 0.42, 0.2, turn)
        lamps.push(boxMatrix(x, ly, z, turn, 0.4, 0.34, 0.05))
      }
    }
  })
  return lamps
}

/** team shelters on the track edge: purple frames, curved clear roofs, six seats, kept under 1.75 m */
function shelters(bag: Bag) {
  const curve = [[-50.66, 0], [-50.66, 1.05], [-50.45, 1.5], [-50.05, 1.73], [-49.55, 1.68], [-49.25, 1.45]]
  for (const [x0, x1] of SHELTERS) {
    const ribs = Math.max(2, Math.round((x1 - x0) / 0.95))
    for (let i = 1; i < curve.length; i++) {
      const [[za, ya], [zb, yb]] = [curve[i - 1], curve[i]]
      bag.quad('clear', [x0, ya, za], [x1, ya, za], [x1, yb, zb], [x0, yb, zb])
      for (let k = 0; k <= ribs; k++) {
        const x = x0 + (x1 - x0) * k / ribs
        bag.beam(`flat|${PURPLE}`, [x, ya, za], [x, yb, zb], 0.05)
      }
    }
    bag.box(`flat|${PURPLE}`, [(x0 + x1) / 2, 1.45, -49.25], x1 - x0, 0.06, 0.06)
    bag.box('flat|#9a9ea6', [(x0 + x1) / 2, 0.06, -49.8], x1 - x0, 0.1, 1.5)
    const seats = x1 - x0 < 2 ? 3 : 6
    const w = (x1 - x0 - 0.2) / seats
    for (let i = 0; i < seats; i++) {
      const x = x0 + 0.1 + w * (i + 0.5)
      bag.box('flat|#4630a8', [x, 0.45, -50.2], w - 0.08, 0.1, 0.42)
      bag.box('flat|#4630a8', [x, 0.75, -50.44], w - 0.08, 0.55, 0.09)
      bag.box(`flat|${DARK}`, [x, 0.25, -50.2], 0.08, 0.35, 0.08)
    }
  }
}

/** ground closing against the backs of everything, with a grass slope up to the street past both ends of the main stand */
function ground(bag: Bag) {
  bag.flat('land|#56565a', [[-136, -100], [126, -100], [126, 92], [-136, 92]], -0.04, INSIDE)
  const patch = (colour: string, x0: number, z0: number, x1: number, z1: number, y: number) => bag.flat(`land|${colour}`, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y)
  patch('#55565c', -136, 77, 126, 86, -0.02)
  patch('#66666a', 100, -40, 122, 76, -0.01)
  patch('#5a6b44', -136, 86, 126, 92, -0.015)

  // from x, to x, the street's height there and the bend the slope keeps outside of
  for (const [x0, x1, high, cx, keep] of [[-136, -80, 9.95, -A, 80.5], [75, 126, 7.95, A, 80.5]]) {
    const y = (x: number, z: number) => {
      const t = Math.min(1, Math.max(0, (-48 - z) / 42))
      const clear = Math.min(1, Math.max(0, (Math.hypot(x - cx, z - CZ) - keep) / 4))
      // and runs down again towards its outer sides
      const h = t * clear * Math.min(1, (z + 124) / 24) * Math.min(1, (cx < 0 ? x - x0 : x1 - x) / 35)
      return high * h - 0.03 * (1 - h)
    }
    const [nx, nz] = [Math.ceil((x1 - x0) / 3), 26]
    const p = (i: number, k: number): V => {
      const [x, z] = [x0 + (x1 - x0) * i / nx, -124 + 79 * k / nz]
      return [x, y(x, z), z]
    }
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
      const [a, b, c, d] = [p(i, k + 1), p(i + 1, k + 1), p(i + 1, k), p(i, k)]
      bag.quad('land|#5a6b44', a, b, c, d, [a[0], a[2], c[0], c[2]])
    }
    const skirt = (a: V, b: V) => bag.quad('land|#5a6b44', [a[0], -0.05, a[2]], [b[0], -0.05, b[2]], b, a)
    for (let k = 0; k < nz; k++) for (const i of [0, nx]) skirt(p(i, k), p(i, k + 1))
    for (let i = 0; i < nx; i++) skirt(p(i, 0), p(i + 1, 0))
  }
  // a kerb along the south street
  bag.box(`flat|${WHITE}`, [-5, 0.05, 76.9], 262, 0.12, 0.25)
}

export function buildOuter(bag: Bag) {
  shelters(bag)
  ground(bag)
  return masts(bag)
}
