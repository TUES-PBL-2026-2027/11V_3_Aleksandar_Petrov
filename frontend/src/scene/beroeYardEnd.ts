import { BARE, TIERS } from '../demo/beroe'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { GROUND, ringPt, sweepRibbon, tube } from './beroeYardKit'
import { uvOf, type BoardRect } from './beroeYardTex'
import type { ClubBag, V } from './minyorClubKit'

const B = TIERS.bare
const D_FRONT = tierFront(B)
const D_BACK = tierBack(B)
const Y_TOP = tierTop(B)
const S_SW0 = BARE.south / 90
const S_SW1 = (90 - BARE.gap) / 90
const S_NW0 = BARE.gap / 90
const S_NW1 = BARE.north / 90

/** position along the bare terrace parameterized by t in [0, 1] from south (left seen from pitch) to north (right) */
function barePt(t: number, d: number, y: number): V {
  const degSouth = 90 - BARE.south
  const degNorth = BARE.north
  const deg = -degSouth + (degSouth + degNorth) * t
  if (deg <= 0) return ringPt('SW', (90 + deg) / 90, d, y)
  return ringPt('NW', deg / 90, d, y)
}

/** lower entrance opening in BARE.gap and stepped concrete rows closing its upper half */
function centerGap(bag: ClubBag) {
  const split = 7
  const dSplit = rowDepth(B, split)
  const ySplit = rowHeight(B, split)
  // dark tunnel opening in lower half (rows 0..6) with concrete cheeks and lintel slab
  const aL = ringPt('SW', S_SW1, D_FRONT, B.h0 - B.fascia)
  const aR = ringPt('NW', S_NW0, D_FRONT, B.h0 - B.fascia)
  const bL = ringPt('SW', S_SW1, dSplit, B.h0 - B.fascia)
  const bR = ringPt('NW', S_NW0, dSplit, B.h0 - B.fascia)
  const tL = ringPt('SW', S_SW1, dSplit, ySplit)
  const tR = ringPt('NW', S_NW0, dSplit, ySplit)
  // dark entrance interior (back wall, floor, side cheeks)
  bag.quad('dark', bL, bR, tR, tL)
  bag.quad('dark', aL, aR, bR, bL)
  bag.quad('bareConcrete', aL, bL, tL, ringPt('SW', S_SW1, D_FRONT, B.h0))
  bag.quad('bareConcrete', aR, bR, tR, ringPt('NW', S_NW0, D_FRONT, B.h0))
  // lintel deck over the portal entrance (rows 4..7) with low green safety rail
  const dLin = rowDepth(B, 4)
  const lL = ringPt('SW', S_SW1, dLin, ySplit)
  const lR = ringPt('NW', S_NW0, dLin, ySplit)
  bag.quad('bareConcrete', lL, lR, tR, tL)
  bag.quad('bareConcrete', ringPt('SW', S_SW1, dLin, ySplit - 0.45), ringPt('NW', S_NW0, dLin, ySplit - 0.45), lR, lL)
  bag.beam('greenSteel', [lL[0] + 0.1, ySplit + 0.9, lL[2]], [lR[0] + 0.1, ySplit + 0.9, lR[2]], 0.055)
  for (const k of [0.1, 0.5, 0.9]) {
    const x = lL[0] + (lR[0] - lL[0]) * k + 0.1
    const z = lL[2] + (lR[2] - lL[2]) * k
    bag.beam('greenSteel', [x, ySplit, z], [x, ySplit + 0.94, z], 0.055)
  }
  // close upper half (rows 7..18) with matching stepped concrete treads and risers
  for (let r = split; r < B.rows; r++) {
    const d0 = rowDepth(B, r)
    const d1 = rowDepth(B, r + 1)
    const y = rowHeight(B, r)
    const yPrev = r === split ? ySplit : rowHeight(B, r - 1)
    const p0L = ringPt('SW', S_SW1, d0, yPrev)
    const p0R = ringPt('NW', S_NW0, d0, yPrev)
    const p1L = ringPt('SW', S_SW1, d0, y)
    const p1R = ringPt('NW', S_NW0, d0, y)
    const p2L = ringPt('SW', S_SW1, d1, y)
    const p2R = ringPt('NW', S_NW0, d1, y)
    bag.quad('bareConcrete', p0L, p0R, p1R, p1L)
    bag.quad('bareConcrete', p1L, p1R, p2R, p2L)
  }
}

/** pale steel crush barriers (two horizontal tubes, posts every 2 m) along every second row */
function barriers(bag: ClubBag) {
  for (let r = 1; r < B.rows - 1; r += 2) {
    const d = rowDepth(B, r) + 0.12
    const y = rowHeight(B, r)
    const spans: [number, number][] = r < 7 ? [[0.06, 0.43], [0.57, 0.94]] : [[0.06, 0.94]]
    for (const [t0, t1] of spans) {
      const n = Math.max(2, Math.round(((t1 - t0) * 32) / 2))
      const pts = Array.from({ length: n + 1 }, (_, i) => barePt(t0 + ((t1 - t0) * i) / n, d, y))
      for (let i = 0; i < pts.length; i++) {
        const [x, , z] = pts[i]
        bag.beam('paleSteel', [x, y, z], [x, y + 1.04, z], 0.055)
        if (i > 0) {
          const [px, , pz] = pts[i - 1]
          bag.beam('paleSteel', [px, y + 0.54, pz], [x, y + 0.54, z], 0.05)
          bag.beam('paleSteel', [px, y + 1.02, pz], [x, y + 1.02, z], 0.055)
        }
      }
    }
  }
}

/** front 3 m concrete wall apron, rusty-grey bent bar fence (~2.2 m), stepped side walls and back wall with panels + fan text */
function terraceShell(bag: ClubBag) {
  // close front wall down to walk/ground and bridge concrete apron forward to the ring walk
  const pairsApron: [V, V][] = []
  const pairsFront: [V, V][] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    pairsApron.push([barePt(t, 7.6, 4.15), barePt(t, D_FRONT + 0.1, 4.15)])
    pairsFront.push([barePt(t, D_FRONT, GROUND), barePt(t, D_FRONT, B.h0 - B.fascia + 0.2)])
  }
  sweepRibbon(bag, 'concrete', pairsApron, 10)
  sweepRibbon(bag, 'concrete', pairsFront, 10)
  // front wall closing across the center gap
  bag.quad('bareConcrete', ringPt('SW', S_SW1, D_FRONT, 4.0), ringPt('NW', S_NW0, D_FRONT, 4.0), ringPt('NW', S_NW0, D_FRONT, B.h0), ringPt('SW', S_SW1, D_FRONT, B.h0))

  // rusty-grey bar fence ~2.2 m on top of front wall, bent slightly forward at top
  const fPts = Array.from({ length: 17 }, (_, i) => i / 16)
  for (let i = 1; i < fPts.length; i++) {
    const [t0, t1] = [fPts[i - 1], fPts[i]]
    const u0 = (i - 1) * 1.15
    const u1 = i * 1.15
    bag.quad('rustyFence', barePt(t0, D_FRONT + 0.05, B.h0), barePt(t1, D_FRONT + 0.05, B.h0), barePt(t1, D_FRONT + 0.05, B.h0 + 1.75), barePt(t0, D_FRONT + 0.05, B.h0 + 1.75), [u0, 0, u1, 0.8])
    bag.quad('rustyFence', barePt(t0, D_FRONT + 0.05, B.h0 + 1.75), barePt(t1, D_FRONT + 0.05, B.h0 + 1.75), barePt(t1, D_FRONT - 0.25, B.h0 + 2.2), barePt(t0, D_FRONT - 0.25, B.h0 + 2.2), [u0, 0.8, u1, 1])
  }
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    bag.beam('rustySteel', barePt(t, D_FRONT + 0.05, B.h0), barePt(t, D_FRONT + 0.05, B.h0 + 1.75), 0.07)
    bag.beam('rustySteel', barePt(t, D_FRONT + 0.05, B.h0 + 1.75), barePt(t, D_FRONT - 0.25, B.h0 + 2.2), 0.07)
  }

  // stepped slanted side walls at SW 76.5° and NW 13.7°, closing sides solidly down to ground + rail fences
  for (const [slot, s] of [['SW', S_SW0], ['NW', S_NW1]] as [SlotId, number][]) {
    for (let r = 0; r < B.rows; r += 3) {
      const last = Math.min(B.rows, r + 3)
      const d0 = rowDepth(B, r)
      const d1 = rowDepth(B, last)
      const top = rowHeight(B, last - 1) + 0.9
      bag.beam('concrete', ringPt(slot, s, d0, (top + GROUND) / 2), ringPt(slot, s, d1, (top + GROUND) / 2), 0.45, top - GROUND)
      bag.beam('paleSteel', ringPt(slot, s, d0, top + 0.95), ringPt(slot, s, d1, top + 0.95), 0.055)
      bag.beam('paleSteel', ringPt(slot, s, d0, top), ringPt(slot, s, d0, top + 0.98), 0.055)
    }
    bag.beam('concrete', ringPt(slot, s, D_FRONT, (B.h0 + 0.7 + GROUND) / 2), ringPt(slot, s, B.d0, (B.h0 + 0.7 + GROUND) / 2), 0.45, B.h0 + 0.7 - GROUND)
  }

  // back wall behind the last row (y = Y_TOP..Y_TOP+2.15, closed down to GROUND)
  const wallTop = Y_TOP + 2.15
  const backPairs: [V, V][] = []
  const bankPairs: [V, V][] = []
  const topPairs: [V, V][] = []
  for (let i = 0; i <= 16; i++) {
    const t = i / 16
    backPairs.push([barePt(t, D_BACK, GROUND), barePt(t, D_BACK, wallTop)])
    topPairs.push([barePt(t, D_BACK - 0.05, wallTop), barePt(t, D_BACK + 0.5, wallTop)])
    bankPairs.push([barePt(t, D_BACK + 0.4, Y_TOP + 0.2), barePt(t, D_BACK + 26, GROUND)])
  }
  sweepRibbon(bag, 'concrete', backPairs, 10)
  sweepRibbon(bag, 'concrete', topPairs, 10)
  sweepRibbon(bag, 'bank', bankPairs, 14)

  // lower back wall strip: traced hand-painted "БЕРОЕ 1916" (left/+z) and "ЗАВИНАГИ" (right/-z)
  for (let i = 1; i <= 16; i++) {
    const [t0, t1] = [(i - 1) / 16, i / 16]
    bag.quad('graffiti', barePt(t0, D_BACK - 0.08, Y_TOP + 0.04), barePt(t1, D_BACK - 0.08, Y_TOP + 0.04), barePt(t1, D_BACK - 0.08, Y_TOP + 1.02), barePt(t0, D_BACK - 0.08, Y_TOP + 1.02), [t0, 0, t1, 1])
  }
  // upper back wall strip: printed club panels
  const topPanels: BoardRect[] = ['club', 'town', 'year', 'crestBar', 'darkBar', 'club', 'town']
  topPanels.forEach((name, i) => {
    const [t0, t1] = [i / topPanels.length, (i + 1) / topPanels.length]
    const [u0, v0, u1, v1] = uvOf(name)
    for (let k = 0; k < 2; k++) {
      const [a, b] = [t0 + ((t1 - t0) * k) / 2, t0 + ((t1 - t0) * (k + 1)) / 2]
      const [ua, ub] = [u0 + ((u1 - u0) * k) / 2, u0 + ((u1 - u0) * (k + 1)) / 2]
      bag.quad('board', barePt(a, D_BACK - 0.1, Y_TOP + 1.06), barePt(b, D_BACK - 0.1, Y_TOP + 1.06), barePt(b, D_BACK - 0.1, Y_TOP + 2.06), barePt(a, D_BACK - 0.1, Y_TOP + 2.06), [ua, v0, ub, v1])
    }
  })

  // three thin 14 m flagpoles in front of the bare terrace on concrete plinths (two left, one right like sdb03.jpg)
  for (const t of [0.16, 0.31, 0.72]) {
    const [x, , z] = barePt(t, D_FRONT - 0.55, 0)
    bag.box('concrete', [x, 4.7, z], 0.38, 1.2, 0.38)
    tube(bag, 'paleSteel', [x, 5.3 + 7, z], 0.065, 14, { sides: 8, rTop: 0.038 })
  }
}

/** concrete scoreboard box (22.5 x 7.6 x 2.5 m, bottom y 18.5, centre x -121, z 0) on 4 slanted brackets */
export const SCOREBOARD = { x: -121, yBottom: 18.5, w: 22.5, h: 7.6, d: 2.5 }

function scoreboard(bag: ClubBag) {
  const { x, yBottom, w, h, d } = SCOREBOARD
  const yMid = yBottom + h / 2
  const frame = 0.55
  const xFront = x + d / 2
  const xBack = x - d / 2

  // four slanted concrete brackets rising from behind the terrace + grounded rear piers
  for (const z of [-8.2, -2.75, 2.75, 8.2]) {
    bag.box('concrete', [-125.4, (16.4 + GROUND) / 2, z], 1.3, 16.4 - GROUND, 0.85)
    bag.beam('concrete', [-125.2, 15.2, z], [x + 0.3, yBottom + 0.15, z], 0.85, 1.4)
    bag.beam('concrete', [-125.2, 17.6, z], [xBack + 0.2, yBottom + 1.6, z], 0.85, 1.1)
  }

  // outer concrete frame box: top, bottom, left/right cheeks and closed back
  bag.box('concrete', [x, yBottom + frame / 2, 0], d, frame, w)
  bag.box('concrete', [x, yBottom + h - frame / 2, 0], d, frame, w)
  bag.box('concrete', [x, yMid, -w / 2 + frame / 2], d, h, frame)
  bag.box('concrete', [x, yMid, w / 2 - frame / 2], d, h, frame)
  bag.box('concrete', [xBack + 0.2, yMid, 0], 0.4, h, w)

  // vertical concrete stiffening ribs on the closed back + rear maintenance ladder
  for (const z of [-9.5, -5.7, -1.9, 1.9, 5.7, 9.5]) bag.box('concrete', [xBack - 0.16, yMid, z], 0.34, h - 0.3, 0.32)
  for (const z of [-0.3, 0.3]) bag.beam('darkSteel', [-124.2, Y_TOP + 0.1, z], [xBack - 0.25, yMid + 1, z], 0.06)
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    const lx = -124.2 + (xBack - 0.25 - -124.2) * t
    const ly = Y_TOP + 0.3 + (yMid + 0.8 - Y_TOP - 0.3) * t
    bag.beam('darkSteel', [lx, ly, -0.3], [lx, ly, 0.3], 0.04)
  }

  // inside front: left 37% (+z) printed club panel, right 63% (-z) black LED field (screen drawn in BeroeYard.tsx)
  const inW = w - 2 * frame
  const inH = h - 2 * frame
  const leftW = inW * 0.37
  const rightW = inW - leftW
  const splitZ = w / 2 - frame - leftW
  const xFace = xFront - 0.35

  // dark recess behind everything
  bag.box('dark', [xFace - 0.18, yMid, 0], 0.25, inH, inW)
  // left 37% club panel facing +x
  bag.card('board', [xFace, yMid, splitZ + leftW / 2], leftW - 0.12, inH - 0.12, Math.PI / 2, uvOf('boardLeft'))
  // divider rib and subtle vertical LED matrix ribs on the dark side
  bag.box('darkSteel', [xFace + 0.02, yMid, splitZ], 0.14, inH, 0.16)
  for (let i = 1; i < 6; i++) {
    const mz = -w / 2 + frame + (rightW * i) / 6
    bag.box('darkSteel', [xFace - 0.04, yMid, mz], 0.05, inH, 0.06)
  }
}

export function buildEnd(bag: ClubBag) {
  centerGap(bag)
  barriers(bag)
  terraceShell(bag)
  scoreboard(bag)
}
