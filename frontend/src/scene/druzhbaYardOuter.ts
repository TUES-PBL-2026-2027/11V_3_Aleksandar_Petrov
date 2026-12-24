import { TARP } from './druzhbaYardTex'
import type { SlotId } from '../stadium/types'
import {
  BACK_D, CLUBHOUSE, CURVES, flatShape, FRONT_D, FRONT_H, GROUND, lineSeg, northS, PASS_NE, PASS_SE,
  RIM_OUT, RIM_Y, ringPt, samplesOf, SHAPE, sweepRibbon, sweepSlot, TIERS, TOP_Y, WEST_SEATS, YARD,
} from './druzhbaYardKit'
import type { ClubBag, V } from './minyorClubKit'

const BACK_R = SHAPE.r0 + BACK_D
const RAIL_H = 1.0
// row 14 front nosing depth where the bare concrete terrace actually reaches TOP_Y
const TOP_NOSE_D = (TIERS.bare.rows - 1) * TIERS.bare.rowDepth

/** taut club fabric tarp lifted cleanly above all concrete step nosings on the bare curve */
function curveTarp(bag: ClubBag, slot: 'NE' | 'SE' | 'SW', s0: number, s1: number, cloth: 'tarpGreen' | 'tarpPlain') {
  const list = samplesOf(s0, s1, 2.2, SHAPE.r0 + 5)
  const total = list.length - 1
  const repeats = cloth === 'tarpGreen' ? 1 : Math.round((s1 - s0) * (Math.PI / 2) * (SHAPE.r0 + 5) / TARP.plain)
  const yBot = FRONT_H + 0.24
  const yTop = TOP_Y + 0.24
  for (let i = 1; i < list.length; i++) {
    const u0 = ((i - 1) / total) * repeats
    const u1 = (i / total) * repeats
    // main sloped span anchored to actual step nosings (d = 0 -> TOP_NOSE_D) so zero risers poke through
    const a0 = ringPt(slot, list[i - 1], -0.02, yBot)
    const b0 = ringPt(slot, list[i], -0.02, yBot)
    const b1 = ringPt(slot, list[i], TOP_NOSE_D, yTop)
    const a1 = ringPt(slot, list[i - 1], TOP_NOSE_D, yTop)
    bag.quad(cloth, a0, b0, b1, a1, [u0, 0.02, u1, 0.98])
    // front tuck skirt down to front walkway
    const f0 = ringPt(slot, list[i - 1], -0.1, FRONT_H + 0.02)
    const f1 = ringPt(slot, list[i], -0.1, FRONT_H + 0.02)
    bag.quad(cloth, f0, f1, b0, a0, [u0, 0.005, u1, 0.02])
    // flat top cap across the last tread back to the rim coping
    const r0 = ringPt(slot, list[i - 1], BACK_D + 0.08, yTop - 0.02)
    const r1 = ringPt(slot, list[i], BACK_D + 0.08, yTop - 0.02)
    bag.quad(cloth, a1, b1, r1, r0, [u0, 0.98, u1, 0.995])
  }
}

/** thin grey steel safety rail along the back of seated sectors */
function rearRail(bag: ClubBag, slot: SlotId, s0: number, s1: number) {
  const d = BACK_D + 0.14
  const posts = samplesOf(s0, s1, 2.8, BACK_R)
  for (const s of posts) {
    bag.beam('greySteel', ringPt(slot, s, d, RIM_Y - 0.04), ringPt(slot, s, d, RIM_Y + RAIL_H), 0.05)
  }
  for (const y of [RIM_Y + 0.5, RIM_Y + RAIL_H]) {
    for (let i = 1; i < posts.length; i++) {
      bag.beam('greySteel', ringPt(slot, posts[i - 1], d, y), ringPt(slot, posts[i], d, y), 0.042)
    }
  }
}

/** rim walk, concrete back wall closure and two-step grass earth bank along a ring segment */
function rimAndBank(bag: ClubBag, slot: SlotId, s0: number, s1: number) {
  const list = samplesOf(s0, s1, 2.5, BACK_R)
  const walk: [V, V][] = []
  const midBank: [V, V][] = []
  const lowBank: [V, V][] = []
  const dMid = RIM_OUT + 6.5
  const dLow = RIM_OUT + 17.0
  for (const s of list) {
    walk.push([ringPt(slot, s, BACK_D - 0.08, RIM_Y), ringPt(slot, s, RIM_OUT, RIM_Y)])
    midBank.push([ringPt(slot, s, RIM_OUT + 0.08, RIM_Y - 0.04), ringPt(slot, s, dMid, 2.25)])
    lowBank.push([ringPt(slot, s, dMid, 2.25), ringPt(slot, s, dLow, GROUND)])
  }
  sweepRibbon(bag, 'asphalt', walk, 12)
  sweepRibbon(bag, 'bank', midBank, 14)
  sweepRibbon(bag, 'bank', lowBank, 16)
  sweepSlot(bag, 'concrete', slot, s0, s1, [BACK_D, GROUND], [BACK_D, RIM_Y + 0.04], { step: 2.8 })
  sweepSlot(bag, 'concrete', slot, s0, s1, [BACK_D - 0.08, RIM_Y], [BACK_D + 0.18, RIM_Y + 0.1], { step: 3.0 })
  sweepSlot(bag, 'concrete', slot, s0, s1, [RIM_OUT - 0.14, RIM_Y], [RIM_OUT + 0.12, RIM_Y + 0.08], { step: 3.0 })
}

/** NE/SE rising service passage under the scoreboard with limestone retaining walls and low-side gate */
function scoreboardPassage(bag: ClubBag) {
  const rampT = [0, 0.25, 0.55, 0.82, 1] as const
  const d0 = FRONT_D
  const d1 = RIM_OUT
  const pN = (d: number, y: number) => ringPt('NE', PASS_NE, d, y)
  const pS = (d: number, y: number) => ringPt('SE', PASS_SE, d, y)
  const yRamp = (t: number) => 0.02 + 2.25 * t

  // rising dusty paved ramp through the bowl from track level to the scoreboard runout
  const roadPairs: [V, V][] = rampT.map((t) => {
    const d = d0 + (d1 - d0) * t
    const y = yRamp(t)
    const n = pN(d, y)
    const s = pS(d, y)
    return [[n[0], y, n[2] + 0.16], [s[0], y, s[2] - 0.16]]
  })
  const nEnd = pN(d1, 2.27)
  const sEnd = pS(d1, 2.27)
  const runX = YARD.boardRunout
  roadPairs.push([[runX, 2.42, nEnd[2] + 0.16], [runX, 2.42, sEnd[2] - 0.16]])
  roadPairs.push([[runX + 11, GROUND + 0.03, nEnd[2] - 0.5], [runX + 11, GROUND + 0.03, sEnd[2] + 0.5]])
  sweepRibbon(bag, 'asphalt', roadPairs, 8)

  // rough warm limestone retaining walls enclosing the terrace edges & supporting scoreboard legs (z = -4.07, +2.07)
  const buildWall = (side: 'NE' | 'SE', dir: -1 | 1) => {
    const s = side === 'NE' ? PASS_NE : PASS_SE
    // step slightly inward into passage and widen coping outward to cap the bare stair edge cleanly
    const inOff = -dir * 0.22
    const outOff = dir * 0.94
    const stations: [number, number, number][] = [
      [d0, FRONT_H + 0.45, 0.0],
      [2.5, 2.25, 0.55],
      [7.2, 3.78, 1.35],
      [BACK_D, RIM_Y + 0.22, 2.05],
      [d1, RIM_Y + 0.22, 2.27],
    ]
    let u = 0
    for (let i = 1; i < stations.length; i++) {
      const [da, ya, ba] = stations[i - 1]
      const [db, yb, bb] = stations[i]
      const rA = ringPt(side, s, da, 0)
      const rB = ringPt(side, s, db, 0)
      const a0: V = [rA[0], ba - 0.18, rA[2] + inOff]
      const b0: V = [rB[0], bb - 0.18, rB[2] + inOff]
      const a1: V = [rA[0], ya, rA[2] + inOff]
      const b1: V = [rB[0], yb, rB[2] + inOff]
      const oA1: V = [rA[0], ya, rA[2] + outOff]
      const oB1: V = [rB[0], yb, rB[2] + outOff]
      const oA0: V = [rA[0], GROUND, rA[2] + outOff]
      const oB0: V = [rB[0], GROUND, rB[2] + outOff]
      const seg = Math.hypot(b0[0] - a0[0], b0[2] - a0[2])
      bag.quad('stone', a0, b0, b1, a1, [u / 4, 0, (u + seg) / 4, (ya + yb) / 4])
      bag.quad('stone', oB0, oA0, oA1, oB1, [u / 4, 0, (u + seg) / 4, (ya + yb) / 4])
      bag.quad('concrete', a1, b1, oB1, oA1)
      u += seg
    }
    // outer wing wall extending to boardRunout and closing the grass bank cleanly
    const eR = ringPt(side, s, d1, 0)
    const e0: V = [eR[0], 2.1, eR[2] + inOff]
    const eTop: V = [eR[0], RIM_Y + 0.22, eR[2] + inOff]
    const w0: V = [runX, 2.25, eR[2] + inOff]
    const wTop: V = [runX, 3.05, eR[2] + inOff]
    const ow0: V = [runX, GROUND, eR[2] + outOff]
    const owTop: V = [runX, 3.05, eR[2] + outOff]
    const oeTop: V = [eR[0], RIM_Y + 0.22, eR[2] + outOff]
    const oeBot: V = [eR[0], GROUND, eR[2] + outOff]
    bag.quad('stone', e0, w0, wTop, eTop, [0, 0, 1.2, 0.9])
    bag.quad('stone', ow0, oeBot, oeTop, owTop, [0, 0, 1.2, 0.9])
    bag.quad('stone', w0, ow0, owTop, wTop, [0, 0, 0.3, 0.6])
    bag.quad('concrete', eTop, wTop, owTop, oeTop)
    const bankOuter = ringPt(side, s, RIM_OUT + 17, GROUND)
    bag.quad('bank', oeTop, owTop, [runX + 11, GROUND, eR[2] + dir * 4.5], bankOuter)
    bag.quad('bank', wTop, [runX + 11, GROUND + 0.02, eR[2] + dir * 0.5], [runX + 11, GROUND, eR[2] + dir * 4.5], owTop)
  }
  buildWall('NE', -1)
  buildWall('SE', 1)

  // raised concrete footing pad on SE shoulder so scoreboard south legs (z = +2.07, x = 101.9..103.6) sit flush
  bag.box('concrete', [102.75, RIM_Y - 0.15, 1.9], 2.6, 0.68, 1.3)

  // low-side double-leaf grey steel bar gate across the passage mouth at track level
  const gN = pN(FRONT_D + 0.06, 0.02)
  const gS = pS(FRONT_D + 0.06, 0.02)
  const gN0: V = [gN[0], 0.02, gN[2] + 0.22]
  const gS0: V = [gS[0], 0.02, gS[2] - 0.22]
  const gN1: V = [gN0[0], 2.12, gN0[2]]
  const gS1: V = [gS0[0], 2.12, gS0[2]]
  const mid0: V = [(gN0[0] + gS0[0]) / 2, 0.02, (gN0[2] + gS0[2]) / 2]
  const mid1: V = [mid0[0], 2.12, mid0[2]]
  bag.quad('barsGrey', gN0, gS0, gS1, gN1, [0, 0, 2.0, 1])
  for (const [a, b] of [[gN0, gN1], [gS0, gS1], [mid0, mid1]] as [V, V][]) bag.beam('greySteel', a, b, 0.085)
  bag.beam('greySteel', gN1, gS1, 0.07)
  bag.beam('greySteel', [gN0[0], 0.1, gN0[2]], [gS0[0], 0.1, gS0[2]], 0.07)
}

/** light-grey asphalt forecourt behind the west clubhouse + perimeter fence & flanking embankment closures */
function westPlaza(bag: ClubBag) {
  const [cx0, cx1] = CLUBHOUSE.x
  const zRear = CLUBHOUSE.z[0]
  const zBack = -90.5
  const zDrive = -106.5
  const px0 = cx0 - 5.2
  const px1 = cx1 + 5.2
  const y = -0.46

  // single seamless T-shaped asphalt forecourt + approach lane (zero internal seam)
  const poly: [number, number][] = [
    [px0, zRear + 0.6], [px1, zRear + 0.6], [px1, zBack], [6.4, zBack],
    [6.4, zDrive], [-6.4, zDrive], [-6.4, zBack], [px0, zBack],
  ]
  bag.add('plaza', flatShape(poly, y, [], [20, 20]))

  // subtle parking bay stripes facing the clubhouse rear retaining wall (no cars)
  for (let x = -15; x <= 15; x += 3.0) {
    lineSeg(bag, 'line', x, -78.6, x, -83.4, 0.09, y + 0.012)
  }

  // perimeter concrete kerbs and low steel boundary fence along rear edge (open at vehicle drive ±6.4)
  const fenceSpan = (a: [number, number], b: [number, number]) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    bag.beam('concrete', [a[0], y + 0.07, a[1]], [b[0], y + 0.07, b[1]], 0.22, 0.16)
    bag.quad('barsGrey', [a[0], y + 0.14, a[1]], [b[0], y + 0.14, b[1]], [b[0], y + 1.65, b[1]], [a[0], y + 1.65, a[1]], [0, 0, len / 1.8, 1])
    bag.beam('greySteel', [a[0], y + 1.65, a[1]], [b[0], y + 1.65, b[1]], 0.05)
    const n = Math.max(2, Math.round(len / 3.2))
    for (let i = 0; i <= n; i++) {
      const t = i / n
      bag.beam('greySteel', [a[0] + (b[0] - a[0]) * t, y, a[1] + (b[1] - a[1]) * t], [a[0] + (b[0] - a[0]) * t, y + 1.7, a[1] + (b[1] - a[1]) * t], 0.065)
    }
  }
  fenceSpan([px0, zBack], [-6.4, zBack])
  fenceSpan([6.4, zBack], [px1, zBack])
  // leave both clubhouse flank stairs (x = -21.5..-19.5 and 20..22) completely open to the forecourt
  fenceSpan([px0, YARD.rearGateZ], [-21.6, YARD.rearGateZ])
  fenceSpan([22.2, YARD.rearGateZ], [px1, YARD.rearGateZ])
  bag.beam('concrete', [px0, y + 0.07, YARD.rearGateZ], [px0, y + 0.07, zBack], 0.22, 0.16)
  bag.beam('concrete', [px1, y + 0.07, YARD.rearGateZ], [px1, y + 0.07, zBack], 0.22, 0.16)
  for (const gx of [-6.4, 6.4]) bag.beam('greySteel', [gx, y, zBack], [gx, y + 1.95, zBack], 0.13)

  // grass verge sloping smoothly from plaza edges down to Surroundings
  bag.quad('bank', [px0, y, zBack], [px0, y, zRear], [px0 - 4.5, GROUND, zRear], [px0 - 4.5, GROUND, zBack - 3.5])
  bag.quad('bank', [px1, y, zRear], [px1, y, zBack], [px1 + 4.5, GROUND, zBack - 3.5], [px1 + 4.5, GROUND, zRear])
  bag.quad('bank', [px0, y, zBack], [-6.4, y, zBack], [-6.4, GROUND, zBack - 3.5], [px0 - 4.5, GROUND, zBack - 3.5])
  bag.quad('bank', [6.4, y, zBack], [px1, y, zBack], [px1 + 4.5, GROUND, zBack - 3.5], [6.4, GROUND, zBack - 3.5])

  // close side cheeks of west rim & embankment cleanly beside the clubhouse stair bays
  const zBackWall = -(SHAPE.r0 - (SHAPE.centerZ ?? 0) + BACK_D)
  const zRim = -(SHAPE.r0 - (SHAPE.centerZ ?? 0) + RIM_OUT)
  const zMid = zRim - 6.5
  const zLow = zRim - 17.0
  for (const x of [WEST_SEATS[0][1], WEST_SEATS[3][0]]) {
    bag.quad('concrete', [x, GROUND, zBackWall], [x, GROUND, zRim], [x, RIM_Y + 0.04, zRim], [x, RIM_Y + 0.04, zBackWall])
    bag.quad('bank', [x, GROUND, zRim], [x, GROUND, zMid], [x, 2.25, zMid], [x, RIM_Y - 0.04, zRim])
    bag.quad('bank', [x, GROUND, zMid], [x, GROUND, zLow], [x, GROUND, zLow], [x, 2.25, zMid])
  }
  // fill the narrow 1.1 m shoulder behind the east stair bay (x = 21.7..22.8, z = -61.2..-58.5)
  bag.quad('concrete', [21.7, GROUND, zBackWall], [22.8, GROUND, zBackWall], [22.8, RIM_Y, zBackWall], [21.7, RIM_Y, zBackWall])
}

export function buildOuter(bag: ClubBag) {
  // club tarps ONLY on the three curve spans marked on the April 2026 drone
  curveTarp(bag, 'NE', CURVES.NE[2] / 90, PASS_NE, 'tarpGreen')
  curveTarp(bag, 'SE', PASS_SE, CURVES.SE[1] / 90, 'tarpPlain')
  curveTarp(bag, 'SW', CURVES.SW[1] / 90, CURVES.SW[2] / 90, 'tarpPlain')

  // rim walkway, concrete back closure and grass earth embankment around the bowl, masked at passage & clubhouse
  rimAndBank(bag, 'NW', 0, 1)
  rimAndBank(bag, 'N', northS(WEST_SEATS[0][0]), northS(WEST_SEATS[0][1]))
  rimAndBank(bag, 'N', northS(WEST_SEATS[3][0]), northS(WEST_SEATS[3][1]))
  rimAndBank(bag, 'NE', 0, PASS_NE)
  rimAndBank(bag, 'SE', PASS_SE, 1)
  rimAndBank(bag, 'S', 0, 1)
  rimAndBank(bag, 'SW', 0, 1)

  // rear safety handrails behind the seated blocks
  rearRail(bag, 'NW', CURVES.NW[3] / 90, 1)
  rearRail(bag, 'N', northS(WEST_SEATS[0][0]), northS(WEST_SEATS[0][1]))
  rearRail(bag, 'N', northS(WEST_SEATS[3][0]), northS(WEST_SEATS[3][1]))
  rearRail(bag, 'NE', 0, CURVES.NE[1] / 90)
  rearRail(bag, 'SE', CURVES.SE[1] / 90, 1)
  rearRail(bag, 'S', 0, 1)
  rearRail(bag, 'SW', 0, CURVES.SW[1] / 90)

  scoreboardPassage(bag)
  westPlaza(bag)
}
