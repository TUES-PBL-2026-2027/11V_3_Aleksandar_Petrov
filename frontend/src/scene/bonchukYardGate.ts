import { fence, block } from './hebarYardKit'
import type { Bag, V } from './ivayloYardKit'
import { sign } from './bonchukYardTex'

const GREY = 'concrete|#9d998e'
const PALE = 'mark|#b5ad9b'
const POST = 'flat|#d9d8d2'
const FRAME = 'flat|#a5262c'

/** the middle and size of the LED screen in the scoreboard's frame */
export const SCREEN = { x: 96.06, y: 8, z: -1, width: 4, height: 3 }

/** dark panes on a wall that faces along z (`axis` 'x') or along x */
function panes(bag: Bag, axis: 'x' | 'z', at: number, from: number, to: number) {
  for (let s = from; s + 0.8 <= to; s += 1.4) {
    const p = (u: number, y: number): V => (axis === 'x' ? [u, y, at] : [at, y, u])
    bag.quad('glass', p(s, 1.6), p(s + 0.8, 1.6), p(s + 0.8, 2.4), p(s, 2.4))
  }
}

/** the +x gate house: a passage under a flat slab, and the scoreboard on two posts */
function house(bag: Bag) {
  bag.flat(PALE, [[86.4, -5.4], [103, -6], [103, 5], [86.4, 4.4]], -0.02)
  block(bag, GREY, 95, 98.5, 3.25, 3.6, -5.2, 4.8)
  for (const [z0, z1, inner] of [[-5.2, -4.7, -4.68], [4.3, 4.8, 4.28]]) {
    block(bag, GREY, 95.1, 98.4, -0.04, 3.25, z0, z1)
    panes(bag, 'x', inner, 95.4, 98.2)
  }
  // the wing behind the right bend
  block(bag, 'flat|#b8b4a8', 99.3, 102.3, -0.04, 3.6, -15, -5.2)
  panes(bag, 'z', 102.32, -14.4, -6)
  for (const z of [-3.5, 1.5]) block(bag, POST, 96.3, 96.9, 3.6, 6.2, z - 0.3, z + 0.3)
  block(bag, FRAME, 96.1, 96.9, 6.2, 9.8, -4.6, 2.6)
  for (const z0 of [-4.45, 1.05]) {
    block(bag, 'flat|#7d1f25', 96.07, 96.1, 6.4, 9.6, z0, z0 + 1.4)
    const x = 96.05
    sign(bag, 'gate', [x, 7.6, z0], [x, 7.6, z0 + 1.4], [x, 8.4, z0 + 1.4], [x, 8.4, z0])
  }
  fence(bag, [[95.2, 3.6, -5], [95.2, 3.6, -3.9]], 1, { key: 'flat|#3a4048' })
  fence(bag, [[95.2, 3.6, 1.9], [95.2, 3.6, 4.6]], 1, { key: 'flat|#3a4048' })
  // the broken-edged stairs beside it
  for (let i = 0; i < 12; i++) {
    const h = 3.5 * (1 - i / 12)
    block(bag, 'concrete|#a7a294', 98.5 + i * 0.45, 98.95 + i * 0.45, -0.04, h, 4.8, 6.3 + (i % 3) * 0.14)
  }
}

/** the -x gate: a paved yard, the passage under a small slab, a steel gate and a red-roofed hut */
function yard(bag: Bag) {
  bag.flat(PALE, [[-108, -10], [-97, -10], [-97, -4], [-86, -4.2], [-86, 2], [-97, 2.6], [-98, 6], [-109, 7]], -0.02)
  block(bag, GREY, -96.5, -93.5, 2.9, 3.2, -4.4, 3.4)
  for (const [z0, z1] of [[-4.4, -4], [3, 3.4]]) block(bag, GREY, -96.4, -93.6, -0.04, 2.9, z0, z1)
  fence(bag, [[-96.6, 0, -4], [-96.6, 0, 3]], 2.2, { key: 'flat|#6c737a', bars: 0.18, post: 3.5, thick: 0.1 })
  const [x, z, h] = [-104, -7, 2.3]
  block(bag, 'flat|#cfccc2', x - 1.5, x + 1.5, -0.04, h, z - 1.2, z + 1.2)
  block(bag, 'flat|#4a3b32', x + 1.5, x + 1.53, 0, 1.9, z - 0.4, z + 0.4)
  const [w, d] = [1.75, 1.45]
  const eaves: V[] = [[x - w, h, z - d], [x + w, h, z - d], [x + w, h, z + d], [x - w, h, z + d]]
  const peak: V = [x, h + 1.1, z]
  eaves.forEach((a, i) => bag.quad('flat|#9c3b31', a, eaves[(i + 1) % 4], peak, peak))
}

export function buildGates(bag: Bag) {
  house(bag)
  yard(bag)
}
