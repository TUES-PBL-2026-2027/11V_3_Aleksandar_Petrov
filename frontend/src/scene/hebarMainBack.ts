import type { Bag, P, V } from './ivayloYardKit'
import { board, DARK, GALLERY, STEEL, WHITE } from './hebarMainKit'

const ROOF = 'flat|#4d7583'
const RIDGE = 'flat|#3f626e'
const LATTICE = 'flat|#1d5f72'
const WALL = 'flat|#c9ccc9'

const strip = (bag: Bag, mat: string, x0: number, x1: number, z0: number, z1: number, y: number) =>
  bag.flat(mat, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as P[], y)

/** a walled house with a hipped sheet roof, ridge along x */
function house(bag: Bag, x0: number, x1: number, z0: number, z1: number, eaves: number, ridge: number) {
  bag.wall(WALL, [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], 0, eaves)
  bag.wall('flat|#8c918f', [[x0 - 0.02, z0 - 0.02], [x1 + 0.02, z0 - 0.02], [x1 + 0.02, z1 + 0.02], [x0 - 0.02, z1 + 0.02], [x0 - 0.02, z0 - 0.02]], 0, 0.5)
  const [a0, a1, b0, b1, mid] = [x0 - 0.4, x1 + 0.4, z0 - 0.4, z1 + 0.4, (z0 + z1) / 2]
  const hip = Math.min((z1 - z0) / 2, 2.6)
  const [p, q, r, s]: V[] = [[a0, eaves, b0], [a1, eaves, b0], [a1, eaves, b1], [a0, eaves, b1]]
  const [w, e]: V[] = [[a0 + hip, ridge, mid], [a1 - hip, ridge, mid]]
  bag.quad(ROOF, p, q, e, w)
  bag.quad(ROOF, s, r, e, w)
  bag.quad(ROOF, q, r, e, e)
  bag.quad(ROOF, p, s, w, w)
  for (const [a, b] of [[w, e], [p, w], [s, w], [q, e], [r, e], [p, q], [q, r], [r, s], [s, p]]) bag.beam(RIDGE, a, b, 0.14, 0.1)
  // sheet seams
  for (let x = a0 + hip; x <= a1 - hip; x += 1.4) for (const at of [b0, b1]) bag.beam(RIDGE, [x, eaves + 0.03, at], [x, ridge + 0.03, mid], 0.05, 0.04)
  bag.quad(WALL, [a0, eaves - 0.01, b0], [a1, eaves - 0.01, b0], [a1, eaves - 0.01, b1], [a0, eaves - 0.01, b1])
}

/** a dark window in a white frame, on the wall facing -z or +z (`axis` z) or -x or +x */
function window(bag: Bag, [x, y, z]: V, axis: 'x' | 'z', out: number, w = 1.5, h = 1.4) {
  const size = (along: number, deep: number): [number, number] => (axis === 'z' ? [along, deep] : [deep, along])
  const at = (deep: number): V => (axis === 'z' ? [x, y, z + out * deep] : [x + out * deep, y, z])
  const [fx, fz] = size(w + 0.16, 0.06)
  bag.box(WHITE, at(0.02), fx, h + 0.16, fz)
  const [gx, gz] = size(w, 0.06)
  bag.box('glass', at(0.04), gx, h, gz)
  const [mx, mz] = size(0.06, 0.04)
  bag.box(WHITE, at(0.08), mx, h, mz)
}

function club(bag: Bag) {
  const [x0, x1, z0, z1] = [-16.5, 16.5, -65, -52.5]
  house(bag, x0, x1, z0, z1, 6, 7.4)
  bag.box(STEEL, [0, 3.1, z0 - 0.02], x1 - x0, 0.14, 0.06)
  for (let x = x0 + 2.2; x < x1 - 1; x += 3.6) {
    for (const [at, out] of [[z0, -1], [z1, 1]]) {
      // the crest hangs where the middle upper window of the street side would be
      if (at === z1 || Math.abs(x) > 1) window(bag, [x, 4.5, at], 'z', out)
      if (at === z1 || Math.abs(x) > 4) window(bag, [x, 1.7, at], 'z', out)
    }
  }
  for (const [x, out] of [[x0, -1], [x1, 1]]) for (const z of [-62, -58.7, -55.4]) for (const y of [1.7, 4.5]) window(bag, [x, y, z], 'x', out)
  // the door on the street, its sign and the crest
  bag.box('glass', [0, 1.3, z0 - 0.04], 2.6, 2.6, 0.06)
  for (const x of [-1.35, 0, 1.35]) bag.box(DARK, [x, 1.3, z0 - 0.09], 0.08, 2.6, 0.04)
  bag.box(ROOF, [0, 2.85, z0 - 0.6], 3.6, 0.14, 1.2)
  board(bag, 'building', 0, 2.95, z0 - 0.1, 7.4, 0.72, -1)
  board(bag, 'crest', 0, 3.85, z0 - 0.1, 1.25, 1.5, -1)
}

function yards(bag: Bag) {
  for (const [x0, x1] of [[-21, -16.5], [16.5, 27]]) strip(bag, 'mark|#a9a8a0', x0, x1, -66, GALLERY, 0.022)
  strip(bag, 'mark|#a9a8a0', -16.5, 16.5, -52.5, GALLERY, 0.022)
  strip(bag, 'mark|#a9a8a0', -16.5, 16.5, -66, -65, 0.022)
}

function behindLeft(bag: Bag) {
  house(bag, -57, -44, -68.5, -55.5, 3.2, 4.5)
  for (const x of [-54, -50.5, -47]) for (const [at, out] of [[-68.5, -1], [-55.5, 1]]) window(bag, [x, 1.8, at], 'z', out, 1.3, 1.1)
  for (const [x, out] of [[-57, -1], [-44, 1]]) for (const z of [-65, -59]) window(bag, [x, 1.8, z], 'x', out, 1.3, 1.1)
  // the white container and its shed
  bag.box('flat|#e0e3e1', [-59.5, 1.3, -47.25], 3, 2.6, 5.5)
  for (let z = -49.6; z < -44.8; z += 0.6) bag.box('flat|#c3c7c5', [-57.98, 1.3, z], 0.04, 2.5, 0.08)
  window(bag, [-59.5, 1.5, -44.5], 'z', 1, 1.1, 0.9)
  bag.box('flat|#7b807d', [-59.4, 1.05, -51.6], 2.6, 2.1, 2.6)
  bag.box(RIDGE, [-59.4, 2.16, -51.6], 3, 0.12, 3)
}

/** the lattice tower with its open white cabin */
function tower(bag: Bag) {
  const [x, z, h, half] = [-40.5, -50.3, 9.5, 0.95]
  const corners: P[] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  const at = (i: number, y: number): V => [x + corners[i % 4][0] * half, y, z + corners[i % 4][1] * half]
  for (let i = 0; i < 4; i++) {
    bag.beam(LATTICE, at(i, 0), at(i, h), 0.14)
    for (let k = 0; k < 5; k++) {
      const [a, b] = [k * h / 5, (k + 1) * h / 5]
      bag.beam(LATTICE, at(i, a), at(i + 1, b), 0.06)
      bag.beam(LATTICE, at(i + 1, a), at(i, b), 0.06)
      bag.beam(LATTICE, at(i, b), at(i + 1, b), 0.08)
    }
  }
  bag.box(LATTICE, [x, h + 0.06, z], 2.4, 0.14, 2)
  // back, two sides to sill and header, open to the pitch
  bag.box(WHITE, [x, h + 1.3, z - 0.92], 2.3, 2.4, 0.06)
  for (const s of [-1.12, 1.12]) {
    bag.box(WHITE, [x + s, h + 0.65, z], 0.06, 1.1, 1.9)
    bag.box(WHITE, [x + s, h + 2.25, z], 0.06, 0.5, 1.9)
    bag.box(WHITE, [x + s, h + 1.6, z + 0.88], 0.08, 0.8, 0.08)
  }
  bag.box('flat|#4f8296', [x, h + 0.65, z + 0.93], 2.3, 1.1, 0.05)
  bag.box(WHITE, [x, h + 2.57, z], 2.6, 0.12, 2.2)
}

export function buildBack(bag: Bag) {
  club(bag)
  yards(bag)
  behindLeft(bag)
  tower(bag)
}
