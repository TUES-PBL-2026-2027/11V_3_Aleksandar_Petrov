import { ROOF } from '../demo/beroe'
import { block, C, GIRDERS, GROUND, LOWER_ROOF, lowerRoofAt, type MainPiles, prism, v } from './beroeMainKit'

/** soft textured additive up/down sconce light wash on the -z face of a white pilaster (no light) */
function sconceGlow(glow: MainPiles['glow'], x: number, y: number, z: number, halfW: number, reach: number) {
  glow.quad(
    v(x + halfW, y - reach, z),
    v(x - halfW, y - reach, z),
    v(x - halfW, y + reach, z),
    v(x + halfW, y + reach, z),
    '#ffffff',
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )
}

/** item 6: main stand rear building, modernized black-and-white facade, west entrance block, side walls & low side buildings */
export function buildFacade({ wall, solid, metal, glass, warm, entrance, glow }: MainPiles) {
  const [x0, x1] = [-50, ROOF.x[1]] // -50..43.5
  const [zFront, zBack] = [ROOF.z[1], ROOF.back] // -91..-106.5
  const yBackTop = LOWER_ROOF.y1 // 17.2
  const entSplit = -36 // west entrance block is x = -50..-36 (14 m wide, right end seen from car park)

  // --- main rear facade wall (x = -36..43.5, facing -z at z = -106.5) ---
  block(solid, entSplit, x1, GROUND, yBackTop, zBack, zBack + 0.45, C.black)
  block(solid, entSplit, x1, yBackTop - 1.0, yBackTop + 0.22, zBack - 0.14, zBack + 0.45, C.charcoal)

  // two bands of dark windows across the pilaster bays (y 5.2..10.2 and 11.0..15.6)
  for (const [wy0, wy1] of [[5.2, 10.2], [11.0, 15.6]] as const) {
    block(glass, entSplit + 0.3, x1 - 0.3, wy0, wy1, zBack - 0.12, zBack + 0.04)
    const midY = (wy0 + wy1) / 2
    block(solid, entSplit + 0.3, x1 - 0.3, midY - 0.07, midY + 0.07, zBack - 0.16, zBack - 0.06, C.charcoal)
  }
  block(solid, entSplit, x1, 10.2, 11.0, zBack - 0.14, zBack + 0.06, C.charcoal)
  block(solid, entSplit, x1, 4.7, 5.2, zBack - 0.18, zBack + 0.06, C.charcoal)

  // white buttress pilasters every ~4 m: lower third slanted outwards, vertical above, alternating 2/3 & full height
  const facadePilasters = GIRDERS.filter((x) => x > entSplit + 0.8)
  facadePilasters.forEach((px, idx) => {
    const tall = idx % 2 === 0
    const topY = tall ? yBackTop - 0.65 : 11.6
    const zBaseOut = zBack - 1.75
    const zShaftOut = zBack - 1.15
    const outline: [number, number][] = [
      [zBack + 0.05, GROUND],
      [zBaseOut, GROUND],
      [zBaseOut, 0.35],
      [zShaftOut, 5.2],
      [zShaftOut, topY],
      [zBack + 0.05, topY],
    ]
    prism(solid, outline, px - 0.33, px + 0.33, C.white)
    if (idx < facadePilasters.length - 1) {
      const mx = (px + facadePilasters[idx + 1]) / 2
      block(solid, mx - 0.06, mx + 0.06, 5.2, 15.6, zBack - 0.16, zBack - 0.06, C.charcoal)
    }
    // up/down warm sconce housing + smooth textured additive wash on each pilaster's outer (-z) face
    const lampY = tall ? 12.6 : 10.1
    block(solid, px - 0.08, px + 0.08, lampY - 0.14, lampY + 0.14, zShaftOut - 0.12, zShaftOut, C.charcoal)
    sconceGlow(glow, px, lampY, zShaftOut - 0.035, 0.34, tall ? 3.2 : 2.3)
  })

  // --- west entrance block (x = -50..-36, 14 m wide, full height, standing out) ---
  const [ex0, ex1] = [x0, entSplit]
  const eOut = zBack - 1.85
  const eTop = yBackTop + 0.55
  block(solid, ex0, ex1, GROUND, eTop - 0.2, zBack - 0.35, zBack + 0.45, C.black)

  // thick white outer portal frame (west leg, east leg, top beam)
  block(solid, ex0, ex0 + 0.95, GROUND, eTop, eOut, zBack + 0.2, C.white)
  block(solid, ex1 - 0.95, ex1, GROUND, eTop, eOut, zBack + 0.2, C.white)
  block(solid, ex0, ex1, eTop - 1.05, eTop, eOut, zBack + 0.2, C.white)

  // black horizontal canopy / lintel over the ground floor
  block(solid, ex0 - 0.15, ex1 + 0.35, 3.75, 4.55, eOut - 0.55, zBack, C.black)

  // ground floor: four white square piers, warm-lit glazed entrance doors & warm lobby (facade2607.jpg)
  for (const px of [ex0 + 0.48, -45.4, -40.4, ex1 - 0.48]) {
    block(solid, px - 0.45, px + 0.45, GROUND, 3.75, eOut, eOut + 0.92, C.white)
  }
  // warm lobby interior with subtle depth (brighter ceiling band, darker lower floor like facade2607.jpg)
  block(warm, ex0 + 0.95, -45.85, 0.02, 2.7, zBack - 0.95, zBack - 0.85, '#8a6f48')
  block(warm, ex0 + 0.95, -45.85, 2.7, 3.72, zBack - 0.95, zBack - 0.85, '#d4b37e')
  block(warm, -44.95, -40.85, 0.02, 2.7, zBack - 0.95, zBack - 0.85, '#9d8054')
  block(warm, -44.95, -40.85, 2.7, 3.72, zBack - 0.95, zBack - 0.85, '#e2c590')
  // white aluminum door frames & interior floor plinth
  block(solid, ex0 + 0.95, -40.85, GROUND, 0.06, zBack - 1.05, zBack - 0.8, C.charcoal)
  for (const mx of [-49.0, -47.4, -45.9, -44.9, -43.55, -42.2, -40.9]) {
    block(solid, mx - 0.055, mx + 0.055, 0.02, 3.72, zBack - 1.06, zBack - 0.94, C.white)
  }
  block(solid, -44.95, -40.85, 2.35, 2.45, zBack - 1.06, zBack - 0.94, C.white)
  // east ground bay (-39.95..-36.95): matte dark grey doors
  block(solid, -39.95, ex1 - 0.95, GROUND, 3.75, zBack - 1.05, zBack - 0.35, '#2d3034')

  // upper recessed dark curtain wall (y 4.55..eTop - 1.05) + warm lit double-height west stair lobby
  block(glass, -46.25, ex1 - 0.95, 4.55, eTop - 1.05, zBack - 0.95, zBack - 0.8)
  block(glass, ex0 + 0.95, -46.25, 10.6, eTop - 1.05, zBack - 0.95, zBack - 0.8)
  // warm lit west stair lobby (right side in facade2607.jpg, x = -49.05..-46.25, y = 4.55..10.6)
  block(warm, ex0 + 0.95, -46.25, 4.55, 8.6, zBack - 0.92, zBack - 0.82, '#7d6848')
  block(warm, ex0 + 0.95, -46.25, 8.6, 10.6, zBack - 0.92, zBack - 0.82, '#bfa06e')
  // interior stair & landing bars visible inside the warm lobby window
  block(solid, ex0 + 1.05, -46.3, 7.2, 7.45, zBack - 0.98, zBack - 0.9, '#3d362c')
  solid.beam(v(-48.9, 4.6, zBack - 0.95), v(-46.4, 7.2, zBack - 0.95), 0.14, 0.18, '#3d362c')
  // horizontal spandrel & vertical mullions across entrance glazing
  block(solid, ex0 + 0.95, ex1 - 0.95, 10.6, 11.75, zBack - 1.08, zBack - 0.82, C.black)
  for (const mx of [-47.6, -46.25, -43.0, -39.8, -38.4]) {
    block(solid, mx - 0.08, mx + 0.08, 4.55, eTop - 1.05, zBack - 1.08, zBack - 0.88, C.charcoal)
  }

  // central projecting white panel with backlit crest & glowing green "ЕДИН ГРАД ЕДИН ОТБОР"
  const [px0, px1] = [-46.2, -39.8]
  const [py0, py1] = [4.65, 13.5]
  const pz = eOut + 0.1
  block(solid, px0, px1, py0, py1, pz, zBack - 0.75, '#7c8790')
  entrance.quad(
    v(px1, py0, pz - 0.03),
    v(px0, py0, pz - 0.03),
    v(px0, py1, pz - 0.03),
    v(px1, py1, pz - 0.03),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )

  // --- closed east and west side walls of main building (z = -91..-106.5) ---
  const sideOutline: [number, number][] = [
    [zFront, GROUND],
    [zBack, GROUND],
    [zBack, yBackTop],
    [LOWER_ROOF.z0, LOWER_ROOF.y0],
    [zFront, ROOF.under[1]],
  ]
  prism(solid, sideOutline, x0, x0 + 0.45, C.offWhite)
  prism(solid, sideOutline, x1 - 0.45, x1, C.offWhite)
  block(wall, x0 - 0.04, x0 + 0.46, GROUND, 5.5, zBack, zFront, C.concrete)
  block(wall, x1 - 0.46, x1 + 0.04, GROUND, 5.5, zBack, zFront, C.concrete)

  // east side wall old bay of windows under the roofline (sdb10.jpg, x = 43.5)
  block(solid, x1 - 0.05, x1 + 0.12, 12.6, 15.8, -103.5, -92.5, C.grey)
  block(glass, x1 + 0.06, x1 + 0.16, 12.85, 15.55, -103.2, -97.6)
  block(warm, x1 + 0.06, x1 + 0.16, 12.85, 15.55, -97.6, -92.8, '#9c5a34')
  for (let z = -103.2; z <= -92.7; z += 1.73) {
    block(solid, x1 + 0.12, x1 + 0.22, 12.8, 15.6, z - 0.06, z + 0.06, C.white)
  }
  for (const [sx, dir] of [[x0, -1], [x1, 1]] as const) {
    for (const wy of [6.8, 10.2]) {
      for (const wz of [-103, -99, -95]) {
        block(solid, sx + dir * 0.02, sx + dir * 0.09, wy - 0.08, wy + 1.58, wz - 1.25, wz + 1.25, C.grey)
        block(glass, sx + dir * 0.07, sx + dir * 0.13, wy, wy + 1.5, wz - 1.15, wz + 1.15)
      }
    }
  }

  // --- low side building at the west (x -81..-52, z -100..-91, ~5 m, grey sheet roof) ---
  const [wx0, wx1, wz0, wz1, wy] = [-81, -52, -100, -91, 5.0]
  block(solid, wx0, wx1, GROUND, wy, wz0, wz1, '#d2d4cf')
  metal.quad(v(wx0 - 0.2, wy + 0.15, wz1 + 0.2), v(wx1 + 0.2, wy + 0.15, wz1 + 0.2), v(wx1 + 0.2, wy + 0.55, wz0 - 0.2), v(wx0 - 0.2, wy + 0.55, wz0 - 0.2), '#a5adb2')
  for (let x = wx0 + 3.5; x < wx1 - 2; x += 5.5) {
    block(solid, x - 1.6, x + 1.6, GROUND, 3.1, wz0 - 0.06, wz0 + 0.04, C.charcoal)
    block(glass, x - 1.1, x + 1.1, 3.4, 4.4, wz0 - 0.06, wz0 + 0.04)
    block(glass, x - 1.1, x + 1.1, 2.8, 4.0, wz1 - 0.04, wz1 + 0.06)
  }

  // --- low side building at the east (x 44..57, z -101..-93, ~4 m, rust-red and white roof) ---
  const [ax0, ax1, az0, az1, ay] = [44, 57, -101, -93, 4.0]
  block(solid, ax0, ax1, GROUND, ay, az0, az1, '#c8c4b8')
  const strips = 5
  const sw = (ax1 - ax0 + 0.4) / strips
  for (let i = 0; i < strips; i++) {
    const sx0 = ax0 - 0.2 + i * sw
    const sx1 = sx0 + sw
    const col = i % 2 === 0 ? C.rust : '#c9c6be'
    metal.quad(v(sx0, ay + 0.15, az1 + 0.2), v(sx1, ay + 0.15, az1 + 0.2), v(sx1, ay + 0.45, az0 - 0.2), v(sx0, ay + 0.45, az0 - 0.2), col)
  }
  for (const dx of [46.5, 51, 54.5]) {
    block(glass, dx - 0.9, dx + 0.9, 1.8, 3.1, az0 - 0.06, az0 + 0.04)
  }

  block(solid, x0, x1, lowerRoofAt(-98) - 0.25, lowerRoofAt(-98) - 0.1, -98.1, -97.9, C.grey)
}
