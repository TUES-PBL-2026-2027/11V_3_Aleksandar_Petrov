import type { SlotId } from '../stadium/types'
import {
  BACK_D, BESIDE, COVERED, CURVES, EAST_STAIRS, flatRect, GROUND, northS, ringPt,
  samplesOf, shape, southS, sweepRibbon, sweepSlot, TIERS, TUNNEL, WALK_W, WALK_Y,
} from './dunavYardKit'
import { tallUv } from './dunavYardTex'
import type { ClubBag, V } from './minyorClubKit'
import { distance } from './signFont'

const PANEL_D = BACK_D + 0.16
const TALL_H = 2.6
const REAR_FENCE_H = 1.2
const BACK_R = shape.r0 + BACK_D
const EAST_WALK_W = 2.4

/** smooth walk width: 4 m round west/north/south, tapering smoothly to 2.4 m where it meets the east stand wall */
function walkWidth(slot: SlotId, s: number) {
  if (slot === 'SE') {
    const t = Math.max(0, Math.min(1, (s - 0.72) / 0.28))
    return WALK_W - (WALK_W - EAST_WALK_W) * (t * t * (3 - 2 * t))
  }
  if (slot === 'SW') {
    const t = Math.max(0, Math.min(1, s / 0.28))
    return EAST_WALK_W + (WALK_W - EAST_WALK_W) * (t * t * (3 - 2 * t))
  }
  return WALK_W
}

/** smooth outer ground height: full walk height on west/north/south, falling to pitch level on east */
function bankHeight(slot: SlotId, s: number) {
  if (slot === 'SE') {
    const t = Math.max(0, Math.min(1, (s - 0.5) / 0.48))
    return WALK_Y * (1 - t * t * (3 - 2 * t))
  }
  if (slot === 'SW') {
    const t = Math.max(0, Math.min(1, (s - 0.02) / 0.48))
    return WALK_Y * (t * t * (3 - 2 * t))
  }
  return WALK_Y
}

/** 2.6 m tall club panels on a dark-blue steel frame with rear braces behind west and south-west stands */
function tallPanels(bag: ClubBag, slot: SlotId, s0: number, s1: number, idx: { n: number }) {
  // clear of the last row's seat backs
  const y0 = WALK_Y + 0.75
  const y1 = y0 + TALL_H
  const list = samplesOf(s0, s1, 4.0, BACK_R)
  for (let i = 1; i < list.length; i++) {
    const [u0, v0, u1, v1] = tallUv(idx.n++, distance(ringPt(slot, list[i - 1], PANEL_D, y0), ringPt(slot, list[i], PANEL_D, y0)) / TALL_H)
    const sub = samplesOf(list[i - 1], list[i], 2.0, BACK_R)
    for (let k = 1; k < sub.length; k++) {
      const t0 = (k - 1) / (sub.length - 1)
      const t1 = k / (sub.length - 1)
      const p0 = ringPt(slot, sub[k - 1], PANEL_D - 0.03, y0)
      const p1 = ringPt(slot, sub[k], PANEL_D - 0.03, y0)
      const p2 = ringPt(slot, sub[k], PANEL_D - 0.03, y1)
      const p3 = ringPt(slot, sub[k - 1], PANEL_D - 0.03, y1)
      bag.quad('board', p0, p1, p2, p3, [u0 + (u1 - u0) * t0, v0, u0 + (u1 - u0) * t1, v1])
      const b0 = ringPt(slot, sub[k - 1], PANEL_D + 0.04, y0)
      const b1 = ringPt(slot, sub[k], PANEL_D + 0.04, y0)
      const b2 = ringPt(slot, sub[k], PANEL_D + 0.04, y1)
      const b3 = ringPt(slot, sub[k - 1], PANEL_D + 0.04, y1)
      bag.quad('blueBack', b1, b0, b3, b2)
    }
  }
  const posts = samplesOf(s0, s1, 3.2, BACK_R)
  for (const s of posts) {
    bag.beam('blueSteel', ringPt(slot, s, PANEL_D + 0.06, WALK_Y - 0.04), ringPt(slot, s, PANEL_D + 0.06, y1 + 0.06), 0.085)
    bag.beam('blueSteel', ringPt(slot, s, PANEL_D + 0.06, y0 + TALL_H * 0.68), ringPt(slot, s, PANEL_D + 1.15, WALK_Y), 0.065)
  }
  for (const y of [y0 + 0.04, y1 + 0.02]) {
    for (let i = 1; i < posts.length; i++) {
      bag.beam('blueSteel', ringPt(slot, posts[i - 1], PANEL_D + 0.06, y), ringPt(slot, posts[i], PANEL_D + 0.06, y), 0.06)
    }
  }
}

/** plain blue steel bar fence behind the last row everywhere without tall panels */
function rearFence(bag: ClubBag, slot: SlotId, s0: number, s1: number, y0 = WALK_Y + 0.02) {
  const y1 = y0 + REAR_FENCE_H
  sweepSlot(bag, 'barsBlue', slot, s0, s1, [PANEL_D, y0], [PANEL_D, y1], { tile: 1.8, step: 2.5 })
  const posts = samplesOf(s0, s1, 2.5, BACK_R)
  for (const s of posts) bag.beam('blueSteel', ringPt(slot, s, PANEL_D, y0 - 0.08), ringPt(slot, s, PANEL_D, y1 + 0.04), 0.065)
  for (const y of [y0 + 0.05, y1]) {
    for (let i = 1; i < posts.length; i++) {
      bag.beam('blueSteel', ringPt(slot, posts[i - 1], PANEL_D, y), ringPt(slot, posts[i], PANEL_D, y), 0.048)
    }
  }
}

/** continuous asphalt walk ring, concrete stand back closure and sloping outer grass banks */
function walkAndBanks(bag: ClubBag) {
  const outerD = BACK_D + WALK_W
  const bankOut = outerD + 18

  // curves: asphalt walk at WALK_Y, concrete closure under open backs, grass bank sloping down to GROUND
  for (const slot of ['NW', 'NE', 'SE', 'SW'] as const) {
    const list = samplesOf(0, 1, 2.5, BACK_R)
    const walkPairs: [V, V][] = []
    const bankPairs: [V, V][] = []
    for (const s of list) {
      const innerD = (slot === 'NW' && s > 0.86) || (slot === 'NE' && s < 0.1) ? BACK_D - 0.9 : BACK_D - 0.1
      const od = BACK_D + walkWidth(slot, s)
      const by = bankHeight(slot, s)
      walkPairs.push([ringPt(slot, s, innerD, WALK_Y), ringPt(slot, s, od, WALK_Y)])
      const reach = od + 6 + 12 * (by / WALK_Y)
      bankPairs.push([ringPt(slot, s, od + 0.12, by), ringPt(slot, s, reach, GROUND)])
    }
    sweepRibbon(bag, 'asphalt', walkPairs, 12)
    sweepRibbon(bag, 'bank', bankPairs, 16)
    // close open terrace backs down to ground
    sweepSlot(bag, 'concrete', slot, 0, 1, [BACK_D, GROUND], [BACK_D, WALK_Y + 0.04], { step: 2.8 })
    // outer walk retaining wall and kerb (rises full height where the east bank drops to yard level)
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1]
      const b = list[i]
      const odA = BACK_D + walkWidth(slot, a)
      const odB = BACK_D + walkWidth(slot, b)
      const yA = bankHeight(slot, a)
      const yB = bankHeight(slot, b)
      if (yA < WALK_Y - 0.05 || yB < WALK_Y - 0.05) {
        bag.quad('concrete', ringPt(slot, a, odA, GROUND), ringPt(slot, b, odB, GROUND), ringPt(slot, b, odB, WALK_Y + 0.12), ringPt(slot, a, odA, WALK_Y + 0.12))
        bag.beam('blueSteel', ringPt(slot, a, odA - 0.08, WALK_Y + 1.05), ringPt(slot, b, odB - 0.08, WALK_Y + 1.05), 0.05)
        if (i % 2 === 1) bag.beam('blueSteel', ringPt(slot, a, odA - 0.08, WALK_Y), ringPt(slot, a, odA - 0.08, WALK_Y + 1.08), 0.06)
      } else {
        bag.quad('concrete', ringPt(slot, a, odA, WALK_Y - 0.04), ringPt(slot, b, odB, WALK_Y - 0.04), ringPt(slot, b, odB + 0.16, WALK_Y + 0.12), ringPt(slot, a, odA + 0.16, WALK_Y + 0.12))
      }
    }
  }

  // west straight (N): asphalt walk widens behind S-1 up to its rear wall, grass bank slopes down outside
  const zBack = -(shape.r0 + BACK_D)
  const zWalk = -(shape.r0 + outerD)
  const zBank = -(shape.r0 + bankOut)
  const zCovBack = -(shape.r0 + TIERS.covered.rows * TIERS.covered.rowDepth)
  flatRect(bag, 'asphalt', -32.7, zWalk, COVERED[0], zBack + 0.1, WALK_Y, [14, 14])
  flatRect(bag, 'asphalt', COVERED[0], zWalk, COVERED[1], zCovBack + 0.1, WALK_Y, [14, 14])
  flatRect(bag, 'asphalt', COVERED[1], zWalk, 37, zBack + 0.1, WALK_Y, [14, 14])
  bag.quad('bank', [-32.7, WALK_Y, zWalk - 0.12], [37, WALK_Y, zWalk - 0.12], [37, GROUND, zBank], [-32.7, GROUND, zBank])
  bag.quad('concrete', [-42.2, GROUND, zBack], [COVERED[0], GROUND, zBack], [COVERED[0], WALK_Y + 0.04, zBack], [-42.2, WALK_Y + 0.04, zBack])
  bag.quad('concrete', [COVERED[0], GROUND, zCovBack], [COVERED[1], GROUND, zCovBack], [COVERED[1], 5.36, zCovBack], [COVERED[0], 5.36, zCovBack])
  bag.quad('concrete', [COVERED[1], GROUND, zBack], [42.8, GROUND, zBack], [42.8, WALK_Y + 0.04, zBack], [COVERED[1], WALK_Y + 0.04, zBack])
  // kerb along west walk outer edge
  bag.quad('concrete', [-32.7, WALK_Y - 0.04, zWalk], [37, WALK_Y - 0.04, zWalk], [37, WALK_Y + 0.12, zWalk - 0.16], [-32.7, WALK_Y + 0.12, zWalk - 0.16])

  // east straight (S): narrow elevated top walk + solid concrete rear wall dropping down to the pitch-level yard
  const eBack = shape.r0 + BACK_D
  const eWall = eBack + EAST_WALK_W
  for (const [x0, x1] of [[-33.5, -TUNNEL.front], [TUNNEL.front, 37]] as const) {
    const len = x1 - x0
    flatRect(bag, 'asphalt', x0, eBack - 0.1, x1, eWall, WALK_Y, [14, 14])
    bag.quad('concrete', [x0, GROUND, eWall], [x1, GROUND, eWall], [x1, WALK_Y + 0.12, eWall], [x0, WALK_Y + 0.12, eWall], [0, 0, len, WALK_Y - GROUND])
    bag.quad('concrete', [x0, GROUND, eBack], [x1, GROUND, eBack], [x1, WALK_Y + 0.04, eBack], [x0, WALK_Y + 0.04, eBack], [0, 0, len, WALK_Y - GROUND])
    // close side cheeks at tunnel edges and curve joins
    for (const x of [x0, x1]) {
      bag.quad('concrete', [x, GROUND, eBack], [x, GROUND, eWall], [x, WALK_Y + 0.12, eWall], [x, WALK_Y + 0.04, eBack])
    }
    // safety rail along outer lip of east top walk
    bag.beam('blueSteel', [x0, WALK_Y + 1.05, eWall - 0.08], [x1, WALK_Y + 1.05, eWall - 0.08], 0.05)
    const n = Math.max(2, Math.round((x1 - x0) / 3))
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n
      bag.beam('blueSteel', [x, WALK_Y, eWall - 0.08], [x, WALK_Y + 1.08, eWall - 0.08], 0.06)
    }
  }
}

/** pitch-level paved yard behind the east tunnel, enclosed by a low concrete plinth, blue bar fence and vehicle gate */
function eastYard(bag: ClubBag) {
  const [x0, x1, z0, z1] = [-36, 40, shape.r0 + BACK_D + 2.2, 94]
  const y = -0.02
  flatRect(bag, 'paving', x0, z0, x1, z1, y, [18, 18])
  // grass verge sloping cleanly from outside the yard fence down to Surroundings (y = -0.6)
  bag.quad('bank', [x0, y, z1], [x1, y, z1], [x1 + 4, GROUND, z1 + 5], [x0 - 4, GROUND, z1 + 5])
  bag.quad('bank', [x0, y, z0], [x0, y, z1], [x0 - 4, GROUND, z1 + 5], [x0 - 4, GROUND, z0])
  bag.quad('bank', [x1, y, z1], [x1, y, z0], [x1 + 4, GROUND, z0], [x1 + 4, GROUND, z1 + 5])

  // low perimeter plinth + blue bar fence with wide double-leaf vehicle gate centred at x = 0
  const fz = z1 - 0.4
  const runFence = (a: [number, number], b: [number, number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    bag.beam('concrete', [a[0], 0.25, a[1]], [b[0], 0.25, b[1]], 0.22, 0.62)
    bag.quad('barsBlue', [a[0], 0.56, a[1]], [b[0], 0.56, b[1]], [b[0], 2.0, b[1]], [a[0], 2.0, a[1]], [0, 0, len / 1.8, 1])
    const posts = Math.max(2, Math.round(len / 3))
    for (let i = 0; i <= posts; i++) {
      const t = i / posts
      bag.beam('blueSteel', [a[0] + (b[0] - a[0]) * t, 0.48, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, 2.06, a[1] + (b[1] - a[1]) * t], 0.07)
    }
    bag.beam('blueSteel', [a[0], 2.02, a[1]], [b[0], 2.02, b[1]], 0.055)
  }
  runFence([x0 + 0.4, fz], [-4.2, fz])
  runFence([4.2, fz], [x1 - 0.4, fz])
  runFence([x0 + 0.4, z0 + 1.4], [x0 + 0.4, fz])
  runFence([x1 - 0.4, z0 + 1.4], [x1 - 0.4, fz])

  // double-leaf vehicle gate across x = -4.2..4.2
  for (const gx of [-4.2, 4.2]) bag.beam('blueSteel', [gx, -0.05, fz], [gx, 2.28, fz], 0.14)
  for (const [ga, gb] of [[-4.1, -0.08], [0.08, 4.1]] as const) {
    bag.quad('barsBlue', [ga, 0.12, fz], [gb, 0.12, fz], [gb, 2.12, fz], [ga, 2.12, fz], [0, 0, 2.2, 1])
    for (const gy of [0.12, 1.12, 2.12]) bag.beam('blueSteel', [ga, gy, fz], [gb, gy, fz], 0.065)
    for (const gx of [ga, gb]) bag.beam('blueSteel', [gx, 0.1, fz], [gx, 2.15, fz], 0.07)
  }
}

export function buildOuter(bag: ClubBag) {
  const idx = { n: 0 }
  // tall 2.6 m club panels behind west & south-west stands (gaps at stairs, masts and roof)
  tallPanels(bag, 'NW', (CURVES.NW[1] + 1) / 90, 53.5 / 90, idx)
  tallPanels(bag, 'NW', 59.5 / 90, (CURVES.NW[3] - 1.2) / 90, idx)
  tallPanels(bag, 'N', northS(BESIDE[0][0] + 1), northS(BESIDE[0][1] - 1), idx)
  tallPanels(bag, 'N', northS(BESIDE[1][0] + 1), northS(BESIDE[1][1] - 1), idx)
  tallPanels(bag, 'NE', (CURVES.NE[0] + 1.2) / 90, (CURVES.NE[1] - 1.2) / 90, idx)
  tallPanels(bag, 'NE', 38 / 90, (CURVES.NE[2] - 1.2) / 90, idx)

  // plain blue bar fence behind the last row everywhere else
  rearFence(bag, 'NW', CURVES.NW[0] / 90, (CURVES.NW[1] - 1) / 90, 5.38)
  rearFence(bag, 'NE', (CURVES.NE[2] + 1.2) / 90, CURVES.NE[3] / 90)
  rearFence(bag, 'SE', CURVES.SE[0] / 90, (CURVES.SE[1] - 1) / 90)
  rearFence(bag, 'SE', (CURVES.SE[1] + 1) / 90, 59.5 / 90)
  rearFence(bag, 'SE', 66 / 90, (CURVES.SE[3] - 0.8) / 90)
  rearFence(bag, 'S', southS(EAST_STAIRS[1] - 0.6), southS(TUNNEL.front + 0.6))
  rearFence(bag, 'S', southS(-TUNNEL.front - 0.6), southS(EAST_STAIRS[0] + 0.6))
  rearFence(bag, 'SW', 0.8 / 90, 29.5 / 90)
  rearFence(bag, 'SW', 34 / 90, (CURVES.SW[2] - 0.8) / 90)
  rearFence(bag, 'SW', (CURVES.SW[2] + 0.8) / 90, CURVES.SW[4] / 90, 5.38)

  walkAndBanks(bag)
  eastYard(bag)
}
