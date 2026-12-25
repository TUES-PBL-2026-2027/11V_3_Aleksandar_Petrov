import { BufferGeometry, Float32BufferAttribute, Shape, ShapeGeometry } from 'three'
import { BANK, BASE, FENCE } from './minyorClubGround'
import type { ClubBag, V } from './minyorClubKit'
import { uvOf } from './minyorClubTex'
import { trimUv } from './signFont'

// side view of a shelter: z and height, from the foot of the back to the front lip
const ARCH: [z: number, y: number][] = [[-46.4, 0], [-46.4, 1.15], [-46.15, 1.65], [-45.6, 1.98], [-44.8, 2.1], [-43.9, 2.06], [-43, 1.82]]
const SHELTERS = [[-17, -10.3], [-4, -1.7], [7.3, 14]]

function skin(x0: number, x1: number) {
  const lengths = ARCH.slice(1).map(([z, y], i) => Math.hypot(z - ARCH[i][0], y - ARCH[i][1]))
  const pos: number[] = []
  const uv: number[] = []
  let run = 0
  lengths.forEach((length, i) => {
    const [[za, ya], [zb, yb]] = [ARCH[i], ARCH[i + 1]]
    // seen from behind, x runs right to left
    const [a, b, c, d]: V[] = [[x1, ya, za], [x0, ya, za], [x0, yb, zb], [x1, yb, zb]]
    pos.push(...a, ...b, ...c, ...a, ...c, ...d)
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) uv.push(u * (x1 - x0), run + v * length)
    run += length
  })
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

function shelters(bag: ClubBag) {
  for (const [x0, x1] of SHELTERS) {
    const w = x1 - x0
    bag.add('skin', skin(x0, x1))
    bag.card('banner', [(x0 + x1) / 2, 0.65, -46.43], Math.min(w - 0.3, 4.5), Math.min(w - 0.3, 4.5) * 250 / 1024, Math.PI, uvOf('shelter'))
    for (const x of [x0, x1]) {
      // end wall under the arch, and the yellow steel along its edge
      const side = new Shape()
      side.moveTo(-ARCH[0][0], 0)
      for (const [z, y] of ARCH) side.lineTo(-z, y)
      side.lineTo(44.2, 0)
      const g = new ShapeGeometry(side)
      g.rotateY(Math.PI / 2).translate(x, 0, 0)
      bag.add('black', g)
      ARCH.slice(1).forEach(([z, y], i) => bag.beam('yellow', [x, ARCH[i][1], ARCH[i][0]], [x, y, z], 0.09))
      bag.beam('yellow', [x, 0, -43], [x, 1.82, -43], 0.09)
    }
    bag.beam('yellow', [x0, 1.82, -43], [x1, 1.82, -43], 0.09)
    bag.box('black', [(x0 + x1) / 2, 0.4, -45.5], w - 0.4, 0.1, 0.5)
    for (let x = x0 + 0.5; x < x1 - 0.3; x += 0.6) {
      bag.box('yellow', [x, 0.5, -45.5], 0.44, 0.1, 0.45)
      bag.box('yellow', [x, 0.8, -45.78], 0.44, 0.55, 0.09)
    }
  }
}

/** the players' way: a gate in the fence with a short frame tunnel */
function tunnel(bag: ClubBag) {
  const hoop: [z: number, y: number][] = [[2.2, 0], [2.2, 1.6], [2.6, 2.05], [4, 2.05], [4.4, 1.6], [4.4, 0]]
  for (let k = 0; k < 6; k++) {
    const x = 84 + k * 0.6
    hoop.slice(1).forEach(([z, y], i) => bag.beam(k % 2 ? 'black' : 'yellow', [x, hoop[i][1], hoop[i][0]], [x, y, z], 0.14))
  }
  bag.box('black', [85.5, 2.13, 3.3], 3.1, 0.04, 1.4)
}

function fenceX(z: number) {
  const i = Math.max(1, FENCE.findIndex((p) => p[1] >= z))
  const [[xa, za], [xb, zb]] = [FENCE[i - 1], FENCE[i]]
  return xa + (xb - xa) * (z - za) / (zb - za)
}

function fence(bag: ClubBag) {
  FENCE.slice(1).forEach(([x, z], i) => {
    const [px, pz] = FENCE[i]
    const mid = (z + pz) / 2
    if (mid > 2 && mid < 4.6) return
    const length = Math.hypot(x - px, z - pz)
    bag.beam('steel', [px, 0, pz], [px, 2.3, pz], 0.08)
    bag.beam('steel', [px, 2.25, pz], [x, 2.25, z], 0.05)
    bag.quad('mesh', [px, 0, pz], [x, 0, z], [x, 2.25, z], [px, 2.25, pz], [0, 0, length, 2.25])
  })
  // club panels, on the pitch side of the fence
  const panels = [[-8, -4.6], [-4.6, -1.2], [-1.2, 2.1], [4.6, 8.4], [8.4, 12.2], [12.2, 16]]
  panels.forEach(([z0, z1], i) => {
    const [x0, x1] = [fenceX(z0), fenceX(z1)]
    const turn = Math.atan2(x1 - x0, z1 - z0)
    const length = Math.hypot(x1 - x0, z1 - z0)
    const [x, z] = [(x0 + x1) / 2 - 0.1, (z0 + z1) / 2]
    const uv = uvOf((['fence0', 'fence1', 'fence2', 'fence3'] as const)[i % 4])
    bag.card('banner', [x - 0.05, 1.1, z], length - 0.06, 2.1, turn - Math.PI / 2, trimUv(uv, 512 / 252, (length - 0.06) / 2.1))
    bag.box('black', [x, 1.1, z], 0.06, 2.14, length, turn)
  })
  for (const z of [5, 9.5, 14]) {
    bag.beam('yellow', [87.8, -0.05, z], [87.8, 11, z], 0.14)
    bag.box('yellow', [87.8, 11.1, z], 0.3, 0.2, 0.3)
  }
}

function stairs(bag: ClubBag) {
  const rise = (z: number) => BANK.h * (BANK.toeZ - z) / (BANK.toeZ - BANK.crestZ)
  const [x0, x1, from, to, n] = [84.5, 87.5, -25, -37, 20]
  for (let i = 0; i < n; i++) {
    const z = from + (to - from) * (i + 0.5) / n
    const top = rise(z + (to - from) / n / 2) + 0.2
    bag.box('concrete', [(x0 + x1) / 2, (top + BASE) / 2, z], x1 - x0, top - BASE, (from - to) / n)
  }
  for (const x of [x0 + 0.1, x1 - 0.1]) {
    bag.beam('yellow', [x, rise(from) + 1.1, from], [x, rise(to) + 1.1, to], 0.07)
    for (let k = 0; k <= 5; k++) {
      const z = from + (to - from) * k / 5
      bag.beam('yellow', [x, rise(z), z], [x, rise(z) + 1.1, z], 0.07)
    }
  }
}

/** a goal frame with a back rail, mouth facing -x */
function goal(bag: ClubBag, x: number, z: number, w: number, h: number) {
  const d = h * 0.6
  const [a, b] = [z - w / 2, z + w / 2]
  for (const s of [a, b]) {
    bag.beam('white', [x, 0, s], [x, h, s], 0.09)
    bag.beam('white', [x, h, s], [x + d, 0.05, s], 0.05)
    bag.beam('white', [x, 0.05, s], [x + d, 0.05, s], 0.05)
  }
  bag.beam('white', [x, h, a], [x, h, b], 0.09)
  bag.beam('white', [x + d, 0.05, a], [x + d, 0.05, b], 0.05)
}

export function buildGear(bag: ClubBag) {
  shelters(bag)
  tunnel(bag)
  fence(bag)
  stairs(bag)
  goal(bag, 63, -12, 7.3, 2.44)
  goal(bag, 62, 13, 3, 1.6)
  goal(bag, 66, 18, 3, 1.6)
}
