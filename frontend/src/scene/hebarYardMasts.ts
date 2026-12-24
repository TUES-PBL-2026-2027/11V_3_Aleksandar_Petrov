import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/hebar'
import { boxMatrix } from './band'
import type { Bag, V } from './ivayloYardKit'
import { block, DARK, STEEL } from './hebarYardKit'

const POLE = 'flat|#9aa1a6'
const HEIGHT = 35.6

/** four single poles with a flat frame of square floodlights turned to the middle of the pitch */
export function buildMasts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [mx, mz] of MASTS.feet) {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
    block(bag, 'concrete|#bdbab0', mx - 2.25, mx + 2.25, -0.04, 1, mz - 2.25, mz + 2.25)
    bag.add(POLE, new CylinderGeometry(0.175, 0.475, HEIGHT - 1, 14).translate(mx, 1 + (HEIGHT - 1) / 2, mz))
    const low = MASTS.lamps - 2.6
    for (const x of [-2, -0.7, 0.7, 2]) bag.beam(STEEL, at(x, low, 0.25), at(x, low + 5.2, 0.25), 0.1)
    for (let r = 0; r < 4; r++) {
      const y = MASTS.lamps + (r - 1.5) * 1.3
      bag.beam(STEEL, at(-2, y - 0.45, 0.25), at(2, y - 0.45, 0.25), 0.1)
      for (let c = 0; c < 5; c++) {
        const x = (c - 2) * 0.82
        bag.box(DARK, at(x, y, 0.42), 0.66, 0.66, 0.22, turn)
        lamps.push(boxMatrix(...at(x, y, 0.56), turn, 0.5, 0.5, 0.04))
      }
    }
    bag.beam(STEEL, at(-2, low + 5.2, 0.25), at(2, low + 5.2, 0.25), 0.1)
    // the platform and its rail under the frame
    bag.box(STEEL, at(0, low - 0.6, 0), 4.2, 0.1, 1.4, turn)
    for (const z of [-0.68, 0.68]) {
      bag.beam(STEEL, at(-2.1, low + 0.3, z), at(2.1, low + 0.3, z), 0.05)
      for (const x of [-2.1, -0.7, 0.7, 2.1]) bag.beam(STEEL, at(x, low - 0.6, z), at(x, low + 0.3, z), 0.05)
    }
  }
  return lamps
}
