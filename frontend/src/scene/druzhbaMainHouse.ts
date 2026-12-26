import { CLUBHOUSE, druzhba, ROOF, TUNNEL, WEST_SEATS, YARD } from '../demo/druzhba'
import { rowDepth, rowHeight } from '../stadium/geometry'
import { paint } from './canvasTextures'
import { block, C, type MainPiles, prism, SIDE_STAIRS, v, WEST, WEST_EDGE, westCard, westZ } from './druzhbaMainKit'
import { signFont } from './signFont'

const CABIN_DEPTH = 2.85
const VIP = druzhba.ring.N!.find((deck) => deck.cuts.some(([stand]) => stand === 'VIP'))!.profile!
const LODGE_Y = VIP.h0
const lodgeBack = -63.8
const ROOF_BAYS = 7

function vaults({ roof, soffit, plaster, solid }: MainPiles) {
  const [rear, front] = ROOF.z
  const w = (ROOF.x[1] - ROOF.x[0]) / ROOF_BAYS
  const rise = 0.63
  const shell = 0.31
  const chords = 22
  const top = (u: number, z: number) => {
    const fall = (z - rear) / (front - rear)
    return ROOF.crest - rise - fall * (ROOF.crest - ROOF.under - rise - shell) + rise * (4 * u * (1 - u))
  }
  for (let bay = 0; bay < ROOF_BAYS; bay++) {
    const x = ROOF.x[0] + bay * w
    for (let j = 0; j < chords; j++) {
      const a = j / chords
      const b = (j + 1) / chords
      const at = (u: number, z: number, d = 0) => v(x + w * u, top(u, z) - d, z)
      roof.quad(at(a, front), at(b, front), at(b, rear), at(a, rear), bay % 3 === 1 ? '#3d403f' : C.felt)
      soffit.quad(at(a, rear, shell), at(b, rear, shell), at(b, front, shell), at(a, front, shell), C.soffit)
      plaster.quad(at(a, front, shell), at(b, front, shell), at(b, front), at(a, front), C.white)
      // the back wall is painted up to the arch, yellow and green in turn
      solid.quad(v(x + w * a, 7.34, lodgeBack + 0.03), v(x + w * b, 7.34, lodgeBack + 0.03),
        at(b, lodgeBack + 0.03, shell - 0.05), at(a, lodgeBack + 0.03, shell - 0.05), bay % 2 ? C.yellow : C.paintGreen)
      const rearSeal = rear + 0.11
      plaster.quad(v(x + w * b, 8.05, rearSeal), v(x + w * a, 8.05, rearSeal),
        at(a, rearSeal, 0.06), at(b, rearSeal, 0.06), C.cream)
    }
    solid.beam(v(x, top(0, rear) - 0.12, rear), v(x, top(0, front) - 0.12, front), 0.13, 0.25, C.flashing)
  }
  solid.beam(v(ROOF.x[1], top(1, rear) - 0.12, rear), v(ROOF.x[1], top(1, front) - 0.12, front), 0.13, 0.25, C.flashing)
}

function cabin({ plaster, glass, solid }: MainPiles, x: number, z: number) {
  const base = LODGE_Y + 0.47
  const sill = base + 0.42
  const top = base + 1.66
  const half = 1.48
  const front = z + CABIN_DEPTH
  const perimeter = [[x - half, z], [x + half, z], [x + half, front - 0.38],
    [x + half - 0.38, front], [x - half + 0.38, front], [x - half, front - 0.38]]
  for (let i = 1; i < perimeter.length; i++) {
    const [ax, az] = perimeter[i]
    const [bx, bz] = perimeter[(i + 1) % perimeter.length]
    plaster.quad(v(ax, base, az), v(bx, base, bz), v(bx, sill, bz), v(ax, sill, az), C.white)
    // faces out only: from the seats inside there is nothing in the way
    glass.quad(v(bx, sill, bz), v(ax, sill, az), v(ax, top, az), v(bx, top, bz), C.glass)
    const panes = i === 3 ? 3 : 1
    for (let k = 0; k < panes; k++) {
      const u = k / panes
      const px = ax + (bx - ax) * u
      const pz = az + (bz - az) * u
      solid.beam(v(px, sill, pz), v(px, top, pz), 0.12, 0.12, C.white)
    }
    solid.beam(v(ax, top, az), v(bx, top, bz), 0.14, 0.12, C.white)
  }
  block(plaster, x - half, x + half, base - 0.13, base, z, front - 0.39, C.plinth)
  block(plaster, x - half, x + half, top, top + 0.19, z, front - 0.02, C.white)
}

function rearFacade({ plaster, solid, glass, rearSign }: MainPiles) {
  const [x0, x1] = CLUBHOUSE.x
  const z = CLUBHOUSE.z[0] - 0.056
  const doorstep = 0.03
  block(plaster, x0, x1, -0.49, WEST_EDGE.top - 0.025, z, z + 0.13, C.cream)
  block(plaster, x0, x1, -0.48, -0.22, z - 0.41, z, C.plinth)
  for (const x of [x0 + 2.9, ROOF.x[0] + 2.2, 0, ROOF.x[1] - 2.2, x1 - 2.9]) {
    block(solid, x - 0.65, x + 0.65, doorstep, doorstep + 1.95, z - 0.053, z - 0.005, C.door)
    block(solid, x - 0.69, x + 0.69, doorstep + 1.95, doorstep + 2.03, z - 0.083, z - 0.005, C.white)
    block(solid, x + 0.42, x + 0.49, doorstep + 0.86, doorstep + 1.06, z - 0.083, z - 0.056, C.steel)
    block(plaster, x - 0.78, x + 0.78, -0.3, -0.1, z - 0.52, z - 0.025, C.plinth)
    block(plaster, x - 0.76, x + 0.76, -0.1, doorstep, z - 0.27, z - 0.02, C.concrete)
  }
  for (const x of [x0 + 6, -6.1, 6.1, x1 - 6]) {
    block(glass, x - 1.06, x + 1.06, 1.03, 2.02, z - 0.054, z - 0.008, C.glass)
    block(solid, x - 1.14, x + 1.14, 1, 1.05, z - 0.094, z, C.steel)
  }
  const signWidth = ROOF.x[1] - ROOF.x[0] - 0.7
  const signY = 6.76
  block(solid, -signWidth / 2, signWidth / 2, signY - 1.31, signY + 1.31, z - 0.18, z + 0.08, C.green)
  westCard(rearSign, 0, signY, z - 0.184, signWidth - 0.07, 2.55, -1)
}

export function rearSignTexture(logo: HTMLImageElement | null) {
  return paint(1200, 144, (g) => {
    g.fillStyle = '#184431'
    g.fillRect(0, 0, 1200, 144)
    g.fillStyle = '#e9c438'
    g.fillRect(0, 8, 1200, 4)
    g.fillRect(0, 132, 1200, 4)
    g.textBaseline = 'middle'
    g.fillStyle = '#f1ede0'
    g.font = signFont(700, 76, false, 'tall')
    g.fillText('Добруджа 1919', 160, 76)
    g.textAlign = 'right'
    g.font = signFont(700, 46, false, 'tall')
    g.fillText('Добрич', 1140, 77)
    if (logo) g.drawImage(logo, 39, 23, 98, 98)
  })
}

export function buildHouse(p: MainPiles) {
  const { wall, plaster, solid, glass, crest, roof } = p
  const [x0, x1] = CLUBHOUSE.x
  const [z0, z1] = CLUBHOUSE.z
  const [roofLeft, roofRight] = ROOF.x
  const upper = CLUBHOUSE.upperFront
  const tunnelHalf = TUNNEL.rampWidth / 2
  const front = WEST_EDGE.front + 0.16
  for (const [a, b] of [[x0, TUNNEL.x - tunnelHalf], [TUNNEL.x + tunnelHalf, x1]]) {
    block(plaster, a, b, -0.12, 1.265, z1, front, C.white)
    block(plaster, a, b, 1.265, 1.325, front - 0.24, front + 0.06, C.plinth)
    block(wall, a, b, -0.12, WEST_EDGE.top - 0.08, z0, WEST_EDGE.back, C.plinth)
  }
  block(wall, x0, x1, WEST_EDGE.top - 0.39, WEST_EDGE.top, z0 - 0.17, WEST_EDGE.back - 0.01, C.concrete)
  block(plaster, x0, x1, WEST_EDGE.top - 0.02, 6.43, z0, lodgeBack, C.cream)
  block(plaster, roofLeft + 0.17, roofRight - 0.17, 6.43, 7.9, z0 + 0.09, lodgeBack - 0.025, C.cream)
  // closed ends of the covered terrace, following its steps
  const steps = Array.from({ length: WEST.rows }, (_, r): [number, number][] => {
    const y = rowHeight(WEST, r) - 0.01
    return [[westZ(rowDepth(WEST, r)), y], [westZ(rowDepth(WEST, r + 1)), y]]
  }).flat()
  const end: [number, number][] = [[WEST_EDGE.front, -0.12], ...steps, [WEST_EDGE.back, -0.12]]
  // the terrace runs on over the tunnel, behind its arched roof
  const over = Math.ceil((westZ(WEST.d0) - TUNNEL.z[0]) / WEST.rowDepth)
  prism(wall, [[westZ(rowDepth(WEST, over)), 0], ...steps.slice(over * 2), [WEST_EDGE.back, 0]], TUNNEL.x - tunnelHalf, TUNNEL.x + tunnelHalf, C.concrete)
  prism(wall, end, WEST_SEATS[1][0], WEST_SEATS[1][0] + 0.15, C.concrete)
  prism(wall, end, WEST_SEATS[2][1] - 0.15, WEST_SEATS[2][1], C.concrete)
  for (const x of [x0, roofLeft, roofRight, x1]) {
    block(plaster, x - 0.13, x + 0.13, WEST_EDGE.top, 6.44, lodgeBack, upper, C.white)
  }
  for (const [a, b] of [[x0, roofLeft - 0.14], [roofRight + 0.14, x1]]) {
    block(plaster, a, b, WEST_EDGE.top, 6.05, lodgeBack, upper, C.cream)
    block(roof, a - 0.14, b + 0.14, 6.05, 6.24, z0 - 0.09, upper + 0.15, C.felt)
  }
  for (const x of [roofLeft + 1.5, roofRight - 1.5]) cabin(p, x, upper - 0.17)
  const vipEdge = westZ(VIP.d0)
  block(plaster, roofLeft + 3, roofRight - 3, WEST_EDGE.top - 0.03, LODGE_Y + 0.18, vipEdge + 0.02, vipEdge + 0.18, C.white)
  block(solid, roofLeft + 3, roofRight - 3, LODGE_Y + 0.18, LODGE_Y + 0.25, vipEdge + 0.015, vipEdge + 0.19, C.yellow)
  for (let i = 0; i < 7; i++) {
    const x = -7.5 + i * 2.5
    block(glass, x - 1.17, x + 1.17, 5.95, 7.24, lodgeBack + 0.005, lodgeBack + 0.06, i % 2 ? '#6d7164' : C.glass)
    block(solid, x - 1.23, x + 1.23, 7.24, 7.31, lodgeBack, lodgeBack + 0.11, C.steel)
  }
  // painted panels at the south end of the lodge's front wall
  for (let i = 0; i < 4; i++) {
    const x = roofLeft + 3 + i * 1.1
    block(solid, x, x + 1.1, LODGE_Y - 0.75, LODGE_Y + 0.17, vipEdge + 0.17, vipEdge + 0.2, i % 2 ? C.yellow : C.paintGreen)
  }
  for (const [a, b] of SIDE_STAIRS) {
    const y = WEST_EDGE.top
    const stairEnd = z0 + 2.9
    const count = 26
    const tread = (stairEnd - YARD.rearGateZ) / count
    prism(wall, [[YARD.rearGateZ, -0.47], [stairEnd, -0.47], [stairEnd, y - 0.16], [YARD.rearGateZ, -0.45]], a, b, C.plinth)
    for (let i = 0; i < count; i++) {
      const z = YARD.rearGateZ + i * tread
      const sy = -0.46 + (y + 0.46) * (i + 1) / count
      block(wall, a, b, sy - 0.22, sy, z, z + tread - 0.001, C.concrete)
    }
    block(wall, a, b, -0.42, y - 0.025, stairEnd, WEST_EDGE.lastTread, C.plinth)
    block(solid, a + 0.025, b - 0.025, y - 0.022, y, stairEnd, WEST_EDGE.back, C.shadow)
    block(plaster, a, b, y + 1.64, y + 1.83, z0, WEST_EDGE.back, C.white)
    for (const x of [a, b - 0.13]) {
      block(plaster, x, x + 0.13, y, y + 1.64, z0, WEST_EDGE.back - 0.08, C.cream)
    }
    for (const x of [a + 0.036, b - 0.036]) {
      solid.beam(v(x, 0.41, YARD.rearGateZ), v(x, y + 0.87, stairEnd), 0.044, 0.044, C.steel)
      for (const t of [0, 0.25, 0.5, 0.75, 1]) {
        const z = YARD.rearGateZ + (stairEnd - YARD.rearGateZ) * t
        const h = -0.46 + (y + 0.46) * t
        solid.beam(v(x, h, z), v(x, h + 0.87, z), 0.047, 0.047, C.steel)
      }
    }
  }
  westCard(crest, 0, LODGE_Y - 0.28, vipEdge + 0.195, 0.67, 0.67)
  rearFacade(p)
  vaults(p)
}
