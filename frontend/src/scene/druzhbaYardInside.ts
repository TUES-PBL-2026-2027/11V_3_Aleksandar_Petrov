import type { SlotId } from '../stadium/types'
import {
  COV_FRONT_D, COV_H, CURVES, EAST_SEATS, FRONT_D, FRONT_H, INFIELD, northS, PASS_NE, PASS_SE,
  ringPt, samplesOf, SHAPE, slotLen, southS, sweepSlot, WEST_SEATS, YARD,
} from './druzhbaYardKit'
import { FENCE_BOARDS, PITCH_BOARDS, uvOf } from './druzhbaYardTex'
import type { ClubBag } from './minyorClubKit'

const FENCE_D = FRONT_D + 0.06
// keep top below the row-6 touchline sightline (2.36 m) while matching ~1.7 m height from low walkway edge
const FENCE_BOT = FRONT_H
const FENCE_TOP = FRONT_H + YARD.frontFenceHeight - 0.18
const BOARD_BOT = 0.26
const BOARD_TOP = 1.18

/** low dark-green team or officials shelter: flat sloped ribbed roof, transparent cheeks, green seats inside */
function shelter(bag: ClubBag, x0: number, x1: number, seats: number, depth: number, height: number) {
  const zBack = INFIELD.shelterZ - depth / 2
  const zFront = INFIELD.shelterZ + depth / 2
  const yBack = height - 0.26
  const yFront = height
  const len = x1 - x0

  // gently sloped dark-green roof + slight front lip overhang + subtle standing seam ribs
  bag.quad('shelterGreen', [x0 - 0.06, yFront, zFront + 0.1], [x1 + 0.06, yFront, zFront + 0.1], [x1 + 0.06, yBack, zBack - 0.06], [x0 - 0.06, yBack, zBack - 0.06])
  bag.quad('shelterDark', [x1 + 0.06, yFront - 0.04, zFront + 0.1], [x0 - 0.06, yFront - 0.04, zFront + 0.1], [x0 - 0.06, yBack - 0.04, zBack - 0.06], [x1 + 0.06, yBack - 0.04, zBack - 0.06])
  bag.beam('yellowTrim', [x0 - 0.05, yFront - 0.02, zFront + 0.09], [x1 + 0.05, yFront - 0.02, zFront + 0.09], 0.055, 0.08)
  const ribs = Math.max(2, Math.round(len / 0.9))
  for (let i = 0; i <= ribs; i++) {
    const rx = x0 + (len * i) / ribs
    bag.beam('shelterDark', [rx, yBack + 0.02, zBack - 0.04], [rx, yFront + 0.02, zFront + 0.08], 0.03, 0.025)
  }

  // rear panel: club graphic facing the west stand, dark green inside
  const sUv = uvOf(len < 5 ? 'shelterCrest' : 'shelter')
  bag.quad('board', [x1, 0.04, zBack - 0.02], [x0, 0.04, zBack - 0.02], [x0, yBack, zBack - 0.02], [x1, yBack, zBack - 0.02], sUv)
  bag.quad('shelterDark', [x0, 0.04, zBack + 0.03], [x1, 0.04, zBack + 0.03], [x1, yBack, zBack + 0.03], [x0, yBack, zBack + 0.03])

  // clear polycarbonate side walls + upper front valance + corner front strips
  for (const x of [x0, x1]) {
    bag.quad('clear', [x, 0.04, zBack], [x, 0.04, zFront], [x, yFront - 0.04, zFront], [x, yBack, zBack])
    bag.beam('shelterGreen', [x, 0, zBack], [x, yBack, zBack], 0.065)
    bag.beam('shelterGreen', [x, 0, zFront], [x, yFront, zFront], 0.065)
    bag.beam('shelterGreen', [x, yBack, zBack], [x, yFront, zFront], 0.06)
  }
  bag.quad('clear', [x0, yFront - 0.34, zFront], [x1, yFront - 0.34, zFront], [x1, yFront - 0.04, zFront], [x0, yFront - 0.04, zFront])
  const wing = Math.min(0.55, len * 0.16)
  bag.quad('clear', [x0, 0.04, zFront], [x0 + wing, 0.04, zFront], [x0 + wing, yFront - 0.34, zFront], [x0, yFront - 0.34, zFront])
  bag.quad('clear', [x1 - wing, 0.04, zFront], [x1, 0.04, zFront], [x1, yFront - 0.34, zFront], [x1 - wing, yFront - 0.34, zFront])

  // intermediate dark-green posts along back and front
  const bays = Math.max(1, Math.round(len / 2.6))
  for (let i = 1; i < bays; i++) {
    const x = x0 + (len * i) / bays
    bag.beam('shelterGreen', [x, 0, zBack], [x, yBack, zBack], 0.055)
    bag.beam('shelterGreen', [x, yBack, zBack], [x, yFront, zFront], 0.05)
    if (i % 2 === 1 && len > 4) bag.beam('shelterGreen', [x, 0, zFront], [x, yFront, zFront], 0.048)
  }

  // dark steel bench rail and green plastic seats facing +z
  const zSeat = zBack + 0.62
  bag.box('darkSteel', [(x0 + x1) / 2, 0.22, zSeat - 0.06], len - 0.24, 0.32, 0.1)
  const pad = 0.42
  for (let i = 0; i < seats; i++) {
    const t = seats > 1 ? i / (seats - 1) : 0.5
    const sx = x0 + pad + (len - 2 * pad) * t
    bag.box('seatGreen', [sx, 0.44, zSeat], 0.44, 0.07, 0.42)
    bag.box('seatGreen', [sx, 0.78, zSeat - 0.22], 0.42, 0.62, 0.08)
  }
}

/** framed vertical-bar steel gate interrupting the main front fence at an aisle or passage */
function fenceGate(bag: ClubBag, slot: SlotId, s0: number, s1: number, y0 = FENCE_BOT, y1 = FENCE_TOP) {
  const a0 = ringPt(slot, s0, FENCE_D, y0)
  const b0 = ringPt(slot, s1, FENCE_D, y0)
  const b1 = ringPt(slot, s1, FENCE_D, y1)
  const a1 = ringPt(slot, s0, FENCE_D, y1)
  const w = Math.hypot(b0[0] - a0[0], b0[2] - a0[2])
  bag.quad('barsGrey', a0, b0, b1, a1, [0, 0, Math.max(1, w / 1.6), 1])
  bag.beam('greySteel', a0, a1, 0.08)
  bag.beam('greySteel', b0, b1, 0.08)
  bag.beam('greySteel', a1, b1, 0.065)
  bag.beam('greySteel', [a0[0], y0 + 0.06, a0[2]], [b0[0], y0 + 0.06, b0[2]], 0.06)
  const sm = (s0 + s1) / 2
  bag.beam('greySteel', ringPt(slot, sm, FENCE_D, y0 + 0.04), ringPt(slot, sm, FENCE_D, y1), 0.05)
}

/** grey vertical-bar front fence run, with optional stair gates and lower club boards */
function frontRun(
  bag: ClubBag,
  slot: SlotId,
  s0: number,
  s1: number,
  hasBoards: boolean,
  boardIdx: { n: number },
  gates: number[] = [],
) {
  const radius = SHAPE.r0 + FENCE_D
  const halfGate = 0.85 / slotLen(slot, FENCE_D)
  const cuts = gates.filter((g) => g > s0 + halfGate && g < s1 - halfGate).sort((a, b) => a - b)

  const spans: [number, number][] = []
  let cur = s0
  for (const g of cuts) {
    spans.push([cur, g - halfGate])
    fenceGate(bag, slot, g - halfGate, g + halfGate)
    cur = g + halfGate
  }
  spans.push([cur, s1])

  for (const [a, b] of spans) {
    if (b - a < 1e-4) continue
    sweepSlot(bag, 'barsGrey', slot, a, b, [FENCE_D, FENCE_BOT + 0.03], [FENCE_D, FENCE_TOP], { tile: 1.7, step: 2.5 })
    const posts = samplesOf(a, b, 2.6, radius)
    for (const s of posts) {
      bag.beam('greySteel', ringPt(slot, s, FENCE_D, FENCE_BOT - 0.04), ringPt(slot, s, FENCE_D, FENCE_TOP + 0.03), 0.055)
    }
    for (const y of [FENCE_BOT + 0.05, BOARD_TOP + 0.02, FENCE_TOP]) {
      for (let i = 1; i < posts.length; i++) {
        bag.beam('greySteel', ringPt(slot, posts[i - 1], FENCE_D, y), ringPt(slot, posts[i], FENCE_D, y), 0.04)
      }
    }
    if (!hasBoards) continue
    const panels = samplesOf(a, b, 3.4, radius)
    for (let i = 1; i < panels.length; i++) {
      const [u0, v0, u1, v1] = uvOf(FENCE_BOARDS[boardIdx.n++ % FENCE_BOARDS.length])
      const sub = samplesOf(panels[i - 1], panels[i], 1.8, radius)
      for (let k = 1; k < sub.length; k++) {
        const t0 = (k - 1) / (sub.length - 1)
        const t1 = k / (sub.length - 1)
        const p0 = ringPt(slot, sub[k - 1], FENCE_D - 0.07, BOARD_BOT)
        const p1 = ringPt(slot, sub[k], FENCE_D - 0.07, BOARD_BOT)
        const p2 = ringPt(slot, sub[k], FENCE_D - 0.07, BOARD_TOP)
        const p3 = ringPt(slot, sub[k - 1], FENCE_D - 0.07, BOARD_TOP)
        bag.quad('board', p0, p1, p2, p3, [u0 + (u1 - u0) * t0, v0, u0 + (u1 - u0) * t1, v1])
        const b0 = ringPt(slot, sub[k - 1], FENCE_D - 0.02, BOARD_BOT)
        const b1 = ringPt(slot, sub[k], FENCE_D - 0.02, BOARD_BOT)
        const b2 = ringPt(slot, sub[k], FENCE_D - 0.02, BOARD_TOP)
        const b3 = ringPt(slot, sub[k - 1], FENCE_D - 0.02, BOARD_TOP)
        bag.quad('boardBack', b1, b0, b3, b2)
      }
    }
  }
}

/** low yellow framed diamond-mesh fence atop the pale west concrete wall flanking the tunnel */
function yellowWestFence(bag: ClubBag, x0: number, x1: number) {
  const y0 = COV_H
  const d = COV_FRONT_D + 0.06
  const y1 = COV_H + 0.84
  const s0 = northS(x0)
  const s1 = northS(x1)
  sweepSlot(bag, 'meshYellow', 'N', s0, s1, [d, y0 + 0.03], [d, y1 - 0.03], { tile: 1.5, step: 2.2 })
  const posts = samplesOf(s0, s1, 2.2, SHAPE.r0)
  for (const s of posts) {
    bag.beam('yellowSteel', ringPt('N', s, d, y0 - 0.02), ringPt('N', s, d, y1 + 0.02), 0.05)
  }
  for (const y of [y0 + 0.04, y1]) {
    bag.beam('yellowSteel', ringPt('N', s0, d, y), ringPt('N', s1, d, y), 0.044)
  }
}

/** straight line of low free-standing pitch-side club boards with rear steel A-frame struts */
function pitchBoards(bag: ClubBag, x0: number, z0: number, x1: number, z1: number, nx: number, nz: number, idx: { n: number }) {
  const total = Math.hypot(x1 - x0, z1 - z0)
  const count = Math.max(1, Math.round(total / 3.4))
  const h = 0.88
  const tilt = 0.08
  for (let i = 0; i < count; i++) {
    const t0 = i / count
    const t1 = (i + 1) / count
    const ax = x0 + (x1 - x0) * t0
    const az = z0 + (z1 - z0) * t0
    const bx = x0 + (x1 - x0) * t1
    const bz = z0 + (z1 - z0) * t1
    const uv = uvOf(PITCH_BOARDS[idx.n++ % PITCH_BOARDS.length])
    bag.quad('board', [ax, 0.02, az], [bx, 0.02, bz], [bx - nx * tilt, h, bz - nz * tilt], [ax - nx * tilt, h, az - nz * tilt], uv)
    bag.quad('boardBack', [bx - nx * 0.04, 0.02, bz - nz * 0.04], [ax - nx * 0.04, 0.02, az - nz * 0.04], [ax - nx * (tilt + 0.04), h, az - nz * (tilt + 0.04)], [bx - nx * (tilt + 0.04), h, bz - nz * (tilt + 0.04)])
    const mx = (ax + bx) / 2
    const mz = (az + bz) / 2
    bag.beam('darkSteel', [mx - nx * (tilt + 0.04), h * 0.78, mz - nz * (tilt + 0.04)], [mx - nx * 0.52, 0.02, mz - nz * 0.52], 0.04)
  }
}

export function buildInside(bag: ClubBag) {
  // two long dark-green team shelters + small fourth-official shelter clear of tunnel concrete (±2.04)
  const [[s0, s1], [, n1]] = INFIELD.shelters
  shelter(bag, s0, -6.8, 16, INFIELD.shelterDepth, INFIELD.shelterHeight - 0.14)
  shelter(bag, -5.1, s1 + 0.3, 4, 2.2, 1.96)
  shelter(bag, 6.2, n1, 17, INFIELD.shelterDepth, INFIELD.shelterHeight - 0.14)

  const boardIdx = { n: 0 }
  // west straight: open grey vertical-bar fence on A-1 & A-4, low yellow mesh fence clear of tunnel cheeks (±2.06)
  frontRun(bag, 'N', northS(WEST_SEATS[0][0]), northS(WEST_SEATS[0][1]), false, boardIdx)
  fenceGate(bag, 'N', northS(WEST_SEATS[0][1]), northS(WEST_SEATS[1][0]), 0.02, 2.12)
  yellowWestFence(bag, WEST_SEATS[1][0], -2.06)
  yellowWestFence(bag, 2.06, WEST_SEATS[2][1])
  fenceGate(bag, 'N', northS(WEST_SEATS[2][1]), northS(WEST_SEATS[3][0]), 0.02, 2.12)
  frontRun(bag, 'N', northS(WEST_SEATS[3][0]), northS(WEST_SEATS[3][1]), false, boardIdx)

  // NW & NE curves: open grey vertical-bar fence (stops at NE scoreboard passage)
  frontRun(bag, 'NW', 0, 1, false, boardIdx, [CURVES.NW[2] / 90])
  frontRun(bag, 'NE', 0, PASS_NE, false, boardIdx, [CURVES.NE[2] / 90])

  // SE curve, east straight S, SW curve: grey fence + lower club boards along east/SE/SW-seated-and-tarp
  frontRun(bag, 'SE', PASS_SE, 1, true, boardIdx, [CURVES.SE[1] / 90])
  frontRun(bag, 'S', 0, 1, true, boardIdx, [southS(EAST_SEATS[1]), southS(EAST_SEATS[2]), southS(EAST_SEATS[3])])
  frontRun(bag, 'SW', 0, CURVES.SW[2] / 90, true, boardIdx, [CURVES.SW[1] / 90])
  frontRun(bag, 'SW', CURVES.SW[2] / 90, 1, false, boardIdx)

  // separate low pitch-side perimeter boards on three sides (east touchline + behind both goals)
  const pIdx = { n: 0 }
  pitchBoards(bag, 52, 36.2, -52, 36.2, 0, -1, pIdx)
  pitchBoards(bag, -57.2, 24, -57.2, -24, 1, 0, pIdx)
  pitchBoards(bag, 57.2, -24, 57.2, 24, -1, 0, pIdx)
}
