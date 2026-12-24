import { CylinderGeometry } from 'three'
import { FAR, FOOT, RING, TIERS } from '../demo/hebar'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Bag, V } from './ivayloYardKit'
import { block, DARK, fence, GREEN, range, STEEL, WHITE } from './hebarYardKit'
import { sign, type Sign } from './hebarYardTex'

const OLD = 'concrete|#8f8d86'
const SIDE = 'flat|#8d8b83'
const EARTH = 'land|#8a7a52'
const YELLOW = 'flat|#c9a234'

const { far } = TIERS
const [PLUS, MINUS] = FAR.ends
const WALL_Z = 41.4
const WALK_Y = 0.9
/** the front of the seated rows, their back, the path behind and the foot of the slope */
const FRONT = RING + tierFront(far)
const BACK = RING + tierBack(far)
const PATH = BACK + 3.4
const SLOPE = 66
const TOP = tierTop(far)
/** the highest rows that stop short of both ends, one seat more each, as `topInset` in the spec */
const SLANTED = 5
const SEAT = 0.58
const LOW = TOP - SLANTED * far.rise
const LAST = [MINUS + SLANTED * SEAT, PLUS - SLANTED * SEAT]

function frontage(bag: Bag) {
  const half = far.aisle!
  block(bag, OLD, MINUS, PLUS, -0.04, WALK_Y, WALL_Z, FOOT)
  block(bag, 'flat|#8a8c88', MINUS - 0.02, PLUS + 0.02, -0.04, WALK_Y + 0.04, WALL_Z - 0.1, WALL_Z + 0.12)
  fence(bag, [[MINUS, WALK_Y, WALL_Z], [PLUS, WALK_Y, WALL_Z]], 1.05)
  // four steps up to the seats, the yellow stairs running on down over them
  const depth = (FRONT - FOOT) / 4
  const rise = (far.h0 - WALK_Y) / 4
  const gaps = [...FAR.stairs].sort((a, b) => a - b)
  for (let k = 0; k < 4; k++) {
    const z = FOOT + k * depth
    const y = WALK_Y + (k + 1) * rise
    let from: number = MINUS
    for (const x of gaps) {
      block(bag, OLD, from, x - half, -0.04, y, z, k < 3 ? z + depth : FRONT)
      block(bag, YELLOW, x - half, x + half, -0.04, y, z, k < 3 ? z + depth : FRONT)
      block(bag, YELLOW, x - half, x + half, y - 0.1, y + rise / 2, z + depth / 2, z + depth)
      from = x + half
    }
    block(bag, OLD, from, PLUS, -0.04, y, z, k < 3 ? z + depth : FRONT)
  }
}

/** the closed ends, the path behind the last row and the earth down to the ground */
function body(bag: Bag) {
  for (const [end, inward] of [[MINUS, 1], [PLUS, -1]] as const) {
    const x = end - inward * 0.02
    const side = (z0: number, z1: number, y: number, at = x) => bag.quad(SIDE, [at, -0.04, z0], [at, -0.04, z1], [at, y, z1], [at, y, z0])
    // the ends of the walk and of the four steps
    side(WALL_Z, FOOT, WALK_Y)
    const depth = (FRONT - FOOT) / 4
    for (let k = 0; k < 4; k++) side(FOOT + k * depth, FOOT + (k + 1) * depth, WALK_Y + (k + 1) * (far.h0 - WALK_Y) / 4)
    side(FRONT, RING + rowDepth(far, 0), far.h0)
    // behind each shortened strip of rows, down to the floor of the corner
    for (let c = 1; c < SLANTED; c++) {
      const row = far.rows - SLANTED + c
      const [a, b] = [end + inward * c * SEAT, end + inward * (c + 1) * SEAT]
      const z = RING + rowDepth(far, row) - 0.01
      bag.quad(SIDE, [a, LOW - 0.04, z], [b, LOW - 0.04, z], [b, rowHeight(far, row - 1), z], [a, rowHeight(far, row - 1), z])
    }
    for (let r = 0; r < far.rows; r++) {
      const [z0, z1] = [RING + rowDepth(far, r), RING + rowDepth(far, r + 1)]
      const cut = r - (far.rows - SLANTED)
      // the end wall runs up with every row, hiding the slanted corner behind it
      side(z0, z1, rowHeight(far, r))
      if (cut < 0) continue
      const inner = end + inward * (cut + 1) * SEAT
      bag.quad(SIDE, [inner, LOW, z0], [inner, LOW, z1], [inner, rowHeight(far, r), z1], [inner, rowHeight(far, r), z0])
    }
    // the corner the slanted end leaves open
    const inner = end + inward * SLANTED * SEAT
    const from = RING + rowDepth(far, far.rows - SLANTED)
    bag.quad(OLD, [x, LOW - 0.02, from], [inner, LOW - 0.02, from], [inner, LOW - 0.02, BACK], [x, LOW - 0.02, BACK])
    bag.quad(SIDE, [x, LOW - 0.04, BACK], [inner, LOW - 0.04, BACK], [inner, TOP, BACK], [x, TOP, BACK])
    side(BACK, PATH, TOP)
    bag.quad(SIDE, [x, -0.04, PATH], [x, -0.04, SLOPE], [x, -0.04, SLOPE], [x, TOP, PATH])
    // handrail up the end of the rows
    const rail: V[] = range(0, far.rows - 1, 1).map((r) => [end + inward * 0.1, rowHeight(far, r), RING + rowDepth(far, r) + 0.2])
    fence(bag, rail, 1, { bars: 0, post: 3 })
  }
  bag.quad('concrete|#85827a', [MINUS, TOP, BACK], [PLUS, TOP, BACK], [PLUS, TOP, PATH], [MINUS, TOP, PATH])
  bag.quad(EARTH, [MINUS, TOP, PATH], [PLUS, TOP, PATH], [PLUS, -0.04, SLOPE], [MINUS, -0.04, SLOPE])
  // back wall under the rows, behind the earth
  bag.quad(SIDE, [MINUS, -0.04, BACK + 0.04], [PLUS, -0.04, BACK + 0.04], [PLUS, TOP - 0.02, BACK + 0.04], [MINUS, TOP - 0.02, BACK + 0.04])
  fence(bag, [[MINUS, TOP, PATH - 0.15], [PLUS, TOP, PATH - 0.15]], 1.1, { key: DARK, bars: 0.4, post: 2.5 })
}

/** the panel wall behind the last row, the long board and the flag poles */
function top(bag: Bag) {
  const [y0, y1] = [TOP + 0.45, TOP + 1.6]
  const z = BACK + 0.06
  const [from, to] = LAST
  const count = Math.round((to - from) / 2.9)
  const width = (to - from) / count
  const keys: Sign[] = ['topClub', 'topYear', 'topCity', 'topCrest']
  for (let i = 0; i < count; i++) {
    const x = to - i * width
    sign(bag, keys[i % keys.length], [x - 0.02, y0, z], [x - width + 0.02, y0, z], [x - width + 0.02, y1, z], [x - 0.02, y1, z])
  }
  for (const x of range(from, to, width)) bag.beam(STEEL, [x, TOP, z + 0.09], [x, y1, z + 0.09], 0.08)
  bag.quad(GREEN, [from, y0, z + 0.03], [to, y0, z + 0.03], [to, y1, z + 0.03], [from, y1, z + 0.03])

  const [mid, foot] = [27, TOP + 3]
  const bz = BACK + 0.5
  sign(bag, 'long', [mid + 3.8, foot, bz], [mid - 3.8, foot, bz], [mid - 3.8, foot + 1.1, bz], [mid + 3.8, foot + 1.1, bz])
  block(bag, GREEN, mid - 3.84, mid + 3.84, foot - 0.04, foot + 1.14, bz + 0.02, bz + 0.12)
  for (const x of [mid - 3, mid + 3]) bag.beam(STEEL, [x, TOP, bz + 0.18], [x, foot + 0.6, bz + 0.18], 0.14)

  for (let i = 0; i < 5; i++) {
    const [x, pz] = [1 + i * 2.25, PATH - 0.8]
    bag.add(WHITE, new CylinderGeometry(0.035, 0.06, 7, 8).translate(x, TOP + 3.5, pz))
    if (i % 2 === 0) for (let k = 0; k < 4; k++) {
      const [a, b] = [x + k * 0.3, x + (k + 1) * 0.3]
      const [za, zb] = [pz + Math.sin(k * 1.7) * 0.12, pz + Math.sin((k + 1) * 1.7) * 0.12]
      bag.quad(GREEN, [a, TOP + 5.8 - k * 0.06, za], [b, TOP + 5.74 - k * 0.06, zb], [b, TOP + 6.84 - k * 0.06, zb], [a, TOP + 6.9 - k * 0.06, za])
    }
  }
}

export function buildFar(bag: Bag) {
  frontage(bag)
  body(bag)
  top(bag)
}
