import { blockMiddle, MAIN_STAIRS, PIT, SEAT, VIP } from '../demo/bistritsa'
import { type Bag, railing, ROOF, roofY, rowFloorY, rowFrontZ, STAND, type V } from './bistritsaMainKit'

/** rear gallery, commentary cabin, closed exterior back/end walls, VIP rails and A-1 entrance pit */
export function buildStandDetails(bag: Bag) {
  const { xMin, xMax, topZ, topY, galleryBackZ, wallZ } = STAND
  const spanX = xMax - xMin
  const midX = (xMin + xMax) / 2

  // rear gallery floor behind row 10
  const galDepth = topZ - galleryBackZ
  bag.box('concrete', [midX, topY - 0.08, (topZ + galleryBackZ) / 2], spanX + 0.3, 0.18, galDepth)

  // closed light back exterior wall behind the whole stand (ground to roof underside)
  const backH = roofY(galleryBackZ) + 0.55
  bag.box('white', [midX, backH / 2 - 0.4, galleryBackZ - 0.15], spanX + 0.6, backH, 0.3)
  // darker concrete plinth at the base of the back wall
  bag.box('concrete', [midX, 0.35, galleryBackZ - 0.28], spanX + 0.66, 0.8, 0.16)

  // -x white end wall (full closure beneath the rake and gallery up to roof)
  const leftX = xMin - 0.15
  bag.quad('white', [leftX, -0.1, wallZ], [leftX, -0.1, galleryBackZ], [leftX, topY + 0.15, galleryBackZ], [leftX, topY + 0.15, topZ])
  bag.quad('white', [leftX, -0.1, wallZ], [leftX, topY + 0.15, topZ], [leftX, STAND.y0 + 0.15, STAND.row1Z], [leftX, -0.1, wallZ])
  // close vertical end wall between gallery floor and roof behind row 10
  const endWallTop = roofY(galleryBackZ) + 0.05
  const endWallFront = roofY(topZ) + 0.05
  bag.quad('white', [leftX, topY, topZ], [leftX, topY, galleryBackZ], [leftX, endWallTop, galleryBackZ], [leftX, endWallFront, topZ])
  // dark-green stair rail running along top of the -x outer wall
  railing(bag, 'darkGreen', [
    [leftX, STAND.y0 + 0.12, STAND.row1Z],
    [leftX, topY + 0.12, topZ],
    [leftX, topY + 0.12, galleryBackZ + 0.2],
  ], 0.85, 1.8)

  // +x end wall sits ONLY behind row 7 (z < -48.6) so it never blocks Г-1 seats
  const rightX = xMax + 0.15
  const safeFrontZ = rowFrontZ(7) - 0.1
  const safeFrontY = rowFloorY(7)
  bag.quad('white', [rightX, safeFrontY, safeFrontZ], [rightX, topY, topZ], [rightX, topY, galleryBackZ], [rightX, safeFrontY, galleryBackZ])
  bag.quad('white', [rightX, topY, topZ], [rightX, endWallFront, topZ], [rightX, endWallTop, galleryBackZ], [rightX, topY, galleryBackZ])
  railing(bag, 'darkGreen', [
    [rightX - 0.12, safeFrontY, safeFrontZ],
    [rightX - 0.12, topY, topZ],
    [rightX - 0.12, topY, galleryBackZ + 0.2],
  ], 0.92, 1.8)

  // glazed white-framed commentary cabin behind VIP-4 (x -5..5, z -51.4..-53.4)
  const [cabX0, cabX1, cabZ0, cabZ1, cabH] = [-5, 5, -51.4, -53.4, 2.4]
  const cabW = cabX1 - cabX0
  const cabD = cabZ0 - cabZ1
  const cabMidX = (cabX0 + cabX1) / 2
  const cabMidZ = (cabZ0 + cabZ1) / 2
  // roof slab, lower sill wall and solid side ends
  bag.box('white', [cabMidX, topY + cabH - 0.08, cabMidZ], cabW + 0.2, 0.18, cabD + 0.18)
  bag.box('white', [cabMidX, topY + 0.45, cabZ0], cabW, 0.9, 0.12)
  bag.box('white', [cabX0 + 0.07, topY + cabH / 2, cabMidZ], 0.14, cabH, cabD)
  bag.box('white', [cabX1 - 0.07, topY + cabH / 2, cabMidZ], 0.14, cabH, cabD)
  // solid dark interior back wall so glazing reads dark from the pitch
  bag.box('dark', [cabMidX, topY + cabH / 2, cabZ1 + 0.07], cabW, cabH, 0.14)
  // front glazing and white mullions
  bag.quad(
    'glass',
    [cabX0 + 0.14, topY + 0.9, cabZ0 + 0.02],
    [cabX1 - 0.14, topY + 0.9, cabZ0 + 0.02],
    [cabX1 - 0.14, topY + cabH - 0.16, cabZ0 + 0.02],
    [cabX0 + 0.14, topY + cabH - 0.16, cabZ0 + 0.02],
  )
  for (let mx = cabX0 + 2; mx < cabX1; mx += 2) {
    bag.box('white', [mx, topY + 0.9 + (cabH - 1.06) / 2, cabZ0 + 0.02], 0.1, cabH - 1.06, 0.14)
  }
  // dark interior desk & back fill behind glazing
  bag.box('dark', [cabMidX, topY + 0.98, cabZ0 - 0.35], cabW - 0.5, 0.12, 0.6)
  bag.box('dark', [cabMidX, topY + 1.55, cabMidZ - 0.1], cabW - 0.32, 1.15, 0.12)

  // VIP-4 details: dark walkway railing on row 6 and low side rails enclosing rows 7-10
  const vipL = MAIN_STAIRS[3] + 0.72
  const vipR = MAIN_STAIRS[4] - 0.72
  const walkY = rowFloorY(VIP.walkway)
  const walkZ = rowFrontZ(VIP.walkway) - 0.08
  railing(bag, 'dark', [[vipL, walkY, walkZ], [vipR, walkY, walkZ]], 0.85, 1.8)
  // low side rails flanking the 20 raised sage VIP seats (rows 7-10)
  const vipMid = blockMiddle(4)
  const halfRaised = (VIP.seats / 2) * SEAT + 0.16
  for (const sx of [vipMid - halfRaised, vipMid + halfRaised]) {
    const line: V[] = [
      [sx, rowFloorY(VIP.raised), rowFrontZ(VIP.raised)],
      [sx, topY, topZ],
    ]
    railing(bag, 'dark', line, 0.68, 1.6)
  }

  // block A-1 entrance pit walls (~1 m above tier) and dark railing around missing rows 1-3
  const pitMid = blockMiddle(1)
  const pitL = pitMid - (PIT.cols / 2 - PIT.from + 0.25) * SEAT
  const pitR = pitMid + (PIT.to - PIT.cols / 2 + 0.75) * SEAT
  const pitFrontZ = STAND.wallZ - 0.02
  const pitBackZ = rowFrontZ(PIT.rows + 1)
  const pitWallTop = rowFloorY(PIT.rows) + 0.95
  const pitD = pitFrontZ - pitBackZ

  // white concrete pit walls (left, right, back)
  bag.box('white', [(pitL + pitR) / 2, pitWallTop / 2, pitBackZ], pitR - pitL + 0.2, pitWallTop, 0.2)
  bag.box('white', [pitL, pitWallTop / 2, (pitFrontZ + pitBackZ) / 2], 0.2, pitWallTop, pitD)
  bag.box('white', [pitR, pitWallTop / 2, (pitFrontZ + pitBackZ) / 2], 0.2, pitWallTop, pitD)
  // dark railing along top of pit walls
  railing(bag, 'dark', [
    [pitL, pitWallTop, pitFrontZ - 0.15],
    [pitL, pitWallTop, pitBackZ],
    [pitR, pitWallTop, pitBackZ],
    [pitR, pitWallTop, pitFrontZ - 0.15],
  ], 0.55, 2.0)

  // trim seal along top of front fascia edge to keep roof edge tight
  bag.beam('darkGreen', [ROOF.xMin, roofY(ROOF.frontZ) + ROOF.fasciaH - 0.06, ROOF.frontZ + 0.01], [ROOF.xMax, roofY(ROOF.frontZ) + ROOF.fasciaH - 0.06, ROOF.frontZ + 0.01], 0.05)
}
