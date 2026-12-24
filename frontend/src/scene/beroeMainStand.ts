import { MAIN_STAIRS, ROOF, TIERS, UPPER_ENDS } from '../demo/beroe'
import { atlasCard, block, C, GROUND, type MainPiles, prism, STAND_Y, STAND_Z, tierSideOutline, v } from './beroeMainKit'

/** rail segment from (x0,y0,z0) to (x1,y1,z1) with top/mid bars and vertical posts */
function rail(solid: MainPiles['solid'], a: [number, number, number], b: [number, number, number], h: number, colour: string, step = 2.0, bar = 0.04) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const n = Math.max(1, Math.round(len / step))
  solid.beam(v(a[0], a[1] + h, a[2]), v(b[0], b[1] + h, b[2]), bar, bar, colour)
  solid.beam(v(a[0], a[1] + h * 0.5, a[2]), v(b[0], b[1] + h * 0.5, b[2]), bar * 0.72, bar * 0.72, colour)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const [x, y, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
    solid.beam(v(x, y, z), v(x, y + h, z), bar * 0.85, bar * 0.85, colour)
  }
}

/** item 3: box level behind the last row at z ≈ -91 */
function boxLevel({ wall, solid, glass, warm }: MainPiles) {
  const [x0, x1] = [-46.5, 42.5]
  const zWall = ROOF.z[1]
  const yFloor = STAND_Y.vipTop
  const yTop = ROOF.under[1] + 0.05

  // rear walk closing the top of the second terrace back to the box wall
  block(wall, UPPER_ENDS[0], UPPER_ENDS[1], yFloor - 0.65, yFloor, zWall, STAND_Z.upperBack + 0.04, C.concrete)
  // full-length white wall behind the last row up to the roof
  block(solid, x0, x1, yFloor, yTop, zWall - 0.25, zWall, C.white)
  block(solid, x0, x1, yTop - 0.42, yTop, zWall, zWall + 0.08, C.offWhite)
  block(solid, x0, x1, yFloor, yFloor + 0.85, zWall, zWall + 0.06, C.white)

  const winY0 = yFloor + 0.9
  const winY1 = yTop - 0.48
  const transomY = winY1 - 0.42
  const litBays = new Set([3, 9, 14])
  const doorBays = new Set([1, 12, 17])

  const bayCount = 20
  const bayW = (x1 - x0 - 2) / bayCount
  for (let i = 0; i < bayCount; i++) {
    const bx0 = x0 + 1 + i * bayW
    const bx1 = bx0 + bayW
    const leftThird = bx0 < -16
    const isDoor = doorBays.has(i)

    // left third has dark/black pilasters between window bays (z-main, sdb08)
    if (leftThird) {
      block(solid, bx0 - 0.22, bx0 + 0.22, yFloor, yTop - 0.35, zWall - 0.05, zWall + 0.16, C.charcoal)
    } else {
      block(solid, bx0 - 0.12, bx0 + 0.12, yFloor, yTop - 0.35, zWall - 0.02, zWall + 0.08, C.offWhite)
    }

    if (isDoor) {
      const dx0 = bx0 + 0.65
      const dx1 = bx1 - 0.65
      block(solid, dx0, dx1, yFloor, winY1 + 0.05, zWall - 0.22, zWall + 0.06, C.white)
      block(warm, dx0 + 0.24, dx1 - 0.24, yFloor + 0.08, winY1 - 0.1, zWall + 0.06, zWall + 0.09, '#5e503c')
      block(solid, (dx0 + dx1) / 2 - 0.04, (dx0 + dx1) / 2 + 0.04, yFloor, winY1, zWall + 0.08, zWall + 0.12, C.white)
      continue
    }

    const wx0 = bx0 + 0.26
    const wx1 = bx1 - 0.26
    block(solid, wx0 - 0.08, wx1 + 0.08, winY0 - 0.07, winY1 + 0.07, zWall, zWall + 0.08, C.white)
    if (litBays.has(i)) {
      // dim warm room interior behind dark glass mullions
      block(warm, wx0, wx1, winY0, winY1, zWall + 0.05, zWall + 0.09, '#3a3022')
      block(warm, wx0 + 0.35, wx1 - 0.35, winY1 - 0.38, winY1 - 0.04, zWall + 0.08, zWall + 0.1, '#68553b')
    } else {
      block(glass, wx0, wx1, winY0, winY1, zWall + 0.05, zWall + 0.1)
    }
    block(solid, wx0, wx1, transomY - 0.045, transomY + 0.045, zWall + 0.08, zWall + 0.13, C.white)
    const mx = (wx0 + wx1) / 2
    block(solid, mx - 0.04, mx + 0.04, winY0, winY1, zWall + 0.08, zWall + 0.13, C.white)
  }

  // two yellow-railed stairs up to the box level doors (west side & east-center)
  for (const sx of [-35.2, 11.2]) {
    const sy0 = STAND_Y.upperTop - 1.8
    const sy1 = yFloor + 0.05
    const sz0 = STAND_Z.upperBack + 3.4
    const sz1 = zWall + 0.35
    const steps = 8
    for (let s = 0; s < steps; s++) {
      const t0 = s / steps
      const t1 = (s + 1) / steps
      const y = sy0 + (sy1 - sy0) * t1
      const zA = sz0 + (sz1 - sz0) * t0
      const zB = sz0 + (sz1 - sz0) * t1
      block(solid, sx - 0.65, sx + 0.65, y - 0.12, y, zB, zA, C.steel)
    }
    block(solid, sx - 0.9, sx + 0.9, sy1 - 0.14, sy1, zWall, sz1 + 0.2, C.steel)
    for (const dx of [-0.66, 0.66]) {
      rail(solid, [sx + dx, sy0, sz0], [sx + dx, sy1, sz1], 0.95, C.yellow, 1.4, 0.045)
    }
  }
}

/** item 4: VIP low wall & rail, 3 press desks above A-13, camera platform, closed concrete undersides */
function middleAndVip({ wall, solid, clearGlass, signs }: MainPiles) {
  const [vx0, vx1] = [MAIN_STAIRS[2], MAIN_STAIRS[6]] // -18.2..23.1
  const [px0, px1] = [MAIN_STAIRS[1], MAIN_STAIRS[2]] // -28..-18.2 (above block A-13)
  const zMid = STAND_Z.midBack // -83.7
  const zVip = STAND_Z.vipFront // -83.86
  const yMid = STAND_Y.midTop // 14.0
  const yVip = STAND_Y.vipFront // 15.05

  // close concrete gap between middle and vip tiers across full VIP width
  block(wall, vx0, vx1, yMid - 0.9, yVip, zVip - 0.7, zMid + 0.05, C.concrete)

  // VIP low wall with black club panels (blocks 14-17 / A-21..A-24)
  const panelZ = zMid + 0.07
  const spans: [number, number, number][] = [
    [vx0, -6.05, 1],
    [3.05, 13.6, 2],
    [13.6, vx1, 4],
  ]
  for (const [a, b, row] of spans) {
    // 1 atlas repeat is 4 cells (32:1); map proportional u range so text stays 1:1
    const uSpan = Math.min(1, (b - a) / (0.96 * 32))
    atlasCard(signs, v(a + 0.03, yMid + 0.08, panelZ), v(b - 0.03, yMid + 0.08, panelZ), 0.96, row, 0, uSpan)
  }
  // crisp white cap & clear glass/white railing in front of VIP black seats (top y = 15.77, clear view of pitch)
  block(solid, vx0, vx1, yVip, yVip + 0.07, zVip - 0.08, zMid + 0.08, C.white)
  const railZ = zVip + 0.04
  const railH = 0.72
  clearGlass.quad(v(vx0 + 0.1, yVip + 0.07, railZ), v(vx1 - 0.1, yVip + 0.07, railZ), v(vx1 - 0.1, yVip + railH - 0.04, railZ), v(vx0 + 0.1, yVip + railH - 0.04, railZ))
  solid.beam(v(vx0, yVip + railH, railZ), v(vx1, yVip + railH, railZ), 0.045, 0.045, C.white)
  for (let x = vx0; x <= vx1 + 0.01; x += (vx1 - vx0) / 18) {
    solid.beam(v(x, yVip + 0.06, railZ), v(x, yVip + railH, railZ), 0.036, 0.036, C.white)
  }

  // three long press desks in bright green and white above block A-13 (x -28..-18.2, z -83.7..-89.72)
  const zBack = STAND_Z.upperBack
  const yTop = STAND_Y.upperTop
  prism(wall, [
    [zMid, yMid - 0.85], [zBack, yTop - 0.85], [zBack, yTop], [zMid, yMid],
  ], px0, px1, C.concrete)
  atlasCard(signs, v(px0 + 0.06, yMid + 0.04, zMid + 0.07), v(px1 - 0.06, yMid + 0.04, zMid + 0.07), 0.86, 1, 0, 0.35)

  for (let k = 0; k < 3; k++) {
    const t = (k + 0.32) / 3
    const dz = zMid + (zBack - zMid) * t
    const dy = yMid + 0.25 + (yTop - yMid - 0.2) * t
    block(wall, px0 + 0.12, px1 - 0.12, dy - 0.6, dy, dz - 1.75, dz + 0.18, C.concrete)
    // crisp bright-green front fascia, white upper trim, white desktop (z-main.jpg)
    block(solid, px0 + 0.28, px1 - 0.28, dy, dy + 0.44, dz + 0.06, dz + 0.16, C.brightGreen)
    block(solid, px0 + 0.28, px1 - 0.28, dy + 0.44, dy + 0.68, dz + 0.06, dz + 0.16, C.white)
    block(solid, px0 + 0.28, px1 - 0.28, dy + 0.68, dy + 0.76, dz - 0.56, dz + 0.2, C.white)
    block(solid, px0 + 0.45, px1 - 0.45, dy + 0.38, dy + 0.44, dz - 1.15, dz - 0.8, C.charcoal)
  }

  // camera platform with white rail in front of the black seats at x = -6..3
  const [cx0, cx1] = [-6, 3]
  const czFront = zMid + 2.35
  const cyDeck = yMid - 0.05
  block(wall, cx0, cx1, cyDeck - 1.15, cyDeck, zMid, czFront, C.concrete)
  atlasCard(signs, v(cx0 + 0.06, cyDeck - 0.92, czFront + 0.04), v(cx1 - 0.06, cyDeck - 0.92, czFront + 0.04), 0.9, 3, 0, 0.32)
  rail(solid, [cx0 + 0.08, cyDeck, czFront - 0.06], [cx1 - 0.08, cyDeck, czFront - 0.06], 0.88, C.white, 1.8, 0.042)
  rail(solid, [cx0 + 0.08, cyDeck, czFront - 0.06], [cx0 + 0.08, cyDeck, zMid], 0.88, C.white, 1.2, 0.042)
  rail(solid, [cx1 - 0.08, cyDeck, czFront - 0.06], [cx1 - 0.08, cyDeck, zMid], 0.88, C.white, 1.2, 0.042)

  // close concrete gap between back of lower ring and front of upper terrace, plus underside soffit enclosure
  block(wall, UPPER_ENDS[0], UPPER_ENDS[1], STAND_Y.ringTop - 1.2, STAND_Y.upperFront, STAND_Z.upperFront - 0.25, STAND_Z.ringBack + 0.15, C.concrete)
  block(wall, UPPER_ENDS[0], UPPER_ENDS[1], GROUND, STAND_Y.ringTop - 0.2, STAND_Z.upperFront - 0.4, STAND_Z.upperFront, C.concreteDark)
}

/** item 5: green railing along upper walk (open at stairs), outer slanted side walls + railings, west exterior stairs */
function walkAndEnds({ wall, solid, glass }: MainPiles) {
  const [ux0, ux1] = UPPER_ENDS
  const walkZ = STAND_Z.upperFront + 0.14
  const walkY = STAND_Y.upperFront

  // slim green railing 1.05 m along front of walk, open at each of MAIN_STAIRS
  const gapHalf = 0.72
  let cursor = ux0 + 0.15
  for (const sx of MAIN_STAIRS) {
    const end = sx - gapHalf
    if (end > cursor + 0.4) rail(solid, [cursor, walkY, walkZ], [end, walkY, walkZ], 1.05, C.railGreen, 2.2, 0.036)
    cursor = sx + gapHalf
  }
  if (ux1 - 0.15 > cursor + 0.4) rail(solid, [cursor, walkY, walkZ], [ux1 - 0.15, walkY, walkZ], 1.05, C.railGreen, 2.2, 0.036)

  // closed concrete side walls at both outer ends of second terrace down to ground + slanted green railings
  const outline = tierSideOutline(TIERS.upper, GROUND)
  const fullOutline: [number, number][] = [
    ...outline.slice(0, -1),
    [ROOF.z[1], STAND_Y.upperTop],
    [ROOF.z[1], GROUND],
  ]
  prism(wall, fullOutline, ux0 - 0.45, ux0 + 0.04, C.concrete)
  prism(wall, fullOutline, ux1 - 0.04, ux1 + 0.45, C.concrete)

  for (const rx of [ux0 - 0.18, ux1 + 0.18]) {
    rail(solid, [rx, walkY, STAND_Z.upperFront], [rx, STAND_Y.upperTop, STAND_Z.upperBack], 1.05, C.railGreen, 2.5, 0.038)
  }

  // concrete retaining wall & exterior stairs climbing beside the west end (behind NW mast, z-west-end.jpg)
  block(wall, -50.2, ux0 - 0.4, GROUND, 15.8, ROOF.z[1] - 0.2, -85.5, C.concrete)
  rail(solid, [-50, 15.8, -85.6], [ux0 - 0.4, 15.8, -85.6], 1.05, C.railGreen, 2.2, 0.036)

  const stairZ0 = -87.8
  const stairZ1 = -85.2
  prism(wall, [[stairZ0, GROUND], [stairZ1, GROUND], [stairZ1, 7.6], [stairZ0, 7.6]], -64.5, -59.5, C.concrete)
  const steps = 12
  for (let i = 0; i < steps; i++) {
    const t0 = i / steps
    const t1 = (i + 1) / steps
    const ax = -59.5 + 6.0 * t0
    const bx = -59.5 + 6.0 * t1
    const y = 7.6 + 4.6 * t1
    block(wall, ax, bx, GROUND, y, stairZ0, stairZ1, C.concrete)
  }
  block(wall, -53.5, -49.8, GROUND, 12.2, stairZ0, stairZ1, C.concrete)
  prism(wall, [[-85.5, 7.6], [-85.2, 7.6], [-85.2, 8.7], [-85.5, 8.7]], -64.5, -59.5, C.concrete)
  solid.beam(v(-59.5, 8.7, -85.35), v(-53.5, 13.3, -85.35), 0.22, 1.05, C.concrete)
  block(wall, -53.5, -49.8, 12.2, 13.3, -85.5, -85.2, C.concrete)

  // small white service kiosk near west foot of stairs (visible in z-west-end.jpg, grounded cleanly)
  block(wall, -55.5, -51.5, GROUND, 6.5, -80.5, -77.5, C.concreteDark)
  block(solid, -55.5, -51.5, 6.5, 9.0, -80.5, -77.5, C.offWhite)
  block(solid, -55.6, -51.4, 9.0, 9.22, -80.6, -77.4, C.grey)
  block(glass, -54.9, -52.3, 7.45, 8.5, -77.52, -77.44)
  block(solid, -53.65, -53.55, 7.45, 8.5, -77.5, -77.42, C.white)
}

export function buildStand(p: MainPiles) {
  boxLevel(p)
  middleAndVip(p)
  walkAndEnds(p)
}
