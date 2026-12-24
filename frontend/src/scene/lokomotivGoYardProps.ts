import { Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/lokomotivGo'
import { boxMatrix } from './band'
import type { Bag, P, V } from './ivayloYardKit'
import { block, range, STREET, streetY, up } from './lokomotivGoYardKit'
import { sign } from './lokomotivGoYardTex'

const STEEL = 'flat|#8b9298'
const DARK = 'flat|#26292d'
const BRICK = 'concrete|#b7ab92'
const WALL = 'concrete|#97938a'

/** the middle of the LED screen's picture, and its size */
export const SCREEN = { x: 100, y: 6, z: 14, width: 4, height: 3 }
export const SCREEN_TURN = Math.atan2(-SCREEN.x, -SCREEN.z)

/** four square lattice towers with a frame of lamps turned to the middle of the pitch */
export function buildMasts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [mx, h, mz] of MASTS) {
    const turn = Math.atan2(-mx, -mz)
    const base = new Matrix4().makeRotationY(turn).setPosition(mx, 0, mz)
    const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
    const top = h - 2.2
    const half = (y: number) => 1.2 - 0.6 * (y / top)
    const corner = (i: number, y: number) => at((i === 1 || i === 2 ? 1 : -1) * half(y), y, (i > 1 ? 1 : -1) * half(y))
    // the foot shows half a metre above the bank
    const ground = streetY([mx, mz]) + 0.5
    bag.box('concrete|#bdbab0', at(0, ground / 2 - 0.1, 0), 3, ground + 0.2, 3, turn)
    const rings = range(4, top, 2.6)
    for (let i = 0; i < 4; i++) {
      bag.beam(STEEL, corner(i, 4), corner(i, top), 0.16)
      for (let k = 1; k < rings.length; k++) {
        bag.beam(STEEL, corner(i, rings[k - 1]), corner((i + 1) % 4, rings[k]), 0.06)
        bag.beam(STEEL, corner(i, rings[k]), corner((i + 1) % 4, rings[k]), 0.06)
      }
    }
    // the platform and its rail
    bag.box(STEEL, at(0, top, 0), 3.6, 0.12, 2, turn)
    for (const z of [-0.98, 0.98]) {
      bag.beam(STEEL, at(-1.8, top + 0.9, z), at(1.8, top + 0.9, z), 0.05)
      for (const x of [-1.8, -0.6, 0.6, 1.8]) bag.beam(STEEL, at(x, top, z), at(x, top + 0.9, z), 0.05)
    }
    for (const x of [-1.7, 0, 1.7]) bag.beam(STEEL, at(x, top, 0.3), at(x, h + 1.8, 0.3), 0.1)
    for (let r = 0; r < 4; r++) {
      const y = h + (r - 1.5) * 0.95
      bag.beam(STEEL, at(-1.8, y - 0.34, 0.3), at(1.8, y - 0.34, 0.3), 0.08)
      for (let c = 0; c < 4; c++) {
        const x = (c - 1.5) * 0.85
        bag.box(DARK, at(x, y, 0.45), 0.66, 0.6, 0.22, turn)
        lamps.push(boxMatrix(...at(x, y, 0.59), turn, 0.5, 0.45, 0.04))
      }
    }
  }
  return lamps
}

/** a small white hut with a flat dark roof, its foot sunk into the bank */
function hut(bag: Bag, [x, z]: P, y: number, w = 3, d = 2.6) {
  block(bag, 'flat|#d6d5cf', x - w / 2, x + w / 2, y - 1.5, y + 2.3, z - d / 2, z + d / 2)
  block(bag, 'flat|#55585e', x - w / 2 - 0.15, x + w / 2 + 0.15, y + 2.3, y + 2.45, z - d / 2 - 0.15, z + d / 2 + 0.15)
}

function eastGate(bag: Bag) {
  // worn asphalt from the track, rising to the street
  const road = (x: number) => Math.min(3.02, Math.max(-0.02, ((x - 101) / 13) * 3))
  const xs = [86.4, 91, 96, 101, 105, 110, 114.5, 120, 122.8]
  for (let i = 1; i < xs.length; i++) {
    const [a, b] = [xs[i - 1], xs[i]]
    bag.quad('mark|#75736f', [a, road(a), -3.5], [b, road(b), -3.5], [b, road(b), 4], [a, road(a), 4])
  }
  for (const z of [-4, 3.6]) {
    block(bag, BRICK, 99.45, 100.55, -0.06, 3.4, z - 0.55, z + 0.55)
    block(bag, 'concrete|#c9c3b2', 99.35, 100.65, 3.4, 3.6, z - 0.65, z + 0.65)
    for (const y of range(0.4, 3, 0.4)) block(bag, 'flat|#8d826c', 99.43, 100.57, y, y + 0.03, z - 0.57, z + 0.57)
  }
  for (const y of [0.25, 1.9]) bag.beam(DARK, [100, y, -3.4], [100, y, 3], 0.09)
  for (const z of range(-3.4, 3, 0.22)) bag.beam(DARK, [100, 0.2, z], [100, 2.1, z], 0.04)
  // the blue-grey garages
  block(bag, 'flat|#7f919f', 99, 115, -0.06, 3, 4.2, 10)
  block(bag, 'flat|#5a6670', 98.85, 115.15, 3, 3.18, 4.05, 10.1)
  for (const x of range(100, 114, 3.5).slice(0, -1)) block(bag, 'flat|#a3b4c0', x, x + 3, 0, 2.5, 4.17, 4.2)

  // the screen's black steel frame on two posts
  const base = new Matrix4().makeRotationY(SCREEN_TURN).setPosition(SCREEN.x, 0, SCREEN.z)
  const at = (x: number, y: number, z: number): V => new Vector3(x, y, z).applyMatrix4(base).toArray()
  const [w, h] = [SCREEN.width / 2, SCREEN.height / 2]
  for (const x of [-w - 0.1, w + 0.1]) bag.beam(DARK, at(x, 0, -0.2), at(x, SCREEN.y + h + 0.2, -0.2), 0.22)
  bag.box(DARK, at(0, SCREEN.y, -0.18), SCREEN.width + 0.3, SCREEN.height + 0.3, 0.3, SCREEN_TURN)
}

/** the walled yard of the -x gate: a steel gate, low grey walls and a small stair up to the street */
function westGate(bag: Bag) {
  bag.flat('mark|#8a867c', [[-105, -6.5], [-87.2, -5.5], [-87.2, 3.2], [-105, 4]], -0.025)
  for (const z of [-4.8, 2.8]) block(bag, WALL, -98, -91, -0.06, 1.2, z - 0.15, z + 0.15)
  for (const y of [0.2, 2]) bag.beam(DARK, [-98, y, -4.8], [-98, y, 2.8], 0.1)
  for (const z of range(-4.8, 2.8, 0.2)) bag.beam(DARK, [-98, 0.1, z], [-98, 2.2, z], 0.05)
  for (let i = 0; i < 15; i++) block(bag, 'concrete|#a7a294', -105, -99.5 - i * 0.36, i * 0.2 - 0.06, (i + 1) * 0.2, -3, 1.5)
}

/** the planter, and the old ceremonial stair up to the street */
function passage(bag: Bag) {
  bag.flat('mark|#98948a', [[-7.2, 53.3], [6.3, 53.3], [6.3, 60.5], [9, 60.5], [9, 63], [4, 63], [4, 62], [-7.2, 62]], -0.025)
  block(bag, 'concrete|#a9a393', -2.6, 1.8, -0.06, 0.45, 54.6, 61)
  block(bag, 'land|#3d3226', -2.35, 1.55, 0.45, 0.5, 54.85, 60.75)
  for (let i = 0; i < 16; i++) {
    const [x, z] = [-1.8 + (i % 3) * 1.4 + ((i * 7) % 5) * 0.08, 55.3 + i * 0.34]
    for (const turn of [0, 0.8]) bag.box('land|#3f5a2c', [x, 0.72, z], 0.55, 0.5, 0.55, turn + i)
  }
  for (let i = 0; i < 17; i++) block(bag, 'concrete|#a7a294', 4, 9, -0.06, ((i + 1) * 3) / 17, 63 + i, 64 + i)
  for (const x of [3.85, 9.15]) {
    bag.quad(WALL, [x, -0.06, 63], [x, -0.06, 80], [x, 3.9, 80], [x, 0.9, 63])
    bag.beam('concrete|#b3ae9f', [x, 0.9, 63], [x, 3.9, 80], 0.35, 0.18)
  }
}

/** the council's green board and the club's black one behind the last benches */
function farBoards(bag: Bag) {
  for (const [key, x] of [['green', -11], ['black', -4.8]] as const) {
    const [z, y] = [62.8, 4.6]
    sign(bag, key, [x + 2.5, y, z], [x - 2.5, y, z], [x - 2.5, y + 1.5, z], [x + 2.5, y + 1.5, z])
    bag.quad('flat|#6c7076', [x + 2.5, y, z + 0.04], [x - 2.5, y, z + 0.04], [x - 2.5, y + 1.5, z + 0.04], [x + 2.5, y + 1.5, z + 0.04])
    for (const side of [-2.2, 2.2]) bag.beam(STEEL, [x + side, 2.5, z + 0.1], [x + side, y + 1.5, z + 0.1], 0.12)
  }
}

export function buildProps(bag: Bag) {
  eastGate(bag)
  westGate(bag)
  passage(bag)
  farBoards(bag)
  for (const p of [[-72.5, -67], [57, -71]] as P[]) hut(bag, p, 5.7)
  for (const p of [[-62, 65.5], [63.5, 65.5]] as P[]) hut(bag, p, 3)
  hut(bag, [-85, -60], 5, 4, 3)
  // three white containers on the street level behind V-1
  for (const x of [19.5, 30, 40.5]) {
    block(bag, 'flat|#dcdcd7', x, x + 9.5, STREET - 1, STREET + 2.6, -81.6, -79)
    for (let k = 1; k < 8; k++) bag.beam('flat|#b8b9b4', up([x + k * 1.18, -78.98], STREET), up([x + k * 1.18, -78.98], STREET + 2.5), 0.08)
  }
}
