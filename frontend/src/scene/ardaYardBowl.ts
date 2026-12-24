import { pathPoint, tierFront } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import {
  CURVES, degS, EAST_BACK, EAST_TOP, FRONT_H, MAIN, northS, RAMP,
  RING_BACK, RING_TOP, ringPt, samplesOf, shape, SIDE_STAIRS, southS, TIERS,
} from './ardaYardKit'
import { buildGapsAndStairs } from './ardaYardStairs'
import { boardUv } from './ardaYardTex'
import type { ClubBag } from './minyorClubKit'
import { distance } from './signFont'

const FENCE_H = 2.2
const PANEL_H = 1.0
const REAR_PANEL_H = 1.2
const RAIL_H = 1.05

type Pt2 = [number, number]

const pt2 = (slot: SlotId, s: number, d: number): Pt2 => {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, p.z]
}

const slotPts = (slot: SlotId, s0: number, s1: number, d: number, step = 2.4): Pt2[] =>
  samplesOf(slot, s0, s1, step, d).map((s) => pt2(slot, s, d))

/** resample a 2D polyline to evenly spaced points of roughly `step` metres */
function resample(pts: Pt2[], step: number): Pt2[] {
  const cum = [0]
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const total = cum[cum.length - 1]
  if (total < 0.05) return pts
  const n = Math.max(1, Math.round(total / step))
  const out: Pt2[] = []
  let k = 0
  for (let i = 0; i <= n; i++) {
    const target = (total * i) / n
    while (k < cum.length - 2 && cum[k + 1] < target) k++
    const seg = cum[k + 1] - cum[k] || 1
    const t = (target - cum[k]) / seg
    out.push([pts[k][0] + (pts[k + 1][0] - pts[k][0]) * t, pts[k][1] + (pts[k + 1][1] - pts[k][1]) * t])
  }
  return out
}

/** inward normal (towards the pitch) of a clockwise polyline segment */
function inward(a: Pt2, b: Pt2): Pt2 {
  const dx = b[0] - a[0]
  const dz = b[1] - a[1]
  const len = Math.hypot(dx, dz) || 1
  return [-dz / len, dx / len]
}

/** front fence (glass or wire mesh), grey steel posts, gates at stairs, and 1 m club panels on wall face */
function frontFenceChain(
  bag: ClubBag,
  raw: Pt2[],
  { glass = false, panels = true, gates = [] as Pt2[], panelIdx = { n: 0 } },
) {
  const pts = resample(raw, 2.5)
  const y0 = FRONT_H
  const y1 = FRONT_H + FENCE_H

  for (let i = 0; i < pts.length; i++) {
    const [x, z] = pts[i]
    bag.beam('fenceSteel', [x, y0 - 0.04, z], [x, y1 + 0.03, z], 0.06)
    if (i === 0) continue
    const [px, pz] = pts[i - 1]
    const segLen = Math.hypot(x - px, z - pz)
    const mx = (px + x) / 2
    const mz = (pz + z) / 2
    const isGate = !glass && gates.some(([gx, gz]) => Math.hypot(mx - gx, mz - gz) < 1.5)

    const rails = glass ? [y0 + 0.06, y1] : [y0 + 0.06, y0 + FENCE_H * 0.5, y1]
    for (const ry of rails) bag.beam('fenceSteel', [px, ry, pz], [x, ry, z], 0.042)
    if (glass) {
      bag.quad('clear', [px, y0 + 0.08, pz], [x, y0 + 0.08, z], [x, y1 - 0.04, z], [px, y1 - 0.04, pz])
    } else {
      bag.quad('wireMesh', [px, y0 + 0.06, pz], [x, y0 + 0.06, z], [x, y1 - 0.02, z], [px, y1 - 0.02, pz], [0, 0, segLen / 1.4, FENCE_H / 1.4])
      if (isGate) {
        bag.beam('fenceSteel', [mx, y0, mz], [mx, y1, mz], 0.06)
        bag.beam('fenceSteel', [px, y0 + 0.14, pz], [x, y0 + 0.14, z], 0.055)
        bag.beam('fenceSteel', [px, y1 - 0.12, pz], [x, y1 - 0.12, z], 0.055)
      }
    }
  }

  // 1 m club panels flush on the pitch-facing face of the 1.1 m front wall (clear of Bowl's -0.13 trim)
  if (!panels) return
  const pPts = resample(raw, 3.1)
  for (let i = 1; i < pPts.length; i++) {
    const a = pPts[i - 1]
    const b = pPts[i]
    const [nx, nz] = inward(a, b)
    const off = 0.23
    const [u0, v0, u1, v1] = boardUv(panelIdx.n++, distance(a, b) / PANEL_H)
    bag.quad(
      'board',
      [a[0] + nx * off, 0.06, a[1] + nz * off],
      [b[0] + nx * off, 0.06, b[1] + nz * off],
      [b[0] + nx * off, 0.06 + PANEL_H, b[1] + nz * off],
      [a[0] + nx * off, 0.06 + PANEL_H, a[1] + nz * off],
      [u0, v0, u1, v1],
    )
    bag.quad(
      'panelBack',
      [a[0] + nx * off, 0.06 + PANEL_H, a[1] + nz * off],
      [b[0] + nx * off, 0.06 + PANEL_H, b[1] + nz * off],
      [b[0], 0.06 + PANEL_H, b[1]],
      [a[0], 0.06 + PANEL_H, a[1]],
    )
  }
}

/** second band of 1.2 m club panels behind the east stand (V-15 to V-21) on a light steel frame */
function rearPanels(bag: ClubBag, slot: SlotId, s0: number, s1: number, d: number, yBase: number, panelIdx: { n: number }) {
  const y0 = yBase + 0.62
  const y1 = y0 + REAR_PANEL_H
  const list = samplesOf(slot, s0, s1, 3.1, d)
  for (let i = 1; i < list.length; i++) {
    const [u0, v0, u1, v1] = boardUv(panelIdx.n++, distance(ringPt(slot, list[i - 1], d, y0), ringPt(slot, list[i], d, y0)) / REAR_PANEL_H)
    const sub = samplesOf(slot, list[i - 1], list[i], 1.8, d)
    for (let k = 1; k < sub.length; k++) {
      const t0 = (k - 1) / (sub.length - 1)
      const t1 = k / (sub.length - 1)
      const a0 = ringPt(slot, sub[k - 1], d - 0.03, y0)
      const b0 = ringPt(slot, sub[k], d - 0.03, y0)
      const b1 = ringPt(slot, sub[k], d - 0.03, y1)
      const a1 = ringPt(slot, sub[k - 1], d - 0.03, y1)
      bag.quad('board', a0, b0, b1, a1, [u0 + (u1 - u0) * t0, v0, u0 + (u1 - u0) * t1, v1])
      const ba0 = ringPt(slot, sub[k - 1], d + 0.04, y0)
      const bb0 = ringPt(slot, sub[k], d + 0.04, y0)
      const bb1 = ringPt(slot, sub[k], d + 0.04, y1)
      const ba1 = ringPt(slot, sub[k - 1], d + 0.04, y1)
      bag.quad('panelBack', bb0, ba0, ba1, bb1)
    }
  }
  const posts = samplesOf(slot, s0, s1, 3.0, d)
  for (const s of posts) {
    bag.beam('fenceSteel', ringPt(slot, s, d + 0.06, yBase - 0.08), ringPt(slot, s, d + 0.06, y1 + 0.05), 0.055)
    bag.beam('fenceSteel', ringPt(slot, s, d + 0.06, y0 + REAR_PANEL_H * 0.65), ringPt(slot, s, d + 0.72, yBase - 0.04), 0.04)
  }
  for (const ry of [y0, y1 + 0.02]) {
    for (let i = 1; i < posts.length; i++) {
      bag.beam('fenceSteel', ringPt(slot, posts[i - 1], d + 0.06, ry), ringPt(slot, posts[i], d + 0.06, ry), 0.04)
    }
  }
}

/** plain grey bar rail behind the last row everywhere outside the east panel band */
function rearRail(bag: ClubBag, slot: SlotId, s0: number, s1: number, d = RING_BACK + 0.16, yBase = RING_TOP) {
  const y0 = yBase + 0.04
  const y1 = y0 + RAIL_H
  const posts = samplesOf(slot, s0, s1, 2.5, d)
  for (const s of posts) bag.beam('fenceSteel', ringPt(slot, s, d, yBase - 0.06), ringPt(slot, s, d, y1 + 0.02), 0.045)
  for (const ry of [y0 + 0.18, y0 + 0.6, y1]) {
    for (let i = 1; i < posts.length; i++) {
      bag.beam('fenceSteel', ringPt(slot, posts[i - 1], d, ry), ringPt(slot, posts[i], d, ry), 0.036)
    }
  }
}

export function buildBowl(bag: ClubBag) {
  buildGapsAndStairs(bag)

  const fD = tierFront(TIERS.ring) + 0.05
  const panelIdx = { n: 0 }

  // main stand clear glass front fence + 1 m club panels (open at MAIN.tunnel and RAMP)
  frontFenceChain(bag, [pt2('N', northS(MAIN.from), fD), pt2('N', northS(MAIN.tunnel[0]), fD)], { glass: true, panelIdx })
  frontFenceChain(bag, [pt2('N', northS(MAIN.tunnel[1]), fD), pt2('N', northS(MAIN.to), fD)], { glass: true, panelIdx })
  frontFenceChain(bag, [pt2('N', northS(MAIN.to), fD), pt2('N', northS(MAIN.wideStair[1]), fD)], { glass: false, panelIdx })

  // continuous wire-mesh front fence + 1 m club panels around the entire rest of the bowl
  const ringChain: Pt2[] = [
    pt2('N', northS(RAMP.x[1] + 0.1), fD),
    ...slotPts('NE', degS('NE', 271), degS('NE', CURVES.north[1]), fD),
    ...slotPts('SE', degS('SE', CURVES.fans[0]), degS('SE', CURVES.east[3]), fD),
    ...slotPts('S', southS(24.3), southS(-25.1), fD),
    ...slotPts('SW', degS('SW', CURVES.southEast[0]), degS('SW', CURVES.southEast[4]), fD),
    ...slotPts('NW', degS('NW', CURVES.southWest[0]), degS('NW', CURVES.southWest[4]), fD),
    pt2('N', northS(-39.1), fD),
    pt2('N', northS(MAIN.from), fD),
  ]
  const gates: Pt2[] = [
    pt2('NE', degS('NE', CURVES.west[1]), fD),
    pt2('NE', degS('NE', CURVES.west[2]), fD),
    pt2('SE', degS('SE', CURVES.east[1]), fD),
    pt2('SE', degS('SE', CURVES.east[2]), fD),
    pt2('S', southS(-0.4), fD),
    pt2('SW', degS('SW', CURVES.southEast[2]), fD),
    pt2('SW', degS('SW', CURVES.southEast[3]), fD),
    pt2('NW', degS('NW', CURVES.southWest[1]), fD),
    pt2('NW', degS('NW', CURVES.southWest[2]), fD),
    pt2('NW', degS('NW', CURVES.southWest[3]), fD),
  ]
  frontFenceChain(bag, ringChain, { glass: false, gates, panelIdx })

  // second band of 1.2 m club panels behind the east side (V-15 to V-21), gap at middle stair x = -0.4
  const rearIdx = { n: 1 }
  rearPanels(bag, 'SE', degS('SE', CURVES.east[0]), degS('SE', CURVES.east[2]), RING_BACK + 0.18, RING_TOP, rearIdx)
  rearPanels(bag, 'SE', degS('SE', CURVES.east[2]), degS('SE', CURVES.east[3]), EAST_BACK + 0.18, EAST_TOP, rearIdx)
  rearPanels(bag, 'S', southS(24.3), southS(0.9), EAST_BACK + 0.18, EAST_TOP, rearIdx)
  rearPanels(bag, 'S', southS(-1.7), southS(-25.1), EAST_BACK + 0.18, EAST_TOP, rearIdx)
  rearPanels(bag, 'SW', degS('SW', CURVES.southEast[0]), degS('SW', CURVES.southEast[1]), EAST_BACK + 0.18, EAST_TOP, rearIdx)
  rearPanels(bag, 'SW', degS('SW', CURVES.southEast[1]), degS('SW', CURVES.southEast[2]), RING_BACK + 0.18, RING_TOP, rearIdx)

  // plain grey bar rail behind the last row everywhere else (open at south wide stair & north entrance)
  rearRail(bag, 'SW', degS('SW', CURVES.southEast[2]), degS('SW', CURVES.southEast[4]))
  rearRail(bag, 'NW', degS('NW', CURVES.southWest[0]), degS('NW', CURVES.southWest[4]))
  rearRail(bag, 'N', northS(-39.1), northS(SIDE_STAIRS.south[0]))
  rearRail(bag, 'NE', degS('NE', CURVES.west[0]), degS('NE', CURVES.north[1] - 3))
  rearRail(bag, 'SE', degS('SE', CURVES.fans[0] + 4), degS('SE', CURVES.east[0]))
}
