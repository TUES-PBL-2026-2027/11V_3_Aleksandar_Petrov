import { type BufferGeometry, Matrix4 } from 'three'
import { MASTS, MAST_HEIGHT } from './huvepharmaShared'
import { type Kit, type Point, beam, box, disc, facing, quad } from './huvepharmaGroundsKit'
import { SIGN_UV } from './huvepharmaGroundsTextures'

const MAST = { foot: 1.1, base: 1, top: 0.45, rounds: [9, 17], deck: 30.5 }
const HEAD = { y: 34, bars: 5, pitch: 1.25, width: 4.6, lamps: 6, forward: 1.25, lamp: 0.62 }
const radius = (y: number) => (MAST.base - ((MAST.base - MAST.top) * (y - MAST.foot)) / (MAST_HEIGHT + 0.6 - MAST.foot)) / 2

function mast(kit: Kit, x: number, z: number) {
  const f = facing(x, z)
  const top = MAST_HEIGHT + 0.6
  kit.mast.push(box(f, [0, (MAST.foot + top) / 2, 0], [MAST.base, top - MAST.foot, MAST.base]))
  kit.concrete.push(box(f, [0, MAST.foot / 2 - 0.03, 0], [2.2, MAST.foot + 0.06, 2.2]))
  for (let k = 0; k < 4; k++) {
    const turn = (k * Math.PI) / 2
    kit.chamfer.push(box(f, [1.6 * Math.sin(turn), 0.4, 1.6 * Math.cos(turn)], [1.15, 0.9, 1.15], 0, turn))
  }
  kit.galv.push(disc(f, [0, MAST.foot + 0.05, 0], 1.3, 0.1))

  // the ladder up the back, following the taper, with a safety rail in front of its middle
  const back = (y: number, out: number) => -(radius(y) + out)
  const [from, to] = [MAST.foot, MAST.deck]
  for (const side of [-0.22, 0.22]) kit.rails.push(beam(f, [side, from, back(from, 0.22)], [side, to + 1.1, back(to, 0.22)], 0.05))
  kit.rails.push(beam(f, [0, from, back(from, 0.34)], [0, to + 1.1, back(to, 0.34)], 0.035))
  for (let y = from + 0.3; y < to; y += 0.35) kit.galv.push(box(f, [0, y, back(y, 0.22)], [0.44, 0.03, 0.03]))
  for (let y = from + 1; y < to; y += 2.5) {
    kit.galv.push(box(f, [0, y, back(y, 0.11)], [0.08, 0.06, 0.24]))
    kit.galv.push(box(f, [0, y, back(y, 0.28)], [0.04, 0.04, 0.14]))
  }

  for (const y of MAST.rounds) {
    kit.grate.push(disc(f, [0, y, 0], 2, 0.08))
    const ring = Array.from({ length: 11 }, (_, k): Point => {
      // open at the back, where the ladder comes through
      const a = Math.PI + 0.45 + (k / 10) * (Math.PI * 2 - 0.9)
      return [0.96 * Math.sin(a), y, 0.96 * Math.cos(a)]
    })
    ring.forEach(([px, , pz], k) => {
      kit.rails.push(beam(f, [px, y, pz], [px, y + 1.05, pz], 0.04))
      if (!k) return
      const [qx, , qz] = ring[k - 1]
      for (const h of [0.55, 1.05]) kit.rails.push(beam(f, [qx, y + h, qz], [px, y + h, pz], 0.04))
    })
  }

  const [w, d, deck] = [1.7, 1.05, MAST.deck]
  kit.steel.push(box(f, [0, deck, 0.05], [w * 2, 0.1, d * 2]))
  const corners: Point[] = [[-w, deck, d], [w, deck, d], [w, deck, -d], [-w, deck, -d]]
  corners.forEach(([ax, , az], k) => {
    const [bx, , bz] = corners[(k + 1) % 4]
    for (let i = 0; i < 3; i++) {
      const [px, pz] = [ax + ((bx - ax) * i) / 3, az + ((bz - az) * i) / 3]
      kit.rails.push(beam(f, [px, deck, pz], [px, deck + 1.05, pz], 0.045))
    }
    for (const h of [0.55, 1.05]) kit.rails.push(beam(f, [ax, deck + h, az], [bx, deck + h, bz], 0.045))
    kit.galv.push(beam(f, [ax * 0.95, deck, az * 0.95], [0, deck - 1.3, 0], 0.08))
  })

  // the lamp frame, leaning so the lamps look down at the pitch
  const tilt = Math.atan2(MAST_HEIGHT - 2, Math.hypot(x, z))
  const head = f.clone()
    .multiply(new Matrix4().makeTranslation(0, HEAD.y, HEAD.forward))
    .multiply(new Matrix4().makeRotationX(tilt))
  const half = ((HEAD.bars - 1) * HEAD.pitch) / 2
  for (const side of [-1.55, 0, 1.55]) kit.galv.push(box(head, [side, 0, -0.04], [0.09, half * 2 + 0.2, 0.09]))
  for (let row = 0; row < HEAD.bars; row++) {
    const y = -half + row * HEAD.pitch
    kit.galv.push(box(head, [0, y, 0], [HEAD.width, 0.1, 0.1]))
    // a strut back to the post, level in the world
    const [cos, sin] = [Math.cos(tilt), Math.sin(tilt)]
    const reach = HEAD.forward + y * sin
    kit.galv.push(beam(f, [0, HEAD.y + y * cos, 0], [0, HEAD.y + y * cos, reach], 0.08))
    for (let i = 0; i < HEAD.lamps; i++) {
      const px = ((i + 0.5) / HEAD.lamps - 0.5) * HEAD.width
      kit.housing.push(box(head, [px, y, 0.2], [HEAD.lamp * 0.7, HEAD.lamp * 0.7, 0.3]))
      kit.housing.push(box(head, [px, y, 0.39], [HEAD.lamp, HEAD.lamp, 0.14]))
      kit.lens.push(box(head, [px, y, 0.47], [HEAD.lamp * 0.82, HEAD.lamp * 0.82, 0.03]))
    }
  }
}

const SCREENS = [{ x: 69, z: -48 }, { x: -68, z: 45 }]
export const SCREEN_SIZE = { w: 9.6, h: 5.4, frame: 0.5, bottom: 4.6 }

/** a video screen on two legs; returns its picture */
function screen(kit: Kit, x: number, z: number) {
  const f = facing(x, z)
  const { w, h, frame, bottom } = SCREEN_SIZE
  const [outer, mid] = [w + frame * 2, bottom + frame + h / 2]
  for (const side of [-1, 1]) {
    kit.dark.push(box(f, [0, mid + side * (h + frame) / 2, 0], [outer, frame, 0.34]))
    kit.dark.push(box(f, [side * (w + frame) / 2, mid, 0], [frame, h, 0.34]))
    kit.steel.push(box(f, [side * 3, (bottom + 0.2) / 2, -0.55], [0.45, bottom + 0.2, 0.45]))
    kit.concrete.push(box(f, [side * 3, 0.12, -0.55], [1.1, 0.3, 1.1]))
  }
  kit.steel.push(beam(f, [-3, 0.5, -0.55], [3, bottom - 0.2, -0.55], 0.14))
  kit.steel.push(beam(f, [3, 0.5, -0.55], [-3, bottom - 0.2, -0.56], 0.14))
  // the closed back and its ribs
  kit.steel.push(box(f, [0, mid, -0.55], [outer - 0.24, h + frame * 2 - 0.24, 0.76]))
  for (let px = -4.5; px <= 4.5; px += 1.5) kit.dark.push(box(f, [px, mid, -0.97], [0.12, h + 0.6, 0.09]))
  return quad(f, [0, mid, -0.11], w, h)
}

const BOARD = { x: 64, z: 45, w: 7.5, h: 3.6, bottom: 4.2 }

/** the board on one thick leg in the E corner; returns its picture */
function adBoard(kit: Kit) {
  const { x, z, w, h, bottom } = BOARD
  const f = facing(x, z)
  kit.dark.push(box(f, [0, bottom + h / 2, 0], [w, h, 0.36]))
  kit.steel.push(box(f, [0, (bottom + 0.8) / 2, -0.55], [0.75, bottom + 0.8, 0.75]))
  kit.concrete.push(box(f, [0, 0.15, -0.55], [1.5, 0.36, 1.5]))
  return quad(f, [0, bottom + h / 2, 0.2], w - 0.24, h - 0.24, SIGN_UV.board)
}

export function buildTall(kit: Kit) {
  for (const { x, z } of MASTS) mast(kit, x, z)
  const screens: BufferGeometry[] = SCREENS.map(({ x, z }) => screen(kit, x, z))
  return { screens, board: adBoard(kit) }
}
