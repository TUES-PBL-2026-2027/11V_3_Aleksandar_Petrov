import { Matrix4, Vector3 } from 'three'
import { MASTS } from '../demo/beroe'
import { beamMatrix } from './band'
import { block, C, GROUND, type MainPiles, v } from './beroeMainKit'

/** transform a local mast point (x right, y up, z towards pitch) into world space */
function mastAt(mx: number, mz: number, rot: number, lx: number, ly: number, lz: number) {
  const [c, s] = [Math.cos(rot), Math.sin(rot)]
  return v(mx + lx * c + lz * s, ly, mz - lx * s + lz * c)
}

/** pointed lozenge-shaped concrete leg fin: widest at 1/3 height, open triangular arch below, sharp point at ~12 m */
function lozengeLeg(wall: MainPiles['wall'], mx: number, mz: number, rot: number, angle: number, g: number) {
  const [ca, sa] = [Math.cos(angle), Math.sin(angle)]
  const [ta, tb] = [-sa, ca]
  const halfT = 0.28
  const p = (r: number, y: number, side: number) => mastAt(mx, mz, rot, r * ca + side * halfT * ta, y, r * sa + side * halfT * tb)

  // bold diamond-lozenge silhouette matching z-west-end.jpg & z-east-end.jpg
  const pts: [number, number][] = [
    [2.15, GROUND],
    [3.35, GROUND],
    [3.3, g + 0.1],
    [3.2, g + 4.3], // widest outer knee at ~1/3 height
    [1.45, g + 12.2], // sharp pointed obelisk tip
    [0.85, g + 11.4],
    [0.78, g + 4.4], // inner knee, creating a tall crisp arch between legs
    [2.1, g + 0.1],
  ]
  const n = pts.length
  const front = pts.map(([r, y]) => p(r, y, 1))
  const back = pts.map(([r, y]) => p(r, y, -1))
  const tris = [[0, 1, 2], [0, 2, 7], [7, 2, 3], [7, 3, 6], [6, 3, 4], [6, 4, 5]]
  for (const [a, b, c] of tris) {
    wall.tri([front[a], front[b], front[c]], undefined, C.concrete)
    wall.tri([back[a], back[c], back[b]], undefined, C.concrete)
  }
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    wall.quad(front[i], front[j], back[j], back[i], C.concreteDark)
  }
}

/** item 7: all four floodlight masts with 4 lozenge concrete legs, tapering lattice tower, 5x11 m 9-row lamp rack */
export function buildMasts({ wall, solid }: MainPiles) {
  const lamps: Matrix4[] = []
  MASTS.feet.forEach(([mx, mz], idx) => {
    const g = MASTS.ground[idx]
    const rot = Math.atan2(-mx, -mz)
    const pt = (lx: number, ly: number, lz: number) => mastAt(mx, mz, rot, lx, ly, lz)

    // four pointed lozenge concrete legs leaning together at 45° corners (open arch beneath)
    for (let k = 0; k < 4; k++) lozengeLeg(wall, mx, mz, rot, (k + 0.5) * Math.PI / 2, g)
    // compact concrete collar tying the upper legs where the steel lattice bolts on
    block(wall, mx - 1.25, mx + 1.25, g + 8.6, g + 11.1, mz - 1.25, mz + 1.25, C.concrete)

    // square tapering steel lattice tower from concrete cap up to lamp rack
    const y0 = g + 11.0
    const y1 = MASTS.lamps - 5.9
    const bays = 16
    const corner = (t: number, i: number) => {
      const half = 1.2 - 0.58 * t
      const y = y0 + (y1 - y0) * t
      return pt([-1, 1, 1, -1][i] * half, y, [-1, -1, 1, 1][i] * half)
    }
    for (let b = 0; b < bays; b++) {
      const [ta, tb] = [b / bays, (b + 1) / bays]
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        solid.beam(corner(ta, i), corner(tb, i), 0.14, 0.14, C.darkSteel)
        solid.beam(corner(ta, i), corner(ta, j), 0.08, 0.08, C.darkSteel)
        solid.beam(corner(ta, i), corner(tb, j), 0.065, 0.065, C.darkSteel)
        solid.beam(corner(ta, j), corner(tb, i), 0.065, 0.065, C.darkSteel)
      }
    }

    // tall narrow lamp rack (~5 m wide, 11 m high, 9 rows of 5 round lamps, middle at MASTS.lamps = 49)
    const rows = 9
    const cols = 5
    const dy = 1.22
    const dx = 1.02
    const rackW = (cols - 1) * dx + 0.9
    const rackH = (rows - 1) * dy + 1.1
    const tilt = 0.22
    const headBase = new Matrix4().makeRotationY(rot).setPosition(mx, MASTS.lamps, mz)
      .multiply(new Matrix4().makeRotationX(tilt))
    const hPt = (lx: number, ly: number, lz: number) => new Vector3(lx, ly, lz).applyMatrix4(headBase)

    for (const sx of [-rackW / 2, -rackW / 6, rackW / 6, rackW / 2]) {
      solid.beam(hPt(sx, -rackH / 2, -0.35), hPt(sx, rackH / 2, -0.35), 0.12, 0.12, C.steel)
    }
    for (let r = 0; r < rows; r++) {
      const ly = (r - (rows - 1) / 2) * dy
      solid.beam(hPt(-rackW / 2, ly - 0.35, -0.35), hPt(rackW / 2, ly - 0.35, -0.35), 0.1, 0.45, C.steel)
      solid.beam(hPt(-rackW / 2, ly, -0.22), hPt(rackW / 2, ly, -0.22), 0.08, 0.08, C.darkSteel)
      for (let c = 0; c < cols; c++) {
        const lx = (c - (cols - 1) / 2) * dx
        const back = hPt(lx, ly, -0.18)
        const face = hPt(lx, ly, 0.24)
        const lens = hPt(lx, ly, 0.34)
        solid.beam(back, face, 0.42, 0.42, C.charcoal)
        lamps.push(beamMatrix(face, lens, 0.44))
      }
    }
    solid.beam(pt(-rackW / 2, y1, -0.3), pt(rackW / 2, y1, -0.3), 0.16, 1.3, C.steel)
    solid.beam(hPt(0, rackH / 2, -0.35), hPt(0, rackH / 2 + 2.8, -0.35), 0.06, 0.06, C.steel)
  })
  return lamps
}
