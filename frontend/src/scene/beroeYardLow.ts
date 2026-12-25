import { FAR_ENDS, TIERS } from '../demo/beroe'
import { tierBack, tierTop } from '../stadium/geometry'
import { flatRect, flatShape, FRONT_H, GROUND, ringPt, S_EAST_END, S_WEST_START } from './beroeYardKit'
import { uvOf } from './beroeYardTex'
import type { ClubBag } from './minyorClubKit'

const [X_W, X_E] = FAR_ENDS

/** low south side between FAR_ENDS: front wall, walk, white annex, small 5-row green stand, old hall */
function lowSide(bag: ClubBag) {
  const zFront = 52.4
  const span = X_E - X_W
  const cx = (X_W + X_E) / 2

  // concrete front wall (y GROUND..1.5) and concrete walk (z 52.4..55.5, y = 1.5) between FAR_ENDS
  bag.box('concrete', [cx, (FRONT_H + GROUND) / 2, zFront + 0.15], span + 0.2, FRONT_H - GROUND, 0.35)
  bag.box('concrete', [cx, (FRONT_H + GROUND) / 2, 54.0], span + 0.4, FRONT_H - GROUND, 3.2)

  // close the back and free inner end cheeks of the two S blocks (V-8 at x=24.5, 6 rows; V-9 at x=-25, 5 rows)
  const sEast = { ...TIERS.ring, rows: 6 }
  const sWest = { ...TIERS.ring, rows: 5 }
  for (const [s0, s1, endS, prof, xEnd] of [
    [0, S_EAST_END, S_EAST_END, sEast, X_E],
    [S_WEST_START, 1, S_WEST_START, sWest, X_W],
  ] as const) {
    const back = tierBack(prof)
    const top = tierTop(prof)
    const a = ringPt('S', s0, back, GROUND)
    const b = ringPt('S', s1, back, GROUND)
    const c = ringPt('S', s1, back, top + 0.1)
    const d = ringPt('S', s0, back, top + 0.1)
    bag.quad('concrete', a, b, c, d)
    // asphalt walk behind the two S blocks + grass bank behind it
    const p0 = ringPt('S', s0, back, top + 0.05)
    const p1 = ringPt('S', s1, back, top + 0.05)
    const q0 = ringPt('S', s0, back + 4.2, top + 0.05)
    const q1 = ringPt('S', s1, back + 4.2, top + 0.05)
    bag.quad('asphalt', p0, p1, q1, q0)
    bag.quad('bank', q0, q1, ringPt('S', s1, back + 14, GROUND), ringPt('S', s0, back + 14, GROUND))
    // free end cheek wall closing the side facing FAR_ENDS
    bag.quad('concrete', [xEnd, GROUND, zFront], [xEnd, GROUND, 55.4 + back], [xEnd, top + 0.2, 55.4 + back], [xEnd, FRONT_H, zFront])
    void endS
  }

  // long white flat-roofed annex: x -25..18, z 55..62, ~3.5 m high above walk (y 1.5..5.0)
  const annexH = 3.55
  const annexTop = FRONT_H + annexH
  bag.box('white', [-3.5, (annexTop + GROUND) / 2, 58.5], 43, annexTop - GROUND, 7)
  bag.box('asphalt', [-3.5, annexTop + 0.06, 58.5], 43.3, 0.14, 7.3)
  bag.box('concrete', [-3.5, annexTop + 0.18, 55.02], 43.3, 0.2, 0.18)
  // big club panels on the annex pitch-side wall (z = 55)
  for (let i = 0; i < 4; i++) {
    const px = -24 + i * 10.4 + 5.0
    const name = i % 2 === 0 ? 'annexA' : 'annexB'
    bag.card('board', [px, FRONT_H + 1.9, 54.93], 9.8, 2.35, Math.PI, uvOf(name))
  }
  // side club panel facing east toward the small green stand (br-DSC07958.jpg) & west door/trim
  bag.card('board', [18.08, FRONT_H + 1.9, 57.6], 2.8, 2.35, Math.PI / 2, uvOf('boardLeft'))
  bag.box('dark', [-25.05, FRONT_H + 1.1, 57.2], 0.08, 2.1, 1.3)
  bag.box('glass', [-25.05, FRONT_H + 2.1, 59.8], 0.08, 1.0, 2.2)

  // small green steel 5-row stand: x 18..24, z 55..60.4, green and white chairs, stairs with green rails (br-DSC07958.jpg)
  const stX0 = 18.2
  const stX1 = 23.6
  const stRows = 5
  const stZ0 = 55.4
  const stDepth = 0.88
  const stRise = 0.44
  // green corrugated cabinet under the rear rows & backed rear banner above the top row
  bag.box('sheetGreen', [19.4, FRONT_H + 0.8, 59.0], 2.2, 1.6, 2.4)
  bag.box('sheetGreen', [21.1, FRONT_H + 3.02, 60.48], 5.65, 1.12, 0.1)
  bag.card('board', [21.1, FRONT_H + 3.02, 60.4], 5.6, 1.08, Math.PI, uvOf('club'))
  for (let r = 0; r < stRows; r++) {
    const rz = stZ0 + r * stDepth
    const ry = FRONT_H + 0.35 + r * stRise
    // green steel deck and supporting legs
    bag.box('greenSteel', [(stX0 + stX1) / 2, ry, rz + stDepth / 2], stX1 - stX0, 0.08, stDepth)
    for (const lx of [stX0 + 0.2, (stX0 + stX1) / 2, stX1 - 0.2]) {
      bag.beam('greenSteel', [lx, FRONT_H, rz + stDepth - 0.1], [lx, ry, rz + stDepth - 0.1], 0.07)
    }
    // 10 green and white plastic chairs along each row (non-raycastable merged boxes)
    for (let c = 0; c < 10; c++) {
      const sx = stX0 + 0.35 + c * 0.51
      const mat = (c + r * 2) % 4 < 2 ? 'white' : 'chairGreen'
      bag.box(mat, [sx, ry + 0.16, rz + 0.36], 0.4, 0.07, 0.38)
      bag.box(mat, [sx, ry + 0.36, rz + 0.56], 0.4, 0.36, 0.07)
    }
    // stair tread on east side (x 23.6..24.4)
    bag.box('greenSteel', [24.0, ry - 0.12, rz + stDepth / 2], 0.82, 0.07, stDepth * 0.85)
  }
  // green steel handrails on both sides and top of the small stand
  for (const rx of [stX0, stX1, 24.42]) {
    bag.beam('greenSteel', [rx, FRONT_H + 1.15, stZ0], [rx, FRONT_H + 1.15 + stRows * stRise, stZ0 + stRows * stDepth], 0.055)
    bag.beam('greenSteel', [rx, FRONT_H, stZ0], [rx, FRONT_H + 1.15, stZ0], 0.055)
    bag.beam('greenSteel', [rx, FRONT_H, stZ0 + stRows * stDepth], [rx, FRONT_H + 1.15 + stRows * stRise, stZ0 + stRows * stDepth], 0.055)
  }
  bag.beam('greenSteel', [stX0, FRONT_H + 1.15 + stRows * stRise, stZ0 + stRows * stDepth], [24.42, FRONT_H + 1.15 + stRows * stRise, stZ0 + stRows * stDepth], 0.055)
  // concrete platform under the small stand down to ground
  bag.box('concrete', [21.3, (FRONT_H + GROUND) / 2, 58.2], 6.6, FRONT_H - GROUND, 5.8)

  // old hall behind the annex: x -13..17, z 62..76, stone ground floor + arch, plaster upper + tall windows, crest panel, green roof ~9 m (sdb09.jpg)
  const hCx = 2
  const hW = 30
  const hZ0 = 62
  const hZ1 = 76
  const hD = hZ1 - hZ0
  const yStone = 3.1
  const yRoof = 8.4
  // rustic stone ground floor with horizontal masonry bands
  bag.box('stone', [hCx, (yStone + GROUND) / 2, (hZ0 + hZ1) / 2], hW, yStone - GROUND, hD)
  for (const sy of [0.35, 1.25, 2.15]) bag.box('stoneDark', [hCx, sy, hZ1 + 0.04], hW + 0.08, 0.08, 0.06)
  // projecting stone cornice ledge between ground and upper floor
  bag.box('concrete', [hCx, yStone + 0.14, (hZ0 + hZ1) / 2], hW + 0.4, 0.28, hD + 0.4)
  // upper plaster body
  bag.box('plaster', [hCx, (yStone + yRoof) / 2, (hZ0 + hZ1) / 2], hW - 0.3, yRoof - yStone, hD - 0.3)
  // projecting end wings (east x 11.8..17 and west x -13..-8) slightly proud on z = 76
  for (const [wx, ww] of [[-10.5, 5.2], [14.4, 5.4]]) {
    bag.box('stone', [wx, (yStone + GROUND) / 2, hZ1 + 0.25], ww, yStone - GROUND, 0.6)
    bag.box('plaster', [wx, (yStone + yRoof) / 2, hZ1 + 0.22], ww, yRoof - yStone, 0.55)
  }
  // arched stone niche & stone basin on the east end wing ground floor (sdb09.jpg)
  bag.box('dark', [14.4, 0.65, hZ1 + 0.56], 2.2, 2.05, 0.18)
  bag.box('dark', [14.4, 1.72, hZ1 + 0.56], 1.55, 0.72, 0.18)
  for (let i = 0; i < 9; i++) {
    const a = (Math.PI * i) / 8
    const ax = 14.4 + Math.cos(a) * 1.22
    const ay = 1.25 + Math.sin(a) * 1.1
    bag.box('stoneDark', [ax, ay, hZ1 + 0.62], 0.36, 0.4, 0.24)
  }
  bag.box('concrete', [14.4, 0.08, hZ1 + 0.72], 1.45, 0.48, 0.55)
  // green corner downpipe & framed east clerestory windows (sdb09.jpg)
  bag.beam('greenSteel', [16.95, GROUND, hZ1 + 0.58], [16.95, yRoof + 0.2, hZ1 + 0.58], 0.12)
  for (let i = 0; i < 4; i++) {
    const wz = 65 + i * 2.8
    bag.box('white', [16.98, 5.9, wz], 0.08, 1.55, 1.75)
    bag.box('glass', [17.03, 5.9, wz], 0.06, 1.32, 1.52)
    bag.box('white', [17.06, 5.9, wz], 0.04, 1.34, 0.06)
  }
  // big white panel with the crest on the hall's south-east and west ends (sdb09.jpg)
  bag.card('board', [14.4, 5.75, hZ1 + 0.55], 4.2, 4.4, 0, uvOf('hallCrest'))
  bag.card('board', [-10.5, 5.75, hZ1 + 0.55], 4.0, 4.2, 0, uvOf('hallCrest'))
  // six bays of tall multi-pane windows between pilasters with green caps on south and north facades
  for (let i = 0; i <= 6; i++) {
    const px = -7.6 + i * 3.16
    for (const pz of [hZ0 - 0.1, hZ1 + 0.1]) {
      bag.box('concrete', [px, (yStone + yRoof + 0.5) / 2, pz], 0.45, yRoof - yStone + 0.5, 0.4)
      bag.box('roofTeal', [px, yRoof + 0.42, pz], 0.62, 0.34, 0.52)
    }
    if (i < 6) {
      const wx = px + 1.58
      for (const [pz, dz] of [[hZ1 + 0.02, 0.06], [hZ0 - 0.02, -0.06]]) {
        bag.box('white', [wx, 5.75, pz], 2.35, 3.85, 0.08)
        bag.box('glass', [wx, 5.75, pz + dz], 2.08, 3.58, 0.06)
        for (const ox of [-0.36, 0.36]) bag.box('white', [wx + ox, 5.75, pz + dz * 1.4], 0.06, 3.6, 0.05)
        for (const oy of [-0.9, 0, 0.9]) bag.box('white', [wx, 5.75 + oy, pz + dz * 1.4], 2.1, 0.06, 0.05)
        bag.box('dark', [wx, 1.45, pz + dz * 1.5], 1.65, 1.55, 0.12)
      }
    }
  }
  // green sheet-metal hipped/pitched roof ~9 m (grid-google-z20.png)
  bag.box('roofTeal', [hCx, yRoof + 0.35, (hZ0 + hZ1) / 2], hW + 0.6, 0.45, hD + 0.6)
  bag.box('roofTeal', [hCx, yRoof + 0.85, (hZ0 + hZ1) / 2], hW - 2.4, 0.65, hD - 3.0)
}

/** brown-beige hall paving, car park behind main stand, and outer paving areas from satellite */
function outerGround(bag: ClubBag) {
  const yPave = GROUND + 0.045
  // brown-beige paving in front of the old hall (z 76..92, x -24..24) & dark side yards beside the hall
  flatRect(bag, 'hallPaving', -24, 76, 24, 92, yPave + 0.01)
  flatRect(bag, 'pavement', -25.5, 61.5, 25, 76, yPave)
  // grey asphalt car park strip behind the main building (z -108..-122, x -80..60)
  flatRect(bag, 'pavement', -80, -122, 60, -106.5, yPave)
  // additional outer paving pads shown in z-nw / z-ne / z-sw / z-se blending into Surroundings plaza
  const nwPad: [number, number][] = [[-116, -98], [-80, -118], [-80, -82], [-108, -70], [-118, -36]]
  bag.add('pavement', flatShape(nwPad, yPave, [], [80, 60]))
  const neRoad: [number, number][] = [[58, -112], [86, -96], [116, -54], [128, -10], [116, -6], [105, -44], [82, -74], [55, -94]]
  bag.add('pavement', flatShape(neRoad, yPave, [], [80, 60]))
  // south plaza apron connecting hall paving smoothly into Surroundings
  const southApron: [number, number][] = [[-24, 92], [24, 92], [30, 104], [-30, 104]]
  bag.add('pavement', flatShape(southApron, yPave, [], [80, 60]))
}

export function buildLow(bag: ClubBag) {
  lowSide(bag)
  outerGround(bag)
}
