import { BoxGeometry, Matrix4 } from 'three'
import { CURVES, TIERS } from '../demo/ivaylo'
import { tierBack, tierTop } from '../stadium/geometry'
import { A, type Bag, CZ, LILAC, type P, PILASTER, polar, PURPLE, R, RING, STEEL, steps, type V, WHITE } from './ivayloYardKit'
import { endFace, GATE } from './ivayloYardStands'
import { shapeOf } from './ivayloYardTrack'
import { startUv } from './ivayloYardTex'

const rad = Math.PI / 180
const BANK = 67.6
const [PALE, RUST, CONC] = ['flat|#cfccdd', 'flat|#8a4a38', 'concrete|#b9b5aa']

/** a panel standing on a bend, its middle at `deg` and radius r */
function onBend(bag: Bag, name: string, deg: number, r: number, y: number, w: number, h: number, depth = 0.08) {
  const [x, z] = polar(deg, r)
  bag.matrix(name, new BoxGeometry(w, h, depth), new Matrix4().makeRotationY(-deg * rad - Math.PI / 2).setPosition(x, y, z))
}
/** dark windows in white frames every `step` metres round a bend */
function ribbon(bag: Bag, from: number, to: number, r: number, y: number, w: number, h: number, step: number, face = -1) {
  const n = Math.floor((to - from) * rad * r / step)
  for (let i = 0; i < n; i++) {
    const deg = from + (to - from) * (i + 0.5) / n
    onBend(bag, `flat|${WHITE}`, deg, r + face * 0.04, y, w, h)
    onBend(bag, 'glass', deg, r + face * 0.1, y, w - 0.16, h - 0.16, 0.04)
  }
}
/** a low building on a bend: walls, windows on its outer side, ends and a sloping sheet roof with ribs */
function block(bag: Bag, name: string, roof: string, from: number, to: number, r0: number, r1: number, y1: number) {
  bag.sweep(name, from, to, [r0, 0], [r0, y1])
  bag.sweep(name, from, to, [r1, 0], [r1, y1])
  bag.sweep(roof, from, to, [r0 - 0.5, y1 + 0.02], [r1 + 0.3, y1 + 1.1])
  for (let y = y1 - 1.8; y > 2; y -= 3.3) ribbon(bag, from + 0.6, to - 0.6, r1, y, 1.3, 1.3, 2.6, 1)
  for (const deg of steps(from, to, 1.6)) {
    const [p, q] = [polar(deg, r0 - 0.5), polar(deg, r1 + 0.3)]
    bag.beam(roof, [p[0], y1 + 0.08, p[1]], [q[0], y1 + 1.16, q[1]], 0.08)
  }
  for (const deg of [from, to]) {
    const [p, q] = [polar(deg, r0), polar(deg, r1)]
    bag.quad(name, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], y1 + 1, q[1]], [p[0], y1, p[1]])
  }
}

/** the four letters painted on the west wall, traced from the photo; 108 units a metre, 250 is the baseline */
const LETTERS: [outline: string, hole?: string][] = [
  ['375,100 320,65 250,44 165,44 95,65 45,105 30,135 42,165 70,188 115,197 118,236 165,247 240,240 310,215 366,182 300,183 250,205 195,213 158,202 143,170 138,132 200,136 235,155 335,155 265,122 205,112 140,120 152,90 190,70 245,64 300,76'],
  ['605,46 970,46 968,62 945,110 922,108 905,70 830,66 830,238 868,250 700,250 746,238 748,66 682,70 662,108 636,108 607,62'],
  ['1180,56 1435,56 1435,70 1400,76 1400,158 1450,168 1555,170 1555,252 1285,254 1330,240 1330,74 1258,74 1236,115 1206,112 1182,70', '1400,178 1462,188 1476,205 1476,236 1400,240'],
  ['1835,74 1900,66 2000,66 2080,82 2130,105 2146,128 2125,158 2075,176 2010,182 1950,166 1915,190 1915,238 1962,252 1790,252 1836,238', '1915,92 1960,84 2000,95 2018,120 2008,146 1975,162 1915,156'],
]

function westWall(bag: Bag) {
  const points = (s: string) => s.split(' ').map((p) => p.split(',').map(Number))
  // the word's middle sits at z = 4.5
  const middle = 180 - Math.asin((4.5 - CZ) / BANK) / rad
  for (const [outline, hole] of LETTERS) {
    const shape = shapeOf(points(outline).map(([x, y]) => [(x - 1088) / 108, (250 - y) / 108]))
    if (hole) shape.holes.push(shapeOf(points(hole).map(([x, y]) => [(x - 1088) / 108, (250 - y) / 108])))
    bag.mapped(`mark|${PURPLE}`, shape, (u, v) => {
      const [x, z] = polar(middle + u / BANK / rad, BANK - 0.09)
      return [x, 7.22 + v, z]
    })
  }
}

function west(bag: Bag) {
  const t = TIERS.west
  const [back, top] = [RING + tierBack(t), tierTop(t) + t.rise]
  // rough grass from the last bench up to the wall, and plain concrete further north
  bag.sweep('land|#75814a', 144, 199, [back, top - 0.05], [BANK, 7])
  bag.sweep(CONC, 199, 242, [back, top - 0.05], [64.5, top - 0.05])
  bag.sweep(CONC, 199, 242, [64.5, top - 0.05], [64.5, 6.4])
  bag.sweep(CONC, 199, 242, [64.5, 6.4], [72, 6.4])
  bag.sweep(CONC, 144, 149, [BANK, 0], [BANK, 9.3])
  bag.sweep(`flat|${WHITE}`, 149, 199, [BANK, 0], [BANK, 9.3])
  bag.sweep(CONC, 199, 242, [72, 0], [72, 6.4])
  bag.sweep('flat|#4a4560', 144, 199, [BANK - 0.25, 9.3], [70.8, 10.5])
  westWall(bag)
  for (const deg of [144, 199]) {
    const [p, q] = [polar(deg, back), polar(deg, BANK)]
    bag.quad(CONC, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 7, q[1]], [p[0], top, p[1]])
  }
  // two galvanised stairs over the bank
  for (const deg of [CURVES.west[1], CURVES.west[2]]) {
    const at = (r: number, y: number, side: number): V => {
      const [x, z] = polar(deg + side * 0.75 / r / rad, r)
      return [x, y, z]
    }
    for (const side of [-1, 1]) {
      bag.beam(`flat|${STEEL}`, at(back, top, side), at(BANK - 0.3, 9.3, side), 0.08, 0.28)
      bag.beam(`flat|${STEEL}`, at(back, top + 1, side), at(BANK - 0.3, 10.3, side), 0.07)
      for (let k = 0; k <= 4; k++) {
        const [r, y] = [back + (BANK - 0.3 - back) * k / 4, top + (9.3 - top) * k / 4]
        bag.beam(`flat|${STEEL}`, at(r, y, side), at(r, y + 1, side), 0.06)
      }
    }
    for (let k = 1; k < 16; k++) {
      const [r, y] = [back + (BANK - 0.3 - back) * k / 16, top + (9.3 - top) * k / 16]
      bag.beam(`flat|${STEEL}`, at(r, y, -1), at(r, y, 1), 0.3, 0.05)
    }
  }
  // the long low white building with its ribbon of square windows
  block(bag, `flat|${WHITE}`, RUST, 199, 242, 72, 82, 9.8)
  ribbon(bag, 200, 241, 72, 8.4, 1.1, 1, 1.6)

  // the sports hall behind the painted wall: two shallow peaks
  const HALL = 'flat|#d6d3e6'
  const [front, rear] = [-111.6, -126]
  const profile: [z: number, y: number][] = [[13, 14.2], [8, 16.2], [2, 15], [-6, 14.6], [-13, 15], [-19, 16.2], [-24, 14.6]]
  for (let i = 1; i < profile.length; i++) {
    const [[z0, y0], [z1, y1]] = [profile[i - 1], profile[i]]
    for (const x of [front, rear]) bag.quad(HALL, [x, 0, z0], [x, 0, z1], [x, y1, z1], [x, y0, z0])
    bag.quad('flat|#8f939e', [front + 0.3, y0 + 0.03, z0], [front + 0.3, y1 + 0.03, z1], [rear - 0.3, y1 + 0.03, z1], [rear - 0.3, y0 + 0.03, z0])
    bag.beam(`flat|${WHITE}`, [front + 0.32, y0, z0], [front + 0.32, y1, z1], 0.1, 0.3)
  }
  for (const [z, y] of [profile[0], profile[profile.length - 1]]) bag.quad(HALL, [front, 0, z], [rear, 0, z], [rear, y, z], [front, y, z])
  const windows = (x: number, from: number, to: number, y: number, face: number) => {
    for (let z = from + 1.2; z < to - 1; z += 2.1) {
      bag.box(`flat|${WHITE}`, [x + face * 0.04, y, z], 0.08, 0.9, 1.7)
      bag.box('glass', [x + face * 0.1, y, z], 0.04, 0.72, 1.5)
    }
  }
  for (const y of [11.4, 13.1]) windows(front, -24, 13, y, 1)
  for (const y of [4, 8, 11.4]) windows(rear, -24, 13, y, -1)
  // the lower part to the south, white roofed
  bag.box(HALL, [(front + rear) / 2, 6.2, 26], front - rear - 0.2, 12.4, 26)
  bag.box('flat|#e2e2e4', [(front + rear) / 2, 12.55, 26], front - rear + 0.3, 0.3, 26)
  windows(front - 0.1, 13, 39, 11.2, 1)
  windows(rear + 0.1, 13, 39, 6, -1)
  // the roof strip closes against the hall
  bag.flat('flat|#4a4560', [...steps(168, 192).map((d): P => polar(d, 70.8)), [front, CZ + 70.8 * Math.sin(192 * rad)], [front, CZ + 70.8 * Math.sin(168 * rad)]], 10.49)

  // bare earth up to a grey wall where there is no stand, south-west
  const line = (deg: number): P => {
    const [dx, dz, px, pz] = [Math.cos(deg * rad), Math.sin(deg * rad), -101, 32]
    const [ex, ez] = [27, 14.5]
    const r = ((px + A) * ez - (pz - CZ) * ex) / (dx * ez - dz * ex)
    return [-A + r * dx, CZ + r * dz]
  }
  const list = steps(124.5, 144)
  for (let i = 1; i < list.length; i++) {
    const [a, b, c, d] = [polar(list[i - 1], R), polar(list[i], R), line(list[i]), line(list[i - 1])]
    bag.quad('land|#8d8262', [a[0], 1.25, a[1]], [b[0], 1.25, b[1]], [c[0], 4.4, c[1]], [d[0], 4.4, d[1]])
  }
  bag.wall(CONC, list.map(line), 0, 5.4)
  for (const deg of [124.5, 144]) {
    const [p, q] = [polar(deg, R), line(deg)]
    bag.quad(CONC, [p[0], 0, p[1]], [q[0], 0, q[1]], [q[0], 4.4, q[1]], [p[0], 1.25, p[1]])
  }
}

function east(bag: Bag) {
  const ne = TIERS.northEast
  const top = tierTop(ne) + ne.rise
  // the curved row of cafés, one storey with a balcony over the terrace
  block(bag, `flat|${WHITE}`, 'flat|#9a9ea6', -50, -10, 65, 80, 11.2)
  bag.sweep(CONC, -50.7, -4.3, [RING + tierBack(ne), top - 0.02], [65, top - 0.02])
  onBend(bag, 'flat|#2fa6a8', -30, 64.9, 9.3, 9, 3, 0.1)
  {
    const y = 7.75
    bag.sweep(`flat|${WHITE}`, -48, -12, [63.8, y], [65, y])
    bag.sweep(`flat|${STEEL}`, -48, -12, [63.8, y + 0.95], [63.8, y + 1.02])
    for (const deg of steps(-48, -12, 0.45)) onBend(bag, `flat|${STEEL}`, deg, 63.8, y + 0.5, 0.05, 1, 0.05)
    ribbon(bag, -49, -35, 64.9, y + 1.5, 1.8, 1.7, 2.3)
    ribbon(bag, -34, -26, 64.75, y + 1.5, 1.6, 1.7, 1.9)
    ribbon(bag, -25, -11, 64.9, y + 1.5, 1.8, 1.7, 2.3)
    for (let deg = -46; deg < -12; deg += 5.3) onBend(bag, 'flat|#c4c6c8', deg, 64.5, y - 0.45, 1, 0.65, 0.5)
  }
  {
    const [x, z] = polar(-30, 63.6)
    const turn = 30 * rad - Math.PI / 2
    const [ux, uz] = [Math.cos(turn) * 2.2, -Math.sin(turn) * 2.2]
    const [u0, v0, u1, v1] = startUv()
    bag.quad('panel', [x - ux, 10.4, z - uz], [x + ux, 10.4, z + uz], [x + ux, 11.39, z + uz], [x - ux, 11.39, z - uz], [u0, v0, u1, v1])
  }
  // the low rusty roofed building towards the main stand
  block(bag, `flat|${WHITE}`, RUST, -62, -50, 68, 80, 9)
  ribbon(bag, -61, -51, 68, 7.6, 1.2, 1, 1.9)
  // the tall narrow building with the arched glass front, on posts over the gate
  const [x0, x1, z0, z1, floor, spring] = [96, 111, -7, 5.5, 4.4, 11.8]
  const [mid, half] = [(z0 + z1) / 2, (z1 - z0) / 2]
  bag.box(PALE, [(x0 + x1) / 2, (floor + spring) / 2, mid], x1 - x0, spring - floor, z1 - z0)
  for (const x of [x0 + 0.4, x1 - 0.4]) for (const z of [z0 + 0.4, z1 - 0.4]) bag.box(`flat|${LILAC}`, [x, floor / 2, z], 0.8, floor, 0.8)
  const arc = (r: number, a: number): [number, number] => [mid - r * Math.cos(a), spring + r * 0.5 * Math.sin(a)]
  for (let i = 0; i < 16; i++) {
    const [p, q] = [arc(half, Math.PI * i / 16), arc(half, Math.PI * (i + 1) / 16)]
    bag.quad('flat|#9a9ea6', [x0 - 0.4, p[1], p[0]], [x1 + 0.4, p[1], p[0]], [x1 + 0.4, q[1], q[0]], [x0 - 0.4, q[1], q[0]])
    for (const x of [x0, x1]) bag.quad(PALE, [x, spring, p[0]], [x, spring, q[0]], [x, q[1], q[0]], [x, p[1], p[0]])
    bag.beam(`flat|${PILASTER}`, [x0 - 0.45, p[1], p[0]], [x0 - 0.45, q[1], q[0]], 0.2, 0.4)
  }
  for (const [x, face] of [[x0, -1], [x1, 1]]) {
    bag.box('glass', [x + face * 0.05, 9.2, mid], 0.08, 8, 6.4)
    bag.quad('glass', [x + face * 0.09, 13.2, mid - 3.2], [x + face * 0.09, 13.2, mid + 3.2], [x + face * 0.09, 14.4, mid + 1.2], [x + face * 0.09, 14.4, mid - 1.2])
    for (let z = mid - 3.2; z <= mid + 3.21; z += 1.6) bag.box(`flat|${WHITE}`, [x + face * 0.14, 9.2, z], 0.08, 8, 0.12)
    for (let y = 5.2; y <= 13.2; y += 1.6) bag.box(`flat|${WHITE}`, [x + face * 0.14, y, mid], 0.08, 0.12, 6.5)
    for (const z of [z0 + 1.2, z1 - 1.2]) for (const y of [6.2, 8.6, 11]) bag.box('glass', [x + face * 0.06, y, z], 0.08, 1.4, 1.3)
  }
  // passage walls, gate and the wall between the cafés and the arch
  const gx = A + R - 0.15
  for (let z = CZ + R * Math.sin(GATE[0] * rad) + 0.2; z < CZ + R * Math.sin(GATE[1] * rad); z += 0.22) bag.box(`flat|${PURPLE}`, [gx + 0.1, 1.5, z], 0.05, 3, 0.05)
  for (const y of [0.25, 2.9]) bag.box(`flat|${PURPLE}`, [gx + 0.1, y, mid + 1], 0.08, 0.1, 9.4)
  for (const deg of GATE) {
    const [p, q] = [polar(deg, R - 0.1), polar(deg, deg < 0 ? 65 : 57.5)]
    bag.wall(CONC, [p, [p[0] + 1, p[1]]], 0, 2.6)
    bag.wall(`flat|${LILAC}`, [p, q], 0, deg < 0 ? top + 0.3 : 4.3)
  }
  block(bag, PALE, 'flat|#9a9ea6', -10, -4.5, 65, 75, 9)
  // the lower lilac block south of the arch
  bag.box(`flat|${LILAC}`, [102.5, 5, 10.75], 13, 10, 10.4)
  bag.box('flat|#9a9ea6', [102.5, 10.15, 10.75], 13.4, 0.3, 10.8)
  for (const [x, face] of [[96, -1], [109, 1]]) for (const z of [7.6, 10.75, 13.9]) for (const y of [3, 7.4]) {
    bag.box(`flat|${WHITE}`, [x + face * 0.03, y, z], 0.06, 1.5, 2)
    bag.box('glass', [x + face * 0.08, y, z], 0.04, 1.3, 1.8)
  }

  // the plain wall over the south-east terrace
  const se = TIERS.southEast
  const [r, high] = [RING + tierBack(se) + 0.1, tierTop(se) + 2.2]
  const [from, to] = [CURVES.southEast[0], CURVES.southEast[2]]
  for (const radius of [r, r + 0.3]) bag.sweep(`flat|${LILAC}`, from, to, [radius, 0], [radius, high])
  bag.sweep(`flat|${WHITE}`, from, to, [r - 0.05, high], [r + 0.35, high])
  for (const deg of [from, to]) {
    const [p, q] = [polar(deg, r), polar(deg, r + 0.3)]
    bag.wall(`flat|${LILAC}`, [p, q], 0, high)
  }
  bag.sweep('land|#cdc8ba', from, to, [r + 0.4, 0.02], [r + 4.4, 0.02])
  endFace(bag, se, from)
}

export function buildSides(bag: Bag) {
  west(bag)
  east(bag)
}
