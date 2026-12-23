import { Matrix4, SphereGeometry, Vector3 } from 'three'
import { MAST_TOP, ROOFS } from '../demo/lazur'
import { beamMatrix } from './band'
import { block, card, CELLS, MARK, Pile, STEEL, v, WHITE } from './lazurRoofsKit'

const RUST = '#d9d0c4'
const RED = '#b0392e'
const MASTS = [-64, -32, 0, 32, 64]
const SEAM = '#7f878b'

/** top of each roof sheet at its front and back edge */
const north = { ...ROOFS.north, side: -1, top: [14.55, 13.85] }
const south = { ...ROOFS.south, side: 1, top: [13.05, 11.45] }
type Roof = typeof north
const topAt = (r: Roof, z: number) => r.top[0] + (r.top[1] - r.top[0]) * (z - r.z[0]) / (r.z[1] - r.z[0])
const underAt = (r: Roof, z: number) => r.under[0] + (r.under[1] - r.under[0]) * (z - r.z[0]) / (r.z[1] - r.z[0])

export interface TopParts { solid: Pile; sheet: Pile; signs: Pile }

function plate({ solid, sheet }: TopParts, r: Roof) {
  const [x0, x1] = r.x
  const [zf, zb] = [r.z[0] + r.side * 0.06, r.z[1] - r.side * 0.06]
  sheet.quad(v(x0 + 0.1, r.top[0], zf), v(x1 - 0.1, r.top[0], zf), v(x1 - 0.1, r.top[1], zb), v(x0 + 0.1, r.top[1], zb))
  const [uf, ub] = [r.under[0] + 0.02, r.under[1] + 0.02]
  solid.quad(v(x0 + 0.1, uf, zf), v(x0 + 0.1, ub, zb), v(x1 - 0.1, ub, zb), v(x1 - 0.1, uf, zf), '#a9aca8')
  // purlins and the dark gutters the roof girders make underneath
  for (let k = 1; k < 8; k++) {
    const z = r.z[0] + (r.z[1] - r.z[0]) * k / 8
    block(solid, x0 + 0.3, x1 - 0.3, underAt(r, z) - 0.16, underAt(r, z), z - 0.07, z + 0.07, '#8d9294')
  }
  for (let x = -64; x <= 64; x += 8) {
    solid.beam(v(x, r.under[0] - 0.2, r.z[0] + r.side), v(x, r.under[1] - 0.2, r.z[1] - r.side), 0.3, 0.4, '#9a9e9e')
  }
  // slim sides and back edge
  for (const x of [x0, x1]) solid.quad(v(x, r.under[0], r.z[0]), v(x, r.under[1], r.z[1]), v(x, r.top[1] + 0.12, r.z[1]), v(x, r.top[0] + 0.12, r.z[0]), WHITE)
  solid.quad(v(x0, r.under[1], r.z[1]), v(x1, r.under[1], r.z[1]), v(x1, r.top[1] + 0.12, r.z[1]), v(x0, r.top[1] + 0.12, r.z[1]), WHITE)
  block(solid, x0, x1, r.under[0], r.under[0] + r.fascia, r.z[0] - 0.05, r.z[0] + 0.05, WHITE)
}

function northTop(p: TopParts) {
  const { solid, signs } = p
  plate(p, north)
  card(signs, v(-5, 13.35, -48.9), v(5, 13.35, -48.9), 1.1, MARK)
  const zp = -63.5
  for (let x = -64; x <= 64; x += 8) {
    // the darker joint strip over each girder
    solid.beam(v(x, topAt(north, -49.6) + 0.03, -49.6), v(x, topAt(north, -72.4) + 0.03, -72.4), 0.5, 0.04, SEAM)
    const head = v(x, topAt(north, zp) + 1.6, zp)
    solid.beam(v(x, topAt(north, zp), zp), head, 0.34, 0.34, WHITE)
    for (const z of [-54, -70]) solid.beam(head, v(x, topAt(north, z), z), 0.16, 0.16, WHITE)
  }
  // two dishes, tilted up
  for (const [x, size] of [[-8, 1.6], [8, 2.8]]) {
    const R = size * 0.8
    const cap = new SphereGeometry(R, 20, 4, 0, Math.PI * 2, 0, Math.asin(size / 2 / R)).toNonIndexed()
    cap.translate(0, -R, 0).rotateX(Math.PI).applyMatrix4(new Matrix4().makeRotationX(0.95))
    const y = topAt(north, -54) + size / 2 + 0.3
    cap.translate(x, y, -54)
    const at = cap.getAttribute('position')
    for (let i = 0; i < at.count; i += 3) solid.tri([0, 1, 2].map((k) => new Vector3().fromBufferAttribute(at, i + k)), undefined, '#e4e5e0')
    cap.dispose()
    solid.beam(v(x, topAt(north, -54), -54.4), v(x, y, -54.1), 0.18, 0.18, STEEL)
  }
}

function southTop(p: TopParts) {
  const { solid, signs } = p
  plate(p, south)
  const [x0, x1] = south.x
  // the club's panels round the front, the back and both ends
  const bays = 16
  const step = (x1 - x0) / bays
  for (let i = 0; i < bays; i++) {
    const [a, b] = [x0 + i * step, x0 + (i + 1) * step]
    card(signs, v(b, 11.7, 42.93), v(a, 11.7, 42.93), 1.4, i % CELLS)
    card(signs, v(a, 10.6, 65.07), v(b, 10.6, 65.07), 1, i % CELLS)
  }
  for (const [x, face] of [[x0 - 0.02, -1], [x1 + 0.02, 1]]) {
    for (let i = 0; i < 3; i++) {
      const z = [43 + i * 22 / 3, 43 + (i + 1) * 22 / 3]
      const [a, b] = face > 0 ? [z[1], z[0]] : z
      card(signs, v(x, underAt(south, a), a), v(x, underAt(south, b), b), 1.1, i % CELLS)
    }
  }
  // the lattice truss on top
  const z = 56.5
  const low = topAt(south, z) + 0.15
  const high = low + 2.5
  for (const y of [low, high]) solid.beam(v(x0 + 1, y, z), v(x1 - 1, y, z), 0.22, 0.22, RUST)
  for (let x = -64, i = 0; x < 64; x += 4, i++) {
    solid.beam(v(x, i % 2 ? high : low, z), v(x + 4, i % 2 ? low : high, z), 0.14, 0.14, i % 5 === 2 ? '#a8795c' : RUST)
  }
  for (let x = -64; x <= 64; x += 8) {
    solid.beam(v(x, low, z), v(x, high, z), 0.16, 0.16, RUST)
    for (const end of [44.5, 64]) solid.beam(v(x, high, z), v(x, topAt(south, end), end), 0.09, 0.09, RUST)
  }
}

/** square lattice masts leaning at the pitch, each with a rack of round lamps at MAST_TOP */
function mast({ solid }: TopParts, lamps: Matrix4[], r: Roof, x: number, footZ: number, aerial: boolean) {
  const { side } = r
  const foot = v(x, topAt(r, side * footZ), side * footZ)
  const head = v(x, MAST_TOP.y, side * MAST_TOP.z)
  const banded = side > 0
  const steps = 10
  const corner = (t: number, i: number) => {
    const half = 0.9 - 0.45 * t
    return foot.clone().lerp(head, t).add(v([-1, 1, 1, -1][i] * half, 0, [-1, -1, 1, 1][i] * half))
  }
  for (let k = 0; k < steps; k++) {
    const colour = !banded ? STEEL : k % 2 ? '#e8e2da' : RED
    const [a, b] = [k / steps, (k + 1) / steps]
    for (let i = 0; i < 4; i++) {
      solid.beam(corner(a, i), corner(b, i), 0.14, 0.14, colour)
      solid.beam(corner(a, i), corner(a, (i + 1) % 4), 0.07, 0.07, colour)
      solid.beam(corner(a, i), corner(b, (i + 1) % 4), 0.06, 0.06, colour)
    }
  }
  // the rack: five rows of catwalk and lamps, square to the pitch
  const to = v(-x * 0.3, -MAST_TOP.y, -head.z).normalize()
  const front = -side * 0.75
  for (let row = 0; row < 5; row++) {
    const y = MAST_TOP.y + (row - 2) * 1.2
    block(solid, x - 1.65, x + 1.65, y - 0.52, y - 0.44, head.z - 0.45, head.z + 0.75 * -side, banded ? '#c9c2ba' : STEEL)
    for (let i = 0; i < 5; i++) {
      const at = v(x + (i - 2) * 0.68, y, head.z + front)
      const lens = at.clone().addScaledVector(to, 0.14)
      solid.beam(at.clone().addScaledVector(to, -0.3), at, 0.46, 0.46, '#80878c')
      lamps.push(beamMatrix(at, lens, 0.48))
    }
  }
  for (const dx of [-1.65, -0.55, 0.55, 1.65]) {
    solid.beam(v(x + dx, MAST_TOP.y - 3, head.z), v(x + dx, MAST_TOP.y + 2.9, head.z), 0.09, 0.09, banded ? RED : STEEL)
  }
  // service platform at the foot
  block(solid, x - 1.4, x + 1.4, foot.y + 0.7, foot.y + 0.8, foot.z - 1.4, foot.z + 1.4, STEEL)
  for (const dx of [-1.38, 1.38]) for (const dz of [-1.38, 1.38]) solid.beam(v(x + dx, foot.y, foot.z + dz), v(x + dx, foot.y + 1.8, foot.z + dz), 0.07, 0.07, STEEL)
  for (const dz of [-1.38, 1.38]) solid.beam(v(x - 1.4, foot.y + 1.8, foot.z + dz), v(x + 1.4, foot.y + 1.8, foot.z + dz), 0.06, 0.06, STEEL)
  for (const dx of [-1.38, 1.38]) solid.beam(v(x + dx, foot.y + 1.8, foot.z - 1.4), v(x + dx, foot.y + 1.8, foot.z + 1.4), 0.06, 0.06, STEEL)
  if (aerial) solid.beam(v(x + 1.2, MAST_TOP.y + 2.8, head.z), v(x + 1.2, MAST_TOP.y + 6, head.z), 0.06, 0.06, '#555b60')
}

export function buildTops(p: TopParts) {
  const lamps: Matrix4[] = []
  northTop(p)
  southTop(p)
  for (const x of MASTS) {
    mast(p, lamps, north, x, 59, x === -32 || x === 64)
    mast(p, lamps, south, x, 58.5, x === 0 || x === -64)
  }
  return lamps
}
