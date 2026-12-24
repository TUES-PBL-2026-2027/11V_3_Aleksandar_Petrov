import { CABIN, MAIN, RAMP, SIDE_STAIRS, TIERS } from '../demo/arda'
import { rowDepth, rowHeight, tierBack, tierFront } from '../stadium/geometry'
import { a3At, block, C, FACADE, FLOOR, MAIN_Y, MAIN_Z, type MainPiles, prism, railRun, v, westZ } from './ardaMainKit'

/** builds a wide yellow stair following a tier profile for `rows` rows, with solid concrete underneath */
function yellowStair(
  { wall, solid }: MainPiles,
  x0: number,
  x1: number,
  tier: typeof TIERS.ring,
  rows: number,
  midRail: boolean,
) {
  const zFront = westZ(tierFront(tier))
  const zRow0 = westZ(0)
  const zTop = westZ(rowDepth(tier, rows))
  const y0 = tier.h0
  const yTop = rowHeight(tier, rows)

  // continuous front wall & apron walkway so no void shows
  block(wall, x0 - 0.04, x1 + 0.04, FLOOR, y0, zFront - 0.28, zFront + 0.02, C.concrete)
  block(wall, x0 - 0.04, x1 + 0.04, FLOOR, y0, zRow0, zFront - 0.24, C.concreteLight)
  // solid sloped concrete base under the stair down to ground
  prism(wall, [[zRow0, FLOOR], [zTop, FLOOR], [zTop, yTop], [zRow0, y0]], x0, x1, C.concreteDark)

  // yellow terrace steps: bright yellow treads and slightly darker golden risers so every step reads cleanly
  const dz = (zTop - zRow0) / rows
  const dy = (yTop - y0) / rows
  for (let k = 0; k < rows; k++) {
    const zA = zRow0 + k * dz
    const zB = zA + dz
    const yA = y0 + k * dy
    const yB = yA + dy
    solid.quad(v(x0 + 0.02, yB + 0.015, zA), v(x1 - 0.02, yB + 0.015, zA), v(x1 - 0.02, yB + 0.015, zB), v(x0 + 0.02, yB + 0.015, zB), C.yellow)
    solid.quad(v(x0 + 0.02, yA, zA + 0.008), v(x1 - 0.02, yA, zA + 0.008), v(x1 - 0.02, yB + 0.015, zA + 0.008), v(x0 + 0.02, yB + 0.015, zA + 0.008), C.yellowRiser)
  }

  if (midRail) {
    const xm = (x0 + x1) / 2
    railRun(solid, v(xm, y0, zRow0), v(xm, yTop, zTop), 0.94, C.railGrey, 1.8)
  }
}

/** plain white portable site container with recessed dark door/window trim */
function whiteContainer({ solid, glass }: MainPiles, x0: number, x1: number, y0: number, z0: number, z1: number, h = 2.55) {
  block(solid, x0, x1, y0, y0 + h, z0, z1, C.white)
  block(solid, x0 - 0.04, x1 + 0.04, y0 + h - 0.14, y0 + h + 0.04, z0 - 0.04, z1 + 0.04, C.whiteSoft)
  block(solid, x0 - 0.03, x1 + 0.03, y0, y0 + 0.12, z0 - 0.03, z1 + 0.03, C.steelGrey)
  const xm = (x0 + x1) / 2
  const zm = (z0 + z1) / 2
  if (x1 - x0 > z1 - z0) {
    block(solid, xm - 1.4, xm - 0.2, y0 + 1.05, y0 + 2.0, z0 - 0.03, z0 + 0.02, C.cabinDark)
    glass.quad(v(xm - 0.2, y0 + 1.05, z0 - 0.04), v(xm - 1.4, y0 + 1.05, z0 - 0.04), v(xm - 1.4, y0 + 2.0, z0 - 0.04), v(xm - 0.2, y0 + 2.0, z0 - 0.04))
    block(solid, xm + 0.8, xm + 1.7, y0 + 0.12, y0 + 2.1, z0 - 0.03, z0 + 0.02, C.whiteSoft)
  } else {
    block(solid, x0 - 0.03, x0 + 0.02, y0 + 1.05, y0 + 2.0, zm - 0.7, zm + 0.7, C.cabinDark)
    glass.quad(v(x0 - 0.04, y0 + 1.05, zm - 0.7), v(x0 - 0.04, y0 + 1.05, zm + 0.7), v(x0 - 0.04, y0 + 2.0, zm + 0.7), v(x0 - 0.04, y0 + 2.0, zm - 0.7))
  }
}

/** item 4: main stand end walls, wide yellow stairs, landings, containers, car-park stairs, closing A-8 and A-3 */
export function buildSides(piles: MainPiles) {
  const { wall, solid } = piles
  const zFront = MAIN_Z.frontWall // -53.2
  const zRow0 = MAIN_Z.row0 // -55.6
  const zRingB = MAIN_Z.ringBack // -65.22
  const zMainB = MAIN_Z.mainBack // -68.18
  const yLand = MAIN_Y.landing // 4.52
  const zLandTop = westZ(rowDepth(TIERS.ring, SIDE_STAIRS.rows)) // -62.26

  // 1. south stepped wall of main stand (x = MAIN.from = -17.0)
  const mainSouthWall: [number, number][] = [
    [zFront, FLOOR],
    [zMainB - 0.2, FLOOR],
    [zMainB - 0.2, MAIN_Y.mainTop + 0.65],
    [zRow0, MAIN_Y.frontWall + 0.5],
    [zFront, MAIN_Y.frontWall + 0.14],
  ]
  prism(wall, mainSouthWall, SIDE_STAIRS.south[1], MAIN.from + 0.04, C.concrete)
  railRun(solid, v(MAIN.from - 0.14, MAIN_Y.frontWall + 0.5, zRow0), v(MAIN.from - 0.14, MAIN_Y.mainTop + 0.65, zMainB), 0.75, C.railGrey, 2.2)

  // 2. close north end of block A-8 (x = -22.2) and build SIDE_STAIRS.south ([-22.2, -17.3])
  const ringEndWall: [number, number][] = [
    [zFront, FLOOR],
    [zRingB, FLOOR],
    [zRingB, MAIN_Y.ringTop + 0.16],
    [zRow0, TIERS.ring.h0 + 0.12],
    [zFront, TIERS.ring.h0 + 0.04],
  ]
  prism(wall, ringEndWall, SIDE_STAIRS.south[0] - 0.24, SIDE_STAIRS.south[0] + 0.04, C.concrete)
  yellowStair(piles, SIDE_STAIRS.south[0], SIDE_STAIRS.south[1], TIERS.ring, SIDE_STAIRS.rows, true)

  // south paved landing (y = 4.52) back to z = -78 + solid retaining base down to y = 0
  const [slX0, slX1] = [-26.8, SIDE_STAIRS.south[1]]
  block(wall, slX0, slX1, FLOOR, yLand, FACADE.z, zLandTop, C.concreteStep)
  block(wall, slX0, SIDE_STAIRS.south[0] + 0.04, yLand, MAIN_Y.ringTop + 0.1, zRingB - 0.25, zRingB + 0.06, C.concreteDark)
  railRun(solid, v(slX0 + 0.12, yLand, FACADE.z + 0.12), v(FACADE.x0 - 0.06, yLand, FACADE.z + 0.12), 1.05, C.railGrey, 1.8)
  railRun(solid, v(slX0 + 0.12, yLand, FACADE.z + 0.12), v(slX0 + 0.12, yLand, zRingB), 1.05, C.railGrey, 1.8)
  whiteContainer(piles, -26.2, -20.2, yLand, -73.4, -70.4, 2.55)

  // south folded exterior staircase down from landing (y = 4.52, z = -78) to car park (y = 0)
  const yMid = yLand * 0.5
  block(wall, -21.2, -19.2, yLand - 0.34, yLand, -80.4, FACADE.z + 0.06, C.concreteLight)
  block(solid, -21.1, -20.7, FLOOR, yLand - 0.3, -80.2, -79.8, C.cabinGrey)
  for (let k = 0; k < 10; k++) {
    const t0 = k / 10
    const t1 = (k + 1) / 10
    const xa = -20.8 - 5.6 * t0
    const xb = -20.8 - 5.6 * t1
    const ya = yLand - (yLand - yMid) * t0
    const yb = yLand - (yLand - yMid) * t1
    block(wall, xb, xa + 0.04, yb - 0.24, ya, -80.4, FACADE.z + 0.04, C.concrete)
  }
  block(wall, -28.4, -26.2, yMid - 0.28, yMid, -83.4, FACADE.z + 0.04, C.concreteLight)
  block(solid, -28.3, -27.9, FLOOR, yMid - 0.25, -83.2, -82.8, C.cabinGrey)
  block(solid, -26.7, -26.3, FLOOR, yMid - 0.25, -83.2, -82.8, C.cabinGrey)
  for (let k = 0; k < 10; k++) {
    const t0 = k / 10
    const t1 = (k + 1) / 10
    const xa = -26.4 + 5.6 * t0
    const xb = -26.4 + 5.6 * t1
    const ya = yMid - yMid * t0
    const yb = yMid - yMid * t1
    block(wall, xa - 0.04, xb, Math.max(FLOOR, yb - 0.24), ya, -83.2, -80.5, C.concrete)
  }
  railRun(solid, v(-20.8, yLand, -80.3), v(-26.4, yMid, -80.3), 1.0, C.railGrey, 1.8)
  railRun(solid, v(-28.3, yMid, FACADE.z + 0.1), v(-28.3, yMid, -83.3), 1.0, C.railGrey, 1.8)
  railRun(solid, v(-28.3, yMid, -83.3), v(-26.4, yMid, -83.3), 1.0, C.railGrey, 1.8)
  railRun(solid, v(-26.4, yMid, -83.1), v(-20.8, FLOOR, -83.1), 1.0, C.railGrey, 1.8)

  // 3. MAIN.wideStair ([20.4, 22.5]) beside block L-4 (9 rows yellow, then concrete slope under cabin)
  yellowStair(piles, MAIN.wideStair[0], MAIN.wideStair[1], TIERS.main, 9, false)
  const zW9 = westZ(rowDepth(TIERS.main, 9))
  const yW9 = rowHeight(TIERS.main, 9)
  prism(wall, [[zW9, FLOOR], [MAIN_Z.lodgeBack, FLOOR], [MAIN_Z.lodgeBack, 5.5], [zW9, yW9]], MAIN.wideStair[0], MAIN.wideStair[1], C.concrete)
  const mainNorthWall: [number, number][] = [
    [zFront, FLOOR],
    [CABIN.z[0] + 0.1, FLOOR],
    [CABIN.z[0] + 0.1, 5.5],
    [zRow0, MAIN_Y.frontWall + 0.45],
    [zFront, MAIN_Y.frontWall + 0.14],
  ]
  prism(wall, mainNorthWall, MAIN.wideStair[1] - 0.02, RAMP.x[0] - 0.34, C.concrete)
  block(wall, MAIN.wideStair[1] - 0.02, RAMP.x[0] - 0.34, FLOOR, MAIN_Y.frontWall, zFront - 0.28, zFront + 0.02, C.concrete)

  // 4. SIDE_STAIRS.north ([28.7, 32.1]) & closing block A-3's south curved edge
  yellowStair(piles, SIDE_STAIRS.north[0], SIDE_STAIRS.north[1], TIERS.ring, SIDE_STAIRS.rows, true)
  const [dA0, dA1, dA2] = [tierFront(TIERS.ring), 0, tierBack(TIERS.ring)]
  const pF = a3At(dA0, FLOOR)
  const pR0 = a3At(dA1, FLOOR)
  const pB = a3At(dA2, FLOOR)
  wall.quad(pF, pB, a3At(dA2, MAIN_Y.ringTop + 0.14), a3At(dA0, TIERS.ring.h0 + 0.06), C.concrete)
  wall.quad(v(SIDE_STAIRS.north[1] - 0.05, FLOOR, zFront), pF, a3At(dA0, TIERS.ring.h0), v(SIDE_STAIRS.north[1] - 0.05, TIERS.ring.h0, zFront), C.concrete)
  wall.quad(v(SIDE_STAIRS.north[1] - 0.05, TIERS.ring.h0, zFront), a3At(dA0, TIERS.ring.h0), a3At(dA1, TIERS.ring.h0), v(SIDE_STAIRS.north[1] - 0.05, TIERS.ring.h0, zRow0), C.concreteLight)
  wall.quad(v(SIDE_STAIRS.north[1] - 0.05, FLOOR, zRow0), pR0, a3At(dA1, TIERS.ring.h0), v(SIDE_STAIRS.north[1] - 0.05, TIERS.ring.h0, zRow0), C.concreteDark)

  // north paved landing (y = 4.52) back to z = -78 + pedestrian bridge spanning over RAMP
  const [nlX0, nlX1] = [RAMP.x[1], 35.4]
  block(wall, nlX0, nlX1, FLOOR, yLand, FACADE.z, zLandTop, C.concreteStep)
  block(wall, FACADE.x1 - 0.06, nlX0 + 0.08, yLand - 0.38, yLand, FACADE.z, -72.8, C.concreteStep)
  railRun(solid, v(FACADE.x1, yLand, FACADE.z + 0.12), v(30.0, yLand, FACADE.z + 0.12), 1.05, C.railGrey, 1.8)
  railRun(solid, v(FACADE.x1, yLand, -72.9), v(nlX0, yLand, -72.9), 1.05, C.railGrey, 1.8)
  railRun(solid, v(nlX1 - 0.12, yLand, FACADE.z + 0.12), v(nlX1 - 0.12, yLand, zRingB), 1.05, C.railGrey, 1.8)
  whiteContainer(piles, 32.3, 35.1, yLand, -72.6, -66.0, 2.55)
  whiteContainer(piles, 30.6, 32.3, yLand, -65.4, -63.4, 2.6)

  // wide straight north stair descending west from landing (z = -78, y = 4.52) to car park (z = -92, y = 0)
  const [nsX0, nsX1, nsZ1] = [29.8, 34.4, -92.0]
  prism(wall, [[FACADE.z, FLOOR], [nsZ1, FLOOR], [FACADE.z, yLand]], nsX0, nsX1, C.concreteDark)
  const nSteps = 22
  for (let k = 0; k < nSteps; k++) {
    const za = FACADE.z + (nsZ1 - FACADE.z) * (k / nSteps)
    const zb = FACADE.z + (nsZ1 - FACADE.z) * ((k + 1) / nSteps)
    const ya = yLand * (1 - k / nSteps)
    const yb = yLand * (1 - (k + 1) / nSteps)
    block(wall, nsX0 + 0.18, nsX1 - 0.18, Math.max(FLOOR, yb), ya, zb, za + 0.04, C.concrete)
  }
  const stairCheek: [number, number][] = [[FACADE.z, FLOOR], [nsZ1, FLOOR], [nsZ1, 0.35], [FACADE.z, yLand + 0.35]]
  prism(wall, stairCheek, nsX0, nsX0 + 0.2, C.concreteLight)
  prism(wall, stairCheek, nsX1 - 0.2, nsX1, C.concreteLight)
  railRun(solid, v(nsX0 + 0.1, yLand + 0.2, FACADE.z), v(nsX0 + 0.1, 0.2, nsZ1), 0.92, C.railGrey, 2.2)
  railRun(solid, v(nsX1 - 0.1, yLand + 0.2, FACADE.z), v(nsX1 - 0.1, 0.2, nsZ1), 0.92, C.railGrey, 2.2)
}
