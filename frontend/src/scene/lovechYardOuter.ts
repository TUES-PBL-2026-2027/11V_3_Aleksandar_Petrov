import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/lovech'
import { TURF } from './layout'
import { boxMatrix } from './band'
import type { Bag, P, V } from './ivayloYardKit'
import { sign } from './lovechYardTex'

const STEEL = 'flat|#c4c7cc'
const FOOT = 2
const HEAD = 1.3
/** the ground inside the fence */
const EDGE = { x: 88, north: -88, south: 92 }
/** the grass slope behind Сектор В */
const SLOPE = { from: 65, to: 90, high: 4 }
const rise = (z: number) => Math.max(0, Math.min(1, (z - SLOPE.from) / (SLOPE.to - SLOPE.from))) * SLOPE.high

/** four white lattice towers, each with a head of round lamps, a cage under it and the town's name */
export function buildMasts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [mx, mz] of MASTS.feet) {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
    const neck = MASTS.lamps - 3
    const half = (y: number) => FOOT - (FOOT - 0.8) * y / neck
    bag.box('concrete|#b9b5aa', [mx, 0.2, mz], FOOT * 2 + 0.3, 0.5, FOOT * 2 + 0.3, turn)
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (let y = 0; y < neck - 0.1;) {
      const next = Math.min(neck, y + half(y) * 1.5)
      corners.forEach(([x, z], k) => {
        const [u, w] = corners[(k + 1) % 4]
        const [a, c] = [half(y), half(next)]
        bag.beam(STEEL, at(x * a, y, z * a), at(x * c, next, z * c), 0.18)
        bag.beam(STEEL, at(x * a, y, z * a), at(u * c, next, w * c), 0.07)
        bag.beam(STEEL, at(u * a, y, w * a), at(x * c, next, z * c), 0.07)
        bag.beam(STEEL, at(x * c, next, z * c), at(u * c, next, w * c), 0.07)
      })
      y = next
    }
    // the cage
    for (const y of [neck - 1.2, neck - 0.1]) {
      corners.forEach(([x, z], k) => {
        const [u, w] = corners[(k + 1) % 4]
        bag.beam(STEEL, at(x * 1.3, y, z * 1.3), at(u * 1.3, y, w * 1.3), 0.08)
        bag.beam(STEEL, at(x * 1.3, neck - 1.2, z * 1.3), at(x * 1.3, neck - 0.1, z * 1.3), 0.06)
      })
    }
    for (const x of [-0.7, 0.7]) bag.beam(STEEL, at(x, neck - 0.2, 0), at(x, neck + 6.2, 0), 0.14)
    for (let r = 0; r < 6; r++) {
      const y = neck + 0.6 + r
      bag.beam(STEEL, at(-HEAD - 0.4, y - 0.42, 0.15), at(HEAD + 0.4, y - 0.42, 0.15), 0.1)
      for (let c = 0; c < 4; c++) {
        const x = (c - 1.5) * 0.85
        const [px, py, pz] = at(x, y, 0.3)
        const drum = new CylinderGeometry(0.36, 0.28, 0.3, 10).rotateX(Math.PI / 2).rotateY(turn).translate(...at(x, y, 0.24))
        bag.add('flat|#6d7178', drum)
        lamps.push(boxMatrix(px + Math.sin(turn) * 0.12, py, pz + Math.cos(turn) * 0.12, turn, 0.5, 0.5, 0.05))
      }
    }
    // the tall green board, low on the side to the pitch
    const y = 9.8
    const z = half(y) + 0.12
    sign(bag, 'mast', at(-1.1, y, z), at(1.1, y, z))
    bag.box('flat|#0b5b49', at(0, y + 4, z - 0.09), 2.3, 8.1, 0.12, turn)
  }
  return lamps
}

/** asphalt before the building, flat grass behind the ends, the slope behind В and a fence round it all */
export function buildGround(bag: Bag) {
  const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
  bag.flat('mark|#57585e', rect(-60, -85, 60, -55.5), -0.012)
  // the light walk between the lawn and the main stand
  bag.flat('mark|#b9b5aa', rect(-56, -49.4, 56, -TURF.z), -0.008)
  bag.flat('mark|#8d8a84', rect(-72, -36, -62.9, 37), -0.012)
  bag.flat('mark|#8d8a84', rect(62.9, -36, 72, 37), -0.012)
  bag.flat('mark|#76746f', rect(-62, 43.7, 62, 62), -0.012)
  const bank = 'land|#4f6337'
  bag.quad(bank, [-EDGE.x, -0.02, SLOPE.from], [EDGE.x, -0.02, SLOPE.from], [EDGE.x, SLOPE.high, SLOPE.to], [-EDGE.x, SLOPE.high, SLOPE.to])
  bag.quad(bank, [-EDGE.x, SLOPE.high, SLOPE.to], [EDGE.x, SLOPE.high, SLOPE.to], [EDGE.x, SLOPE.high, EDGE.south], [-EDGE.x, SLOPE.high, EDGE.south])

  // the edge of it all drops to the land around
  const rim: P[] = [[-EDGE.x, EDGE.north], [EDGE.x, EDGE.north], [EDGE.x, SLOPE.from], [EDGE.x, SLOPE.to], [EDGE.x, EDGE.south],
    [-EDGE.x, EDGE.south], [-EDGE.x, SLOPE.to], [-EDGE.x, SLOPE.from], [-EDGE.x, EDGE.north]]
  for (let i = 1; i < rim.length; i++) {
    const [[x0, z0], [x1, z1]] = [rim[i - 1], rim[i]]
    const foot = (x: number, z: number): V => [x + Math.sign(x) * 20, -0.62, z === EDGE.north ? z - 20 : z === EDGE.south ? z + 20 : z]
    // where the bank climbs, the skirt twists: short pieces shade it smoothly instead of as two hard triangles
    for (let k = 0, m = rise(z0) === rise(z1) ? 1 : 12; k < m; k++) {
      const [[ax, az], [bx, bz]] = [k, k + 1].map((i) => [x0 + (x1 - x0) * i / m, z0 + (z1 - z0) * i / m])
      bag.quad(bank, foot(ax, az), foot(bx, bz), [bx, rise(bz), bz], [ax, rise(az), az])
    }
    const length = Math.hypot(x1 - x0, z1 - z0)
    const n = Math.ceil(length / 2.5)
    const point = (k: number, y: number): V => {
      const [x, z] = [x0 + (x1 - x0) * k / n, z0 + (z1 - z0) * k / n]
      return [x, rise(z) + y, z]
    }
    for (let k = 0; k < n; k++) {
      // two gates to the street
      const [gx, , gz] = point(k + 0.5, 0)
      const gate = gz < EDGE.north + 1 && Math.abs(Math.abs(gx) - 30) < 3
      for (const y of gate ? [0.25, 1.1, 2] : [0.4, 1.8]) bag.beam(gate ? 'flat|#4a4d54' : STEEL, point(k, y), point(k + 1, y), 0.06)
      bag.beam(STEEL, point(k, 0), point(k, 2), 0.09)
      for (let j = 1; j < 8; j++) bag.beam('flat|#777b83', point(k + j / 8, 0.15), point(k + j / 8, gate ? 2 : 1.85), 0.025)
    }
  }
}
