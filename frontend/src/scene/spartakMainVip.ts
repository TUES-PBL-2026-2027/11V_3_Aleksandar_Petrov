import { MAIN, mainWing, spartakVarna, vipTerrace } from '../demo/spartakVarna'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import { fence, type Bag, type V } from './spartakMainKit'

const { shape } = spartakVarna
/** the z of a depth d on Сектор А's side */
export const mainZ = (d: number) => -(shape.b + shape.r0 + d)

const FOOT = -0.2
const FRONT = mainZ(tierFront(vipTerrace))
const FIRST = mainZ(rowDepth(vipTerrace, 0))
const BACK = mainZ(tierBack(vipTerrace))
const TOP = tierTop(vipTerrace)
const WALL = 0.4
/** how far the sloped side walls stand above the steps */
const PROUD = 0.85

/** the outline of a wall that rises beside the officials' steps from the platform to their top */
const rising = (front: number, back: number): [number, number][] => [
  [front, FOOT], [front, vipTerrace.h0 + PROUD], [FIRST, vipTerrace.h0 + PROUD], [BACK, TOP + PROUD], [back, TOP + PROUD], [back, FOOT],
]

function sideWalls(bag: Bag) {
  for (const [x0, x1, inner] of [[MAIN.vipLeft - WALL, MAIN.vipLeft - 0.012, 1], [MAIN.vipRight + 0.012, MAIN.vipRight + WALL, -1]] as const) {
    bag.slab('stucco', rising(FRONT, -56.45), x0, x1)
    bag.slab('pale', [[FRONT + 0.02, FOOT], [FRONT + 0.02, 0.55], [-56.4, 0.55], [-56.4, FOOT]], x0 - 0.015, x1 + 0.015)
    // the white handrail on brackets along the inner top edge
    const x = (inner > 0 ? x1 : x0) + inner * 0.07
    const line: V[] = [[x, vipTerrace.h0 + PROUD + 0.14, FRONT - 0.05], [x, vipTerrace.h0 + PROUD + 0.14, FIRST], [x, TOP + PROUD + 0.14, BACK]]
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]]
      bag.beam('frame', a, b, 0.09)
      for (let k = 0; k < 6; k++) {
        const t = (k + 0.5) / 6
        const y = a[1] + (b[1] - a[1]) * t
        const z = a[2] + (b[2] - a[2]) * t
        bag.beam('frame', [x - inner * 0.14, y - 0.15, z], [x, y - 0.02, z], 0.05)
      }
    }
  }
}

/** the narrow gap between the left wall and the wing: a stair up to the deck */
function gapStair(bag: Bag) {
  const [x0, x1] = [MAIN.wingLeft + 0.02, MAIN.vipLeft - WALL]
  const steps = 18
  for (let i = 0; i < steps; i++) {
    const z = FIRST - i * (FIRST - BACK) / steps
    bag.span('paving', x0, x1, FOOT, 0.2 + (i + 1) * (4.9 - 0.2) / steps, z - (FIRST - BACK) / steps, z)
  }
  bag.span('stucco', x0, x1, FOOT, 4.9, -56.45, BACK)
  fence(bag, 'blue', [[x0, 0.02, FRONT], [x1, 0.02, FRONT]], 1.2, 0.18)
}

/** the players' tunnel: stepped white walls, a sloped cover and the dark way out at track level */
function tunnel(bag: Bag) {
  const [x0, x1] = [MAIN.tunnel[0] + 0.01, MAIN.tunnel[1] - 0.01]
  const [low, high, end] = [2.42, TOP + 0.85, -55.85]
  const wall = (x1 - x0 - 2.1) / 2
  const cover = (z: number) => low + (high - low) * (FRONT - z) / (FRONT - BACK)
  for (const x of [x0, x1 - wall]) bag.slab('stucco', [[FRONT, 0], [FRONT, cover(FRONT) - 0.02], [BACK, cover(BACK) - 0.02], [end, cover(BACK) - 0.02], [end, 0]], x, x + wall)
  bag.quad('tunnel', [[x0, cover(FRONT), FRONT], [x1, cover(FRONT), FRONT], [x1, cover(BACK), BACK], [x0, cover(BACK), BACK]])
  bag.span('stucco', x0, x1, cover(BACK) - 0.08, cover(BACK) - 0.02, end, BACK)
  bag.span('frame', x0, x1, 2.2, low - 0.01, FRONT - 0.25, FRONT)
  bag.span('black', x0 + wall, x1 - wall, 0, 2.2, FRONT - 2.6, FRONT - 2.5)
  bag.span('dark', x0 + wall, x1 - wall, 0, 0.03, FRONT - 2.5, FRONT)
  // a small rail closes the top of the cover
  fence(bag, 'frame', [[x0, cover(BACK), BACK], [x1, cover(BACK), BACK]], 0.55, 0.3)
  for (const x of [x0 + 0.03, x1 - 0.03]) bag.beam('frame', [x, cover(FRONT) + 0.04, FRONT], [x, cover(BACK) + 0.04, BACK], 0.06)
}

/** the blue rail with pale glass that parts the blue rows from the white ones, on both blocks */
function divider(bag: Bag) {
  const row = 6
  const z = mainZ(rowDepth(vipTerrace, row)) - 0.06
  const y = rowHeight(vipTerrace, row)
  const aisle = vipTerrace.aisle!
  for (const [from, to] of [[MAIN.vipLeft, MAIN.tunnel[0]], [MAIN.tunnel[1], MAIN.vipRight]] as const) {
    const [a, b] = [from + aisle, to - aisle]
    bag.span('blueGlass', a, b, y + 0.05, y + 0.72, z - 0.01, z + 0.01)
    bag.span('blue', a, b, y + 0.78, y + 0.84, z - 0.03, z + 0.03)
    for (let i = 0; i <= 5; i++) bag.span('blue', a + i * (b - a) / 5 - 0.025, a + i * (b - a) / 5 + 0.025, y, y + 0.84, z - 0.025, z + 0.025)
  }
}

/** a low railing with wire mesh along the front of the platform */
function platformRail(bag: Bag) {
  const y = vipTerrace.h0
  const z = FRONT - 0.06
  for (const [a, b] of [[MAIN.vipLeft, MAIN.tunnel[0]], [MAIN.tunnel[1], MAIN.vipRight]] as const) {
    fence(bag, 'frame', [[a, y, z], [b, y, z]], 0.95, 0)
    bag.card('mesh', [(a + b) / 2, y + 0.55, z], b - a, 0.8)
  }
}

/** the paved way up to the car park beside the wing, its blue gate and the stone wall under the wing */
function way(bag: Bag) {
  const edge = MAIN.wingRight - 0.32
  const [a, b] = [MAIN.vipRight + WALL, edge]
  bag.quad('paving', [[a, 0.015, FRONT], [b, 0.015, FRONT], [b, 0.015, -45], [a, 0.015, -45]])
  bag.quad('paving', [[a, 0.015, -45], [b, 0.015, -45], [b, 2.01, -56], [a, 2.01, -56]])
  for (const [x0, x1] of [[a, (a + b) / 2 - 0.05], [(a + b) / 2 + 0.05, b]]) {
    fence(bag, 'blue', [[x0, 0.02, FRONT - 0.3], [x1, 0.02, FRONT - 0.3]], 1.8, 0.14)
    bag.beam('blue', [x0, 0.2, FRONT - 0.3], [x1, 1.8, FRONT - 0.3], 0.05)
  }
  const top = tierTop(mainWing) + 0.1
  const front = mainZ(tierFront(mainWing))
  const rise = mainZ(rowDepth(mainWing, 0))
  const back = mainZ(tierBack(mainWing))
  bag.slab('stone', [[front, FOOT], [front, 1.3], [rise, 1.6], [back, top + 0.4], [-57.2, top + 0.4], [-57.2, FOOT]], edge, MAIN.wingRight - 0.012)
  const x = edge + 0.15
  fence(bag, 'black', [[x, 1.3, front], [x, 1.6, rise], [x, top + 0.4, back], [x, top + 0.4, -57.2]], 1, 0.16)
  // mortar courses on the stone face
  for (let y = 0.35; y < 1.3; y += 0.4) bag.span('paving', edge - 0.008, edge, y, y + 0.03, -57.2, front)
  for (let z = -46; z > -57; z -= 0.9) bag.span('paving', edge - 0.008, edge, FOOT, 1.2, z - 0.02, z + 0.02)
}

export function buildVip(bag: Bag) {
  sideWalls(bag)
  gapStair(bag)
  tunnel(bag)
  divider(bag)
  platformRail(bag)
  way(bag)
}
