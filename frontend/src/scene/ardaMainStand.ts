import { BOX_STAIR, BOXES, MAIN, TIERS } from '../demo/arda'
import { rowDepth, rowHeight } from '../stadium/geometry'
import { block, C, FLOOR, MAIN_Y, MAIN_Z, type MainPiles, prism, railRun, v, westZ } from './ardaMainKit'

const SEAT = 0.5

/** item 2: players' tunnel between blocks L-5 and L-6 with stepped side walls, sloping „ARENA ARDA“ roof and white arched canopy */
function buildTunnel({ wall, solid, tunnelSign }: MainPiles) {
  const [tx0, tx1] = MAIN.tunnel // [-1.9, 7.2]
  const tMid = (tx0 + tx1) / 2 // 2.65
  const zF = MAIN_Z.frontWall // -53.2
  const zBox = MAIN_Z.boxFront // -62.6
  const zBack = -60.0 // tunnel mouth wall face
  const yRoofFront = 3.25
  const yRoofBack = TIERS.box.h0 - 0.18 // 5.22

  // light concrete court floor + dark grey-black carpet strip down the centre
  block(wall, tx0, tx1, FLOOR - 0.04, FLOOR + 0.02, zBack - 0.5, zF + 0.05, C.concreteLight)
  solid.quad(
    v(tMid - 1.35, FLOOR + 0.032, zF + 0.04),
    v(tMid + 1.35, FLOOR + 0.032, zF + 0.04),
    v(tMid + 1.35, FLOOR + 0.032, zBack - 0.1),
    v(tMid - 1.35, FLOOR + 0.032, zBack - 0.1),
    C.carpet,
  )

  // grey stepped side walls closing L-6 (x = tx0) and L-5 (x = tx1) cleanly up to the VIP apron
  const sideWallOutline: [number, number][] = [
    [zF, FLOOR],
    [zBox - 0.1, FLOOR],
    [zBox - 0.1, TIERS.box.h0 + 0.05],
    [zBack, yRoofFront + 0.35],
    [zF, MAIN_Y.frontWall + 0.12],
  ]
  prism(wall, sideWallOutline, tx0 - 0.28, tx0 + 0.04, C.concrete)
  prism(wall, sideWallOutline, tx1 - 0.04, tx1 + 0.28, C.concrete)
  // thin grey coping rails along the top of both stepped side walls
  railRun(solid, v(tx0 - 0.1, MAIN_Y.frontWall + 0.12, zF + 0.1), v(tx0 - 0.1, TIERS.box.h0, zBox), 0.72, C.railGrey, 2.2)
  railRun(solid, v(tx1 + 0.1, MAIN_Y.frontWall + 0.12, zF + 0.1), v(tx1 + 0.1, TIERS.box.h0, zBox), 0.72, C.railGrey, 2.2)
  // small dark service doorway in the south side wall (left in z-main.jpg)
  block(solid, tx0 + 0.02, tx0 + 0.08, FLOOR + 0.02, 1.85, -58.8, -57.8, C.cabinDark)

  // grey back wall of the tunnel court (~3.25 m high) with dark recessed players' mouth
  const [mw, mh] = [1.22, 2.52]
  block(wall, tx0, tMid - mw, FLOOR, yRoofFront, zBack - 0.35, zBack, C.concreteDark)
  block(wall, tMid + mw, tx1, FLOOR, yRoofFront, zBack - 0.35, zBack, C.concreteDark)
  block(wall, tMid - mw, tMid + mw, mh, yRoofFront, zBack - 0.35, zBack, C.concreteDark)
  // dark closed tunnel chamber tucked strictly below the sloping roof so it never pokes through
  block(solid, tMid - mw - 0.25, tMid + mw + 0.25, FLOOR, mh + 0.1, zBox - 0.4, zBack - 0.32, C.darkVoid)
  // solid concrete rear filler under the sloping roof behind the tunnel mouth
  prism(wall, [[zBack - 0.32, FLOOR], [zBox - 0.2, FLOOR], [zBox - 0.2, yRoofBack - 0.16], [zBack - 0.32, yRoofFront - 0.14]], tx0, tMid - mw - 0.22, C.concreteDark)
  prism(wall, [[zBack - 0.32, FLOOR], [zBox - 0.2, FLOOR], [zBox - 0.2, yRoofBack - 0.16], [zBack - 0.32, yRoofFront - 0.14]], tMid + mw + 0.22, tx1, C.concreteDark)

  // sloping grey roof over the tunnel back wall carrying big dark blue „ARENA ARDA“
  const roofOutline: [number, number][] = [
    [zBack + 0.18, yRoofFront - 0.16],
    [zBack + 0.18, yRoofFront + 0.04],
    [zBox, yRoofBack + 0.04],
    [zBox, yRoofBack - 0.18],
  ]
  prism(wall, roofOutline, tx0 - 0.06, tx1 + 0.06, C.concreteLight)
  tunnelSign.quad(
    v(tx0 + 0.12, yRoofFront + 0.06, zBack + 0.12),
    v(tx1 - 0.12, yRoofFront + 0.06, zBack + 0.12),
    v(tx1 - 0.12, yRoofBack + 0.06, zBox + 0.04),
    v(tx0 + 0.12, yRoofBack + 0.06, zBox + 0.04),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )

  // short white folding arched canopy (~2.4 m wide, 2.5 m high) extending out of the tunnel mouth
  const [cZ0, cZ1] = [zBack - 0.05, zBack + 2.65]
  const archPts: [dx: number, y: number][] = [
    [-1.24, FLOOR], [-1.24, 1.82], [-1.1, 2.18], [-0.74, 2.46],
    [0, 2.58], [0.74, 2.46], [1.1, 2.18], [1.24, 1.82], [1.24, FLOOR],
  ]
  const folds = 6
  for (let f = 0; f < folds; f++) {
    const za = cZ0 + (cZ1 - cZ0) * (f / folds)
    const zb = cZ0 + (cZ1 - cZ0) * ((f + 1) / folds)
    const zMid = (za + zb) / 2
    for (let i = 0; i < archPts.length - 1; i++) {
      const [xA, yA] = archPts[i]
      const [xB, yB] = archPts[i + 1]
      const toneA = f % 2 === 0 ? C.white : C.whiteSoft
      const toneB = f % 2 === 0 ? C.whiteSoft : C.white
      // slight accordion pinch at the middle of each fold
      const s = 0.965
      solid.quad(v(tMid + xA, yA, za), v(tMid + xA * s, yA * 0.985, zMid), v(tMid + xB * s, yB * 0.985, zMid), v(tMid + xB, yB, za), toneA)
      solid.quad(v(tMid + xA * s, yA * 0.985, zMid), v(tMid + xA, yA, zb), v(tMid + xB, yB, zb), v(tMid + xB * s, yB * 0.985, zMid), toneB)
    }
  }
  // thin metallic rib trim along the front lip of the white canopy
  for (let i = 0; i < archPts.length - 1; i++) {
    const [xA, yA] = archPts[i]
    const [xB, yB] = archPts[i + 1]
    solid.beam(v(tMid + xA, yA, cZ1), v(tMid + xB, yB, cZ1), 0.05, 0.05, C.railGrey)
  }
}

/** item 3: VIP boxes balustrades, under-box walls, narrow yellow stairs, blue wall + white door between boxes, lodge glass screen */
function buildVipAndLodge({ wall, solid, glass }: MainPiles) {
  const zBoxF = MAIN_Z.boxFront // -62.6
  const zBoxB = MAIN_Z.boxBack // -68.25
  const yBox0 = TIERS.box.h0 // 5.4
  const yBoxTop = MAIN_Y.boxTop // 6.84

  for (const [bx0, bx1] of BOXES) {
    // supporting concrete walls under each VIP box down to the lower terrace / tunnel so zero void shows
    block(wall, bx0 - 0.06, bx1 + 0.06, yBox0 - 1.35, yBox0 - 0.02, zBoxF - 0.05, zBoxF + 0.24, C.concreteDark)
    const sideUnder: [number, number][] = [
      [zBoxF, yBox0 - 1.35],
      [zBoxB, yBox0 - 1.35],
      [zBoxB, yBoxTop + 0.02],
      [zBoxF, yBox0],
    ]
    prism(wall, sideUnder, bx0 - 0.18, bx0 + 0.04, C.concrete)
    prism(wall, sideUnder, bx1 - 0.04, bx1 + 0.18, C.concrete)
    // solid back enclosure under & behind each VIP box
    block(wall, bx0 - 0.18, bx1 + 0.18, FLOOR, yBoxTop + 0.2, zBoxB - 0.5, zBoxB + 0.02, C.concreteDark)

    // two narrow yellow stairs between the three seat pairs
    for (const side of [-1, 1]) {
      const sx = (bx0 + bx1) / 2 + side * BOX_STAIR
      const sw = SEAT * 0.94
      for (let r = 0; r < TIERS.box.rows; r++) {
        const zA = westZ(rowDepth(TIERS.box, r))
        const zB = westZ(rowDepth(TIERS.box, r + 1))
        const yRow = rowHeight(TIERS.box, r)
        const yPrev = r === 0 ? yBox0 - 0.05 : rowHeight(TIERS.box, r - 1)
        // tread + slightly darker riser proud (+0.018 m) of concrete terrace to avoid z-fighting
        solid.quad(v(sx - sw, yRow + 0.02, zA + 0.01), v(sx + sw, yRow + 0.02, zA + 0.01), v(sx + sw, yRow + 0.02, zB), v(sx - sw, yRow + 0.02, zB), C.yellow)
        solid.quad(v(sx - sw, yPrev + 0.01, zA + 0.02), v(sx + sw, yPrev + 0.01, zA + 0.02), v(sx + sw, yRow + 0.02, zA + 0.02), v(sx - sw, yRow + 0.02, zA + 0.02), C.yellowRiser)
      }
    }

    // low glass and grey steel balustrade round the front and both sides of each box
    const bh = 0.94
    railRun(solid, v(bx0, yBox0, zBoxF + 0.08), v(bx1, yBox0, zBoxF + 0.08), bh, C.steelGrey, 1.48)
    glass.quad(v(bx0 + 0.04, yBox0 + 0.08, zBoxF + 0.08), v(bx1 - 0.04, yBox0 + 0.08, zBoxF + 0.08), v(bx1 - 0.04, yBox0 + bh - 0.04, zBoxF + 0.08), v(bx0 + 0.04, yBox0 + bh - 0.04, zBoxF + 0.08))
    for (const sx of [bx0, bx1]) {
      railRun(solid, v(sx, yBox0, zBoxF + 0.08), v(sx, yBoxTop, zBoxB), bh, C.steelGrey, 1.8)
      glass.quad(v(sx, yBox0 + 0.08, zBoxF + 0.08), v(sx, yBoxTop + 0.08, zBoxB), v(sx, yBoxTop + bh - 0.04, zBoxB), v(sx, yBox0 + bh - 0.04, zBoxF + 0.08))
    }
  }

  // dark blue wall and white door between the two VIP boxes (x = 1.0..4.6, recessed cleanly like z-main.jpg)
  const [gx0, gx1] = [BOXES[0][1], BOXES[1][0]] // [1.0, 4.6]
  const gMid = (gx0 + gx1) / 2 // 2.8
  const zDoorWall = -66.6
  // concrete vestibule deck & low dark-blue cheek walls that stay at VIP-box height (never towering to the roof)
  block(wall, gx0, gx1, yBox0 - 0.3, yBox0, zBoxB, zBoxF, C.concrete)
  const gapSide: [number, number][] = [[zBoxF, yBox0], [zDoorWall, yBox0], [zDoorWall, yBoxTop + 0.5], [zBoxF, yBox0 + 0.1]]
  prism(solid, gapSide, gx0 - 0.04, gx0 + 0.14, C.navyDark)
  prism(solid, gapSide, gx1 - 0.14, gx1 + 0.04, C.navyDark)
  // dark blue back wall with white-framed door recessed behind the front rows (z-main.jpg)
  block(solid, gx0, gx1, yBox0, yBoxTop + 3.9, zBoxB - 0.45, zDoorWall, C.navyDark)
  const [dw0, dw1, dy0, dy1] = [gMid - 0.72, gMid + 0.72, yBox0 + 0.04, yBox0 + 2.3]
  block(solid, dw0 - 0.1, dw1 + 0.1, dy0, dy1 + 0.1, zDoorWall - 0.04, zDoorWall + 0.08, C.white)
  block(solid, dw0, dw1, dy0, dy1, zDoorWall + 0.02, zDoorWall + 0.09, C.whiteSoft)
  block(solid, gMid - 0.025, gMid + 0.025, dy0, dy1, zDoorWall + 0.06, zDoorWall + 0.11, C.steelGrey)
  // low glass front screen closing the vestibule ledge at z = zBoxF
  railRun(solid, v(gx0 + 0.12, yBox0, zBoxF + 0.08), v(gx1 - 0.12, yBox0, zBoxF + 0.08), 0.94, C.steelGrey, 1.6)
  glass.quad(v(gx0 + 0.14, yBox0 + 0.08, zBoxF + 0.08), v(gx1 - 0.14, yBox0 + 0.08, zBoxF + 0.08), v(gx1 - 0.14, yBox0 + 0.9, zBoxF + 0.08), v(gx0 + 0.14, yBox0 + 0.9, zBoxF + 0.08))

  // lodge rows (block L-1, TIERS.lodge) behind blocks L-5 and L-4 (x = 10.6..20.4)
  const [lx0, lx1] = [BOXES[1][1] + 0.1, MAIN.to] // [10.6, 20.4]
  const stairX = MAIN.stairs[1] // 15.35
  const [zLF, zLB] = [MAIN_Z.lodgeFront, MAIN_Z.lodgeBack] // [-65.6, -68.5]
  const [yL0, yLTop] = [TIERS.lodge.h0, MAIN_Y.lodgeTop] // [7.2, 7.8]

  // solid concrete base under L-1 so zero void shows between L-5/L-4 back (-65.22, y 6.14) and L-1 front (-65.6, y 7.2)
  block(wall, lx0 - 0.1, lx1 + 0.1, MAIN_Y.mainShortTop - 0.45, yL0 - 0.02, zLB - 0.2, MAIN_Z.mainShortBack + 0.06, C.concreteDark)
  block(wall, lx0 - 0.1, lx1 + 0.1, FLOOR, MAIN_Y.mainShortTop - 0.4, zLB - 0.4, zLB + 0.1, C.concreteDark)
  // close the side walls of L-1
  block(wall, lx0 - 0.14, lx0 + 0.04, MAIN_Y.mainShortTop - 0.3, yLTop + 0.25, zLB, zLF, C.concrete)
  block(wall, lx1 - 0.04, lx1 + 0.16, MAIN_Y.mainShortTop - 0.3, yLTop + 0.25, zLB, zLF, C.concrete)

  // glass screen in front of L-1 split by the middle yellow stair at x = 15.35
  const sh = 1.05
  for (const [sx0, sx1] of [[lx0 + 0.06, stairX - 0.85], [stairX + 0.85, lx1 - 0.06]] as const) {
    railRun(solid, v(sx0, yL0, zLF + 0.08), v(sx1, yL0, zLF + 0.08), sh, C.steelGrey, 1.5)
    glass.quad(v(sx0 + 0.04, yL0 + 0.06, zLF + 0.08), v(sx1 - 0.04, yL0 + 0.06, zLF + 0.08), v(sx1 - 0.04, yL0 + sh - 0.04, zLF + 0.08), v(sx0 + 0.04, yL0 + sh - 0.04, zLF + 0.08))
  }
  // yellow stair climbing from top of L-5/L-4 up through the gap in the lodge glass screen
  const [sw0, sw1] = [stairX - 0.72, stairX + 0.72]
  const steps = 4
  for (let k = 0; k < steps; k++) {
    const zA = MAIN_Z.mainShortBack + (zLF - MAIN_Z.mainShortBack) * (k / steps)
    const zB = MAIN_Z.mainShortBack + (zLF - MAIN_Z.mainShortBack) * ((k + 1) / steps)
    const yA = MAIN_Y.mainShortTop + (yL0 - MAIN_Y.mainShortTop) * (k / steps)
    const yB = MAIN_Y.mainShortTop + (yL0 - MAIN_Y.mainShortTop) * ((k + 1) / steps)
    block(solid, sw0, sw1, yA, yB + 0.02, zB, zA + 0.04, C.yellow)
  }
  for (let r = 0; r < TIERS.lodge.rows; r++) {
    const zA = westZ(rowDepth(TIERS.lodge, r))
    const zB = westZ(rowDepth(TIERS.lodge, r + 1))
    const yRow = rowHeight(TIERS.lodge, r)
    const yPrev = r === 0 ? yL0 : rowHeight(TIERS.lodge, r - 1)
    solid.quad(v(sw0, yRow + 0.02, zA + 0.01), v(sw1, yRow + 0.02, zA + 0.01), v(sw1, yRow + 0.02, zB), v(sw0, yRow + 0.02, zB), C.yellow)
    solid.quad(v(sw0, yPrev + 0.01, zA + 0.02), v(sw1, yPrev + 0.01, zA + 0.02), v(sw1, yRow + 0.02, zA + 0.02), v(sw0, yRow + 0.02, zA + 0.02), C.yellow)
  }
}

export function buildStand(piles: MainPiles) {
  buildTunnel(piles)
  buildVipAndLodge(piles)
}
