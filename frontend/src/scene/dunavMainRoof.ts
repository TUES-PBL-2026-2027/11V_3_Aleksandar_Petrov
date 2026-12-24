import { BESIDE, COVERED, ROOF, TIERS } from '../demo/dunav'
import { tierFront } from '../stadium/geometry'
import { block, C, circleHole, FLOOR, type MainPiles, prism, prismHoled, roofUnderAt, v, WEST } from './dunavMainKit'

const FRAMES = 7
const COL_FRONT_Z = -67.0
const COL_BACK_Z = -71.1

/** tapering depth of each dark-blue steel roof rafter: deepest over the front column */
function beamDepth(z: number) {
  if (z >= COL_FRONT_Z) {
    const t = (z - ROOF.z[0]) / (COL_FRONT_Z - ROOF.z[0])
    return 0.36 + (1.16 - 0.36) * Math.max(0, Math.min(1, t))
  }
  const t = (z - COL_FRONT_Z) / (ROOF.z[1] - COL_FRONT_Z)
  return 1.16 + (0.76 - 1.16) * Math.max(0, Math.min(1, t))
}

/** builds the west roof over S-1, its 7 perforated dark-blue steel frames, purlins and front lamps */
function buildWestRoof({ solid, sheetTop, sheetUnder, warm }: MainPiles) {
  const [x0, x1] = ROOF.x
  const [zF, zB] = ROOF.z
  const [yF, yB] = ROOF.under
  const thick = 0.16

  // light grey-white top sheet and dark ribbed underside, separated so they never flicker
  sheetTop.quad(
    v(x0, yF + thick, zF), v(x1, yF + thick, zF),
    v(x1, yB + thick, zB), v(x0, yB + thick, zB),
    undefined, [[x0, zF], [x1, zF], [x1, zB], [x0, zB]],
  )
  sheetUnder.quad(
    v(x0, yF, zF), v(x0, yB, zB),
    v(x1, yB, zB), v(x1, yF, zF),
    undefined, [[x0, zF], [x0, zB], [x1, zB], [x1, zF]],
  )

  // clean pale grey-white drip edge / fascia wrapping all four sides of the roof sheet
  const edgeOutline: [number, number][] = [[zF, yF - 0.04], [zF + 0.14, yF - 0.04], [zF + 0.14, yF + thick + 0.08], [zF, yF + thick + 0.08]]
  prism(solid, edgeOutline, x0 - 0.12, x1 + 0.12, C.roofEdge)
  const backEdge: [number, number][] = [[zB - 0.12, yB - 0.04], [zB, yB - 0.04], [zB, yB + thick + 0.08], [zB - 0.12, yB + thick + 0.08]]
  prism(solid, backEdge, x0 - 0.12, x1 + 0.12, C.roofEdge)
  const sideFascia: [number, number][] = [[zF + 0.14, yF - 0.04], [zB - 0.12, yB - 0.04], [zB - 0.12, yB + thick + 0.08], [zF + 0.14, yF + thick + 0.08]]
  prism(solid, sideFascia, x0 - 0.12, x0, C.roofEdge)
  prism(solid, sideFascia, x1, x1 + 0.12, C.roofEdge)

  // 7 dark-blue perforated steel frames on two columns behind the last row
  const frameXs = Array.from({ length: FRAMES }, (_, i) => x0 + 0.5 + i * (x1 - x0 - 1.0) / (FRAMES - 1))
  const [bzF, bzB] = [zF - 0.25, zB + 0.2]
  const webOutline: [number, number][] = [
    [bzF, roofUnderAt(bzF) - 0.02],
    [COL_FRONT_Z, roofUnderAt(COL_FRONT_Z) - 0.02],
    [bzB, roofUnderAt(bzB) - 0.02],
    [bzB, roofUnderAt(bzB) - beamDepth(bzB)],
    [COL_FRONT_Z, roofUnderAt(COL_FRONT_Z) - beamDepth(COL_FRONT_Z)],
    [bzF, roofUnderAt(bzF) - beamDepth(bzF)],
  ]
  const holes = Array.from({ length: 10 }, (_, k) => {
    const z = bzF - 0.9 - k * 1.36
    const depth = beamDepth(z)
    const cy = roofUnderAt(z) - depth * 0.52
    return circleHole(z, cy, Math.min(0.28, depth * 0.28), 10)
  })

  for (const fx of frameXs) {
    // holed web plate
    prismHoled(solid, webOutline, holes, fx - 0.035, fx + 0.035, C.steelBlue)
    // top & bottom flanges along the tapering beam
    solid.beam(v(fx, roofUnderAt(bzF) - 0.04, bzF), v(fx, roofUnderAt(bzB) - 0.04, bzB), 0.22, 0.05, C.steelBlueDark)
    solid.beam(v(fx, roofUnderAt(bzF) - beamDepth(bzF), bzF), v(fx, roofUnderAt(COL_FRONT_Z) - beamDepth(COL_FRONT_Z), COL_FRONT_Z), 0.22, 0.06, C.steelBlueDark)
    solid.beam(v(fx, roofUnderAt(COL_FRONT_Z) - beamDepth(COL_FRONT_Z), COL_FRONT_Z), v(fx, roofUnderAt(bzB) - beamDepth(bzB), bzB), 0.22, 0.06, C.steelBlueDark)
    // two dark-blue columns behind the last row
    const yFrontTop = roofUnderAt(COL_FRONT_Z) - beamDepth(COL_FRONT_Z) + 0.1
    const yBackTop = roofUnderAt(COL_BACK_Z) - beamDepth(COL_BACK_Z) + 0.1
    block(solid, fx - 0.12, fx + 0.12, WEST.coveredTop - 0.4, yFrontTop, COL_FRONT_Z - 0.12, COL_FRONT_Z + 0.12, C.steelBlue)
    block(solid, fx - 0.12, fx + 0.12, 3.6, yBackTop, COL_BACK_Z - 0.12, COL_BACK_Z + 0.12, C.steelBlue)
  }

  // longitudinal steel purlins + tie beams between the 7 frames
  const purlinZs = [-57.0, -59.1, -61.3, -63.5, -65.7, -68.2, -70.7]
  for (const pz of purlinZs) {
    const py = roofUnderAt(pz) - 0.11
    block(solid, x0 + 0.2, x1 - 0.2, py - 0.07, py + 0.07, pz - 0.06, pz + 0.06, C.steelBlueDark)
  }
  // diagonal wind-bracing rods in both end bays
  for (const [xa, xb] of [[frameXs[0], frameXs[1]], [frameXs[FRAMES - 2], frameXs[FRAMES - 1]]]) {
    for (const [za, zb] of [[-57.0, -61.3], [-61.3, -65.7]]) {
      solid.beam(v(xa, roofUnderAt(za) - 0.16, za), v(xb, roofUnderAt(zb) - 0.16, zb), 0.05, 0.05, C.steelBlueDark)
      solid.beam(v(xb, roofUnderAt(za) - 0.16, za), v(xa, roofUnderAt(zb) - 0.16, zb), 0.05, 0.05, C.steelBlueDark)
    }
  }

  // small sleek white lamp fixtures and speakers hanging along the front third of the roof
  for (let i = 0; i < FRAMES - 1; i++) {
    const mx = (frameXs[i] + frameXs[i + 1]) / 2
    const lz = -58.4
    const ly = roofUnderAt(lz) - 0.28
    block(solid, mx - 0.03, mx + 0.03, ly + 0.06, roofUnderAt(lz) - 0.04, lz - 0.03, lz + 0.03, C.steelBlueDark)
    block(solid, mx - 0.21, mx + 0.21, ly - 0.06, ly + 0.07, lz - 0.14, lz + 0.14, C.lampBox)
    warm.quad(
      v(mx - 0.17, ly - 0.07, lz - 0.1), v(mx + 0.17, ly - 0.07, lz - 0.1),
      v(mx + 0.17, ly - 0.07, lz + 0.1), v(mx - 0.17, ly - 0.07, lz + 0.1), C.lampGlow,
    )
    if (i === 1 || i === 4) {
      const sz = -57.2
      const sy = roofUnderAt(sz) - 0.34
      block(solid, mx - 0.19, mx + 0.19, sy - 0.11, sy + 0.11, sz - 0.13, sz + 0.13, C.lampBox)
    }
  }
}

/** builds the cream press/box building behind S-1, S-1's raised barred front wall, and both flanking stairs/walls */
function buildBehindAndSides({ wall, solid, glass, warm }: MainPiles) {
  const [c0, c1] = COVERED
  const zF = WEST.frontWall
  const zB = WEST.coveredBack
  const yTop = WEST.coveredTop

  // 1. long low cream building behind S-1 (press & boxes), solid down to ground so no void from outside
  const [bx0, bx1] = [c0 + 0.8, c1 - 0.8]
  const [bzFront, bzBack] = [-67.45, -71.35]
  const [byBase, byRoof] = [yTop - 0.04, 7.52]
  block(solid, bx0, bx1, FLOOR, byBase, bzBack, bzFront, C.creamPlinth)
  block(solid, bx0, bx1, byBase, byRoof, bzBack, bzFront, C.cream)
  // flat concrete deck connecting the last row of S-1 to the building & side stairs
  block(wall, c0, c1, yTop - 0.4, yTop, bzBack - 0.1, zB + 0.05, C.concrete)
  // close the back of S-1 terrace down to ground so dusk views from the west see a solid wall
  block(wall, c0, c1, FLOOR, yTop - 0.38, bzBack - 0.1, bzBack + 0.35, C.concreteDark)

  // row of white-framed PVC windows on the pitch-facing cream wall
  const bays = FRAMES - 1
  const bayW = (bx1 - bx0 - 1.2) / bays
  for (let i = 0; i < bays; i++) {
    const xStart = bx0 + 0.6 + i * bayW
    for (let j = 0; j < 2; j++) {
      const wx0 = xStart + 0.25 + j * (bayW / 2 - 0.2)
      const wx1 = wx0 + bayW / 2 - 0.48
      const [wy0, wy1] = [yTop + 0.84, yTop + 1.88]
      // white outer PVC frame + centre mullion + dark window backing + warm interior + semi-transparent glass
      block(solid, wx0 - 0.07, wx1 + 0.07, wy0 - 0.07, wy1 + 0.07, bzFront - 0.02, bzFront + 0.045, C.frameWhite)
      block(solid, (wx0 + wx1) / 2 - 0.035, (wx0 + wx1) / 2 + 0.035, wy0, wy1, bzFront + 0.02, bzFront + 0.09, C.frameWhite)
      solid.quad(v(wx0, wy0, bzFront + 0.055), v(wx1, wy0, bzFront + 0.055), v(wx1, wy1, bzFront + 0.055), v(wx0, wy1, bzFront + 0.055), C.darkVoid)
      if ((i + j) % 2 === 0) {
        warm.quad(v(wx0 + 0.07, wy0 + 0.09, bzFront + 0.062), v(wx1 - 0.07, wy0 + 0.09, bzFront + 0.062), v(wx1 - 0.07, wy1 - 0.12, bzFront + 0.062), v(wx0 + 0.07, wy1 - 0.12, bzFront + 0.062), C.warmDim)
      }
      glass.quad(v(wx0, wy0, bzFront + 0.075), v(wx1, wy0, bzFront + 0.075), v(wx1, wy1, bzFront + 0.075), v(wx0, wy1, bzFront + 0.075))
    }
    // dark recessed rear windows on the outside west facade
    const rx0 = xStart + 1.2
    const rx1 = rx0 + 1.8
    solid.quad(v(rx1, yTop + 1.0, bzBack - 0.015), v(rx0, yTop + 1.0, bzBack - 0.015), v(rx0, yTop + 1.75, bzBack - 0.015), v(rx1, yTop + 1.75, bzBack - 0.015), C.darkVoid)
    glass.quad(v(rx1, yTop + 1.0, bzBack - 0.03), v(rx0, yTop + 1.0, bzBack - 0.03), v(rx0, yTop + 1.75, bzBack - 0.03), v(rx1, yTop + 1.75, bzBack - 0.03))
  }

  // door on the south end of the cream building (x = bx0) + blue railing on the walkway & south landing
  block(solid, bx0 - 0.08, bx0 + 0.02, yTop + 0.02, yTop + 2.08, -69.95, -68.75, C.frameWhite)
  block(solid, bx0 - 0.09, bx0 - 0.06, yTop + 0.08, yTop + 0.98, -69.82, -68.88, C.cream)
  solid.quad(v(bx0 - 0.085, yTop + 1.02, -69.8), v(bx0 - 0.085, yTop + 1.02, -68.9), v(bx0 - 0.085, yTop + 1.94, -68.9), v(bx0 - 0.085, yTop + 1.94, -69.8), C.darkVoid)
  glass.quad(v(bx0 - 0.1, yTop + 1.02, -69.8), v(bx0 - 0.1, yTop + 1.02, -68.9), v(bx0 - 0.1, yTop + 1.94, -68.9), v(bx0 - 0.1, yTop + 1.94, -69.8))
  // blue pipe railing along the walk in front of the press boxes and around south landing
  const railY = yTop + 0.96
  solid.beam(v(c0 + 0.1, railY, zB - 0.08), v(c1 - 0.1, railY, zB - 0.08), 0.05, 0.05, C.railBlue)
  solid.beam(v(c0 + 0.1, yTop + 0.5, zB - 0.08), v(c1 - 0.1, yTop + 0.5, zB - 0.08), 0.035, 0.035, C.railBlue)
  solid.beam(v(c0 + 0.1, railY, zB - 0.08), v(c0 + 0.1, railY, bzBack + 0.15), 0.045, 0.045, C.railBlue)
  for (let x = c0 + 0.2; x <= c1 - 0.1; x += 2.6) {
    block(solid, x - 0.025, x + 0.025, yTop, railY, zB - 0.11, zB - 0.05, C.railBlue)
  }

  // 2. raised front wall of S-1 in white-grey concrete with three barred openings
  const hF = TIERS.covered.fascia
  const zFace = zF + 0.18 // clears Bowl.tsx trim at d = -1.73 (z = -53.17) cleanly with zero flicker
  block(wall, c0, c1, FLOOR, hF + 0.04, zF - 0.04, zFace, C.white)
  block(wall, c0 - 0.04, c1 + 0.04, hF + 0.02, hF + 0.12, zF - 0.08, zFace + 0.04, C.white)
  // low blue handrail along top of S-1 raised front wall
  const frontRailY = hF + 0.88
  solid.beam(v(c0 + 0.1, frontRailY, zFace - 0.06), v(c1 - 0.1, frontRailY, zFace - 0.06), 0.045, 0.045, C.railBlue)
  solid.beam(v(c0 + 0.1, hF + 0.48, zFace - 0.06), v(c1 - 0.1, hF + 0.48, zFace - 0.06), 0.03, 0.03, C.railBlue)
  for (let x = c0 + 0.2; x <= c1 - 0.1; x += 2.6) {
    block(solid, x - 0.022, x + 0.022, hF + 0.1, frontRailY, zFace - 0.08, zFace - 0.04, C.railBlue)
  }
  // three barred openings in the raised S-1 front wall
  const openings = [c0 + 4.0, (c0 + c1) / 2, c1 - 4.0]
  for (const ox of openings) {
    const [ow, oh0, oh1] = [1.15, 0.12, hF - 0.34]
    // dark recessed opening backing + concrete surround lip
    block(solid, ox - ow, ox + ow, oh0, oh1, zFace - 0.01, zFace + 0.02, C.darkVoid)
    block(wall, ox - ow - 0.14, ox + ow + 0.14, oh1, oh1 + 0.12, zFace, zFace + 0.08, C.concrete)
    // dark-blue steel frame + vertical bars
    block(solid, ox - ow, ox + ow, oh1 - 0.06, oh1, zFace + 0.02, zFace + 0.06, C.gateBlue)
    block(solid, ox - ow, ox + ow, oh0, oh0 + 0.06, zFace + 0.02, zFace + 0.06, C.gateBlue)
    for (let bx = ox - ow; bx <= ox + ow + 0.01; bx += (ow * 2) / 10) {
      block(solid, bx - 0.02, bx + 0.02, oh0, oh1, zFace + 0.025, zFace + 0.06, C.gateBlue)
    }
  }

  // 3. sloping concrete side walls & narrow stairs in both gaps between COVERED and BESIDE
  const gaps: [number, number, number][] = [
    [BESIDE[0][1], c0, 1], // south gap: [-17.2, -15.2], S-1 is on +x side
    [c1, BESIDE[1][0], -1], // north gap: [16.6, 18.4], S-1 is on -x side
  ]
  const zRingB = WEST.ringBack
  const yRingTop = TIERS.ring.h0 + (TIERS.ring.rows - 1) * TIERS.ring.rise
  const coveredWall: [number, number][] = [[zFace, FLOOR], [zFace, hF + 0.12], [zB, yTop + 0.38], [bzBack - 0.1, yTop + 0.38], [bzBack - 0.1, FLOOR]]
  const ringWall: [number, number][] = [[zF, FLOOR], [zF, TIERS.ring.h0 + 0.12], [zRingB, yRingTop + 0.32], [bzBack - 0.1, yRingTop + 0.32], [bzBack - 0.1, FLOOR]]

  for (const [gx0, gx1, s1Side] of gaps) {
    const [sx0, sx1] = s1Side > 0 ? [gx0 + 0.28, gx1 - 0.32] : [gx0 + 0.32, gx1 - 0.28]
    // seal S-1 open end and adjacent BESIDE block open end
    if (s1Side > 0) {
      prism(wall, coveredWall, gx1 - 0.32, gx1 + 0.02, C.concreteLight)
      prism(wall, ringWall, gx0 - 0.02, gx0 + 0.28, C.concrete)
    } else {
      prism(wall, coveredWall, gx0 - 0.02, gx0 + 0.32, C.concreteLight)
      prism(wall, ringWall, gx1 - 0.28, gx1 + 0.02, C.concrete)
    }
    // solid sloped stair base + 22 concrete steps climbing from track to top walk
    const steps = 22
    const [sz0, sz1] = [zF - tierFront(TIERS.ring) * 0.0, zB]
    const dz = (sz1 - sz0) / steps
    const dy = (yTop - FLOOR) / steps
    prism(wall, [[sz0, FLOOR], [sz1, yTop], [bzBack - 0.1, yTop], [bzBack - 0.1, FLOOR]], sx0, sx1, C.concreteOld)
    for (let k = 0; k < steps; k++) {
      const zA = sz0 + k * dz
      const zNext = zA + dz
      const yStep = FLOOR + (k + 1) * dy
      block(wall, sx0, sx1, yStep - dy, yStep, zNext, zA, C.concrete)
    }
    // blue pipe handrails up both sides of each narrow stair
    for (const rx of [sx0 + 0.06, sx1 - 0.06]) {
      solid.beam(v(rx, FLOOR + 1.05, sz0), v(rx, yTop + 1.0, sz1), 0.04, 0.04, C.railBlue)
      for (let k = 0; k <= 5; k++) {
        const t = k / 5
        const rz = sz0 + (sz1 - sz0) * t
        const ry = FLOOR + (yTop - FLOOR) * t
        block(solid, rx - 0.02, rx + 0.02, ry, ry + 1.0, rz - 0.02, rz + 0.02, C.railBlue)
      }
    }
  }
}

export function buildRoofAndWest(piles: MainPiles) {
  buildWestRoof(piles)
  buildBehindAndSides(piles)
}
