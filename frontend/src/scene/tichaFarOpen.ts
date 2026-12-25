import { BENDS, mainTerrace, ticha } from '../demo/ticha'
import { pathPoint, tierFront } from '../stadium/geometry'
import { type Bag, FOOT, type Name, type V, uprightCard } from './tichaFarKit'

const { shape } = ticha

const OPEN_X0 = -56.2
const OPEN_X1 = -79.0
const Y_ASPHALT = 0.02
const Y_SAND = 0.024
const Y_PAVING = 0.028

const WALL_Z0 = -28.2
const WALL_Z1 = 22.8
const WALL_H = 1.0
const FENCE_H = 1.1
const STRETCH = 4.3

/** point 6: open end asphalt, lighter paved strip, pale sand in both corners, low white wall + green-white fence at x -79 */
function buildOpenEnd(bag: Bag) {
  // main grey asphalt sheet from behind pitch boards (-56.2) to the lighter west strip (-75.5)
  bag.flat('asphalt', [
    [OPEN_X0, -18.5],
    [OPEN_X0, 20.0],
    [-59.2, 20.2],
    [-63.0, 21.4],
    [-69.0, 22.8],
    [-75.5, 22.8],
    [-75.5, -26.8],
    [-67.5, -24.0],
  ], Y_ASPHALT, 6)

  // lighter paved strip running cleanly along the west wall edge (r0, rS1)
  bag.flat('paving', [
    [-75.5, -26.8],
    [-75.5, 22.8],
    [OPEN_X1, 22.8],
    [OPEN_X1, -28.2],
  ], Y_PAVING, 4)

  // the same paving outside the wall, down to the ground at its far edge
  const [out, z0, z1] = [-85, -36.4, 28.2]
  bag.flat('paving', [[-79, 22.8], [-78.4, 25], [out, z1], [out, z0], [-80, -39], [-74, -32.8], [-75.5, -28.2], [-79, -28.2]], Y_PAVING, 4)
  bag.quad('grass', [[out, Y_PAVING, z0], [out, Y_PAVING, z1], [out - 1.5, FOOT, z1], [out - 1.5, FOOT, z0]])

  // south-west corner pale sand-coloured ground hugging the SW bend front wall (rS1, r0)
  const swFront = pathPoint(shape, 'SW', 0.25, 0)
  const swMid = pathPoint(shape, 'SW', 0.45, 0)
  const swEnd = pathPoint(shape, 'SW', BENDS.farLeft, 0)
  bag.flat('sand', [
    [OPEN_X0, 20.0],
    [OPEN_X0, 39.2],
    [swFront.x, swFront.z],
    [swMid.x, swMid.z],
    [swEnd.x, swEnd.z],
    [-75.5, 22.8],
    [-69.0, 22.8],
    [-63.0, 21.4],
    [-59.2, 20.2],
  ], Y_SAND, 5)

  // north-west corner pale sand-coloured ground hugging NW terrace front near kiosk/pergola (c4, rN1)
  const nw0 = pathPoint(shape, 'NW', 0.85, tierFront(mainTerrace))
  const nw1 = pathPoint(shape, 'NW', BENDS.mainLeft, tierFront(mainTerrace))
  bag.flat('sand', [
    [OPEN_X0, -18.5],
    [-60.8, -18.0],
    [-66.0, -21.2],
    [-74.5, -27.5],
    [nw1.x, nw1.z],
    [nw0.x, nw0.z],
    [OPEN_X0, -40.5],
  ], Y_SAND, 5)

  // low white wall along x = -79 from kiosk side (-28.2) to SW terrace edge (+22.8)
  const wallX = OPEN_X1
  const wallLen = WALL_Z1 - WALL_Z0
  const wallMidZ = (WALL_Z0 + WALL_Z1) / 2
  bag.box('white', [wallX, WALL_H / 2, wallMidZ], 0.26, WALL_H, wallLen)
  bag.box('white', [wallX, WALL_H + 0.02, wallMidZ], 0.3, 0.04, wallLen)

  // green-white welded mesh fence atop the west wall
  const nStretch = Math.max(1, Math.round(wallLen / STRETCH))
  for (let i = 0; i < nStretch; i++) {
    const za = WALL_Z0 + (wallLen * i) / nStretch
    const zb = WALL_Z0 + (wallLen * (i + 1)) / nStretch
    const isGreen = i % 2 === 0
    const frameMat: Name = isGreen ? 'green' : 'white'
    const meshMat: Name = isGreen ? 'meshGreen' : 'meshWhite'
    const span = zb - za
    bag.quad(meshMat, [
      [wallX + 0.02, WALL_H + 0.04, za],
      [wallX + 0.02, WALL_H + 0.04, zb],
      [wallX + 0.02, WALL_H + FENCE_H, zb],
      [wallX + 0.02, WALL_H + FENCE_H, za],
    ], span, FENCE_H - 0.04)
    for (const y of [WALL_H + 0.08, WALL_H + FENCE_H * 0.5, WALL_H + FENCE_H]) {
      bag.beam(frameMat, [wallX + 0.02, y, za], [wallX + 0.02, y, zb], 0.032)
    }
    const posts = Math.max(1, Math.round(span / 2.15))
    for (let k = 0; k <= posts; k++) {
      const zp = za + (span * k) / posts
      bag.tube(frameMat, [wallX + 0.02, WALL_H, zp], [wallX + 0.02, WALL_H + FENCE_H, zp], 0.025, 6)
    }
  }
}

export const SCOREBOARD = { width: 6, height: 2.6 }
/** point 8: digital scoreboard (6 x 2.6 m, bottom edge y 3) on two posts near x 84, z -3 behind the lawn wall */
function buildScoreboard(bag: Bag) {
  const cx = 85.0
  const cz = -3.0
  const { width: w, height: h } = SCOREBOARD
  const bot = 3.0
  const midY = bot + h / 2
  const depth = 0.28
  // slight turn towards pitch centre (0, 0)
  const yaw = Math.atan2(-cx, -cz) + Math.PI / 2
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  const nx = -c
  const nz = s
  const tx = s
  const tz = c

  const at = (u: number, y: number, n: number): V => [cx + tx * u + nx * n, y, cz + tz * u + nz * n]

  // two steel posts seated behind LAWN_WALL (clear of the 2.6 m wall/railing)
  for (const u of [-2.05, 2.05]) {
    bag.tube('darkSteel', at(u, 0, -0.22), at(u, bot + h - 0.15, -0.22), 0.13, 10)
    bag.box('concrete', at(u, 0.1, -0.22), 0.65, 0.2, 0.65, yaw)
  }
  // black scoreboard housing box facing the pitch
  bag.box('darkSteel', [cx, midY, cz], w + 0.26, h + 0.26, depth, yaw + Math.PI / 2)
  // thin back rib linking the two posts
  bag.beam('darkSteel', at(-2.05, bot + 0.4, -0.18), at(2.05, bot + 0.4, -0.18), 0.12)
  bag.beam('darkSteel', at(-2.05, bot + h - 0.4, -0.18), at(2.05, bot + h - 0.4, -0.18), 0.12)

  return uprightCard(at(0, midY, depth / 2 + 0.025), [nx, 0, nz], w, h)
}

/** points 6 and 8: open end ground/wall/fence and visitors' curve digital scoreboard */
export function buildOpenAndScoreboard(bag: Bag) {
  buildOpenEnd(bag)
  return buildScoreboard(bag)
}
