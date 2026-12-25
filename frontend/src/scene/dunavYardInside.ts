import type { SlotId } from '../stadium/types'
import {
  BESIDE, COVERED, CURVES, EAST_STAIRS, FRONT_D, FRONT_H, GROUND, northS, notchCut,
  ringPt, samplesOf, shape, southS, sweepSlot, TIERS, TUNNEL,
} from './dunavYardKit'
import { lowUv } from './dunavYardTex'
import type { ClubBag, V } from './minyorClubKit'

const FENCE_D = FRONT_D + 0.06
const FENCE_TOP = FRONT_H + 2.0
const PANEL_BOT = FRONT_H + 0.02
const PANEL_TOP = FRONT_H + 1.02

/** one team or officials shelter: white shell outside, blue inside, see-through curved ends, dark sport seats */
function shelter(bag: ClubBag, x0: number, x1: number, seats: number) {
  const outer: [number, number][] = [
    [-52.62, 0.02], [-52.62, 1.28], [-52.45, 1.66], [-52.08, 1.94], [-51.58, 2.06], [-51.08, 2.01],
  ]
  const inner: [number, number][] = [
    [-52.54, 0.04], [-52.54, 1.26], [-52.38, 1.61], [-52.04, 1.87], [-51.57, 1.99], [-51.11, 1.94],
  ]
  for (let i = 1; i < outer.length; i++) {
    const [pz, py] = outer[i - 1]
    const [z, y] = outer[i]
    bag.quad('shelterWhite', [x0, py, pz], [x1, py, pz], [x1, y, z], [x0, y, z])
    const [ipz, ipy] = inner[i - 1]
    const [iz, iy] = inner[i]
    bag.quad('shelterBlue', [x1, ipy, ipz], [x0, ipy, ipz], [x0, iy, iz], [x1, iy, iz])
  }
  // front lip trim
  const [oz, oy] = outer[outer.length - 1]
  const [iz, iy] = inner[inner.length - 1]
  bag.quad('darkSteel', [x0, iy, iz], [x1, iy, iz], [x1, oy, oz], [x0, oy, oz])

  // curved see-through end cheeks + dark steel ribs along the length
  const ribs = Math.max(2, Math.round((x1 - x0) / 2.2))
  for (let k = 0; k <= ribs; k++) {
    const x = x0 + ((x1 - x0) * k) / ribs
    for (let i = 1; i < outer.length; i++) {
      bag.beam('darkSteel', [x, outer[i - 1][1], outer[i - 1][0]], [x, outer[i][1], outer[i][0]], 0.055)
    }
    bag.beam('darkSteel', [x, 0, -51.15], [x, 1.98, -51.15], 0.05)
  }
  bag.beam('darkSteel', [x0, 1.98, -51.15], [x1, 1.98, -51.15], 0.055)
  for (const x of [x0, x1]) {
    // non-overlapping fan for the curved see-through polycarbonate end panel
    const hub: V = [x, 0.04, -52.56]
    const loop: V[] = [
      ...outer.slice(1).map(([z, y]): V => [x, y, z]),
      [x, 0.04, -51.14],
    ]
    for (let i = 1; i < loop.length; i++) bag.quad('clear', hub, loop[i - 1], loop[i], hub)
  }

  // dark sport bucket seats on a low steel frame
  bag.box('darkSteel', [(x0 + x1) / 2, 0.22, -52.1], x1 - x0 - 0.16, 0.34, 0.1)
  const pad = 0.42
  for (let i = 0; i < seats; i++) {
    const t = seats > 1 ? i / (seats - 1) : 0.5
    const sx = x0 + pad + (x1 - x0 - 2 * pad) * t
    bag.box('seatDark', [sx, 0.44, -52.02], 0.46, 0.08, 0.44)
    bag.box('seatDark', [sx, 0.84, -52.26], 0.44, 0.72, 0.09)
    bag.box('seatDark', [sx, 1.24, -52.27], 0.26, 0.14, 0.08)
  }
}

/** curved pale-beige concrete retaining wall with white top edge closing the NE sprint pocket */
function sprintPocketWall(bag: ClubBag) {
  const cut = notchCut()
  const pad = 0.004
  const sA = cut.sOuter0 - pad
  const sB = cut.sOuter1 + pad
  const knee = 0.018
  const steps = 28
  const pts: { s: number; d: number; y: number }[] = []
  for (let i = 0; i <= steps; i++) {
    const s = sA + ((sB - sA) * i) / steps
    let d = cut.dCut - 0.14
    let y = cut.hCut + 0.06
    if (s <= cut.sInner0) {
      const t = Math.max(0, Math.min(1, (s - sA) / (cut.sInner0 - sA)))
      const sm = t * t * (3 - 2 * t)
      // stay strictly forward of the 1-row step cheek (-0.15) across the flank
      d = FRONT_D - 0.05 + (-0.28 - (FRONT_D - 0.05)) * sm
      y = FRONT_H + (cut.hMid + 0.1 - FRONT_H) * sm
    } else if (s < cut.sInner0 + knee) {
      const t = (s - cut.sInner0) / knee
      const sm = t * t * (3 - 2 * t)
      d = -0.28 + (cut.dCut - 0.14 - -0.28) * sm
      y = cut.hMid + 0.1 + (cut.hCut + 0.06 - (cut.hMid + 0.1)) * sm
    } else if (s >= cut.sInner1) {
      const t = Math.max(0, Math.min(1, (sB - s) / (sB - cut.sInner1)))
      const sm = t * t * (3 - 2 * t)
      d = FRONT_D - 0.05 + (-0.28 - (FRONT_D - 0.05)) * sm
      y = FRONT_H + (cut.hMid + 0.1 - FRONT_H) * sm
    } else if (s > cut.sInner1 - knee) {
      const t = (cut.sInner1 - s) / knee
      const sm = t * t * (3 - 2 * t)
      d = -0.28 + (cut.dCut - 0.14 - -0.28) * sm
      y = cut.hMid + 0.1 + (cut.hCut + 0.06 - (cut.hMid + 0.1)) * sm
    }
    pts.push({ s, d, y })
  }
  let u = 0
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]
    const b = pts[i]
    const pA0 = ringPt('NE', a.s, a.d, -0.05)
    const pB0 = ringPt('NE', b.s, b.d, -0.05)
    const pA1 = ringPt('NE', a.s, a.d, a.y)
    const pB1 = ringPt('NE', b.s, b.d, b.y)
    const pA2 = ringPt('NE', a.s, a.d + 0.26, a.y)
    const pB2 = ringPt('NE', b.s, b.d + 0.26, b.y)
    const segLen = Math.hypot(pB0[0] - pA0[0], pB0[2] - pA0[2])
    bag.quad('concrete', pA0, pB0, pB1, pA1, [u, 0, u + segLen, b.y])
    // crisp white top edge
    bag.quad('white', pA1, pB1, pB2, pA2)
    bag.quad('white', [pA1[0], a.y - 0.09, pA1[2]], [pB1[0], b.y - 0.09, pB1[2]], pB1, pA1)
    // cap back to the raised terrace so no void or step notch shows from above
    const backD = cut.dCut + 0.45
    const rA = ringPt('NE', a.s, backD, a.y - 0.04)
    const rB = ringPt('NE', b.s, backD, b.y - 0.04)
    bag.quad('concrete', pA2, pB2, rB, rA, [u, 0, u + segLen, 1.8])
    u += segLen
  }
  sweepSlot(bag, 'concrete', 'NE', cut.sInner0, cut.sInner1, [cut.dCut, GROUND], [cut.dCut, cut.hCut], { step: 2.2 })
}

/** one orange barred gate interrupting the front fence near a stair */
function orangeGate(bag: ClubBag, slot: SlotId, s0: number, s1: number) {
  const a0 = ringPt(slot, s0, FENCE_D, FRONT_H)
  const b0 = ringPt(slot, s1, FENCE_D, FRONT_H)
  const b1 = ringPt(slot, s1, FENCE_D, FENCE_TOP)
  const a1 = ringPt(slot, s0, FENCE_D, FENCE_TOP)
  const w = Math.hypot(b0[0] - a0[0], b0[2] - a0[2])
  bag.quad('barsOrange', a0, b0, b1, a1, [0, 0, Math.max(1, w / 1.4), 1])
  bag.beam('orangeSteel', a0, a1, 0.085)
  bag.beam('orangeSteel', b0, b1, 0.085)
  bag.beam('orangeSteel', a1, b1, 0.075)
  bag.beam('orangeSteel', [a0[0], FRONT_H + 0.05, a0[2]], [b0[0], FRONT_H + 0.05, b0[2]], 0.075)
}

/** front wall fence run: dark-blue posts, rails, see-through bars/mesh, and 1 m lower club panels */
function frontRun(
  bag: ClubBag,
  slot: SlotId,
  s0: number,
  s1: number,
  mesh: boolean,
  panelIdx: { n: number },
  gates: number[] = [],
) {
  const radius = shape.r0 + FENCE_D
  const slotLen = slot === 'N' || slot === 'S' ? 69.7 : (radius * Math.PI) / 2
  const halfGate = 0.78 / slotLen
  const cuts = gates.filter((g) => g > s0 + halfGate && g < s1 - halfGate).sort((a, b) => a - b)

  const spans: [number, number][] = []
  let cur = s0
  for (const g of cuts) {
    spans.push([cur, g - halfGate])
    orangeGate(bag, slot, g - halfGate, g + halfGate)
    cur = g + halfGate
  }
  spans.push([cur, s1])

  for (const [a, b] of spans) {
    if (b - a < 1e-4) continue
    // see-through bars (straights) or wire mesh (curves)
    sweepSlot(bag, mesh ? 'meshBlue' : 'barsBlue', slot, a, b, [FENCE_D, FRONT_H + 0.04], [FENCE_D, FENCE_TOP], { tile: 1.8, step: 2.4 })
    // dark-blue steel posts every ~2.5 m and 3 horizontal rails
    const posts = samplesOf(a, b, 2.5, radius)
    for (const s of posts) {
      bag.beam('blueSteel', ringPt(slot, s, FENCE_D, FRONT_H - 0.04), ringPt(slot, s, FENCE_D, FENCE_TOP + 0.04), 0.068)
    }
    for (const y of [FRONT_H + 0.06, PANEL_TOP + 0.02, FENCE_TOP]) {
      for (let i = 1; i < posts.length; i++) {
        bag.beam('blueSteel', ringPt(slot, posts[i - 1], FENCE_D, y), ringPt(slot, posts[i], FENCE_D, y), 0.048)
      }
    }
    // 1 m high club panels on lower half, alternating light/dark club branding
    const panels = samplesOf(a, b, 3.2, radius)
    for (let i = 1; i < panels.length; i++) {
      const [u0, v0, u1, v1] = lowUv(panelIdx.n++, (panels[i] - panels[i - 1]) * slotLen / (PANEL_TOP - PANEL_BOT))
      const sub = samplesOf(panels[i - 1], panels[i], 1.8, radius)
      for (let k = 1; k < sub.length; k++) {
        const t0 = (k - 1) / (sub.length - 1)
        const t1 = k / (sub.length - 1)
        const p0 = ringPt(slot, sub[k - 1], FENCE_D - 0.04, PANEL_BOT)
        const p1 = ringPt(slot, sub[k], FENCE_D - 0.04, PANEL_BOT)
        const p2 = ringPt(slot, sub[k], FENCE_D - 0.04, PANEL_TOP)
        const p3 = ringPt(slot, sub[k - 1], FENCE_D - 0.04, PANEL_TOP)
        bag.quad('board', p0, p1, p2, p3, [u0 + (u1 - u0) * t0, v0, u0 + (u1 - u0) * t1, v1])
        const b0 = ringPt(slot, sub[k - 1], FENCE_D + 0.03, PANEL_BOT)
        const b1 = ringPt(slot, sub[k], FENCE_D + 0.03, PANEL_BOT)
        const b2 = ringPt(slot, sub[k], FENCE_D + 0.03, PANEL_TOP)
        const b3 = ringPt(slot, sub[k - 1], FENCE_D + 0.03, PANEL_TOP)
        bag.quad('blueBack', b1, b0, b3, b2)
      }
    }
  }
}

/** closed south blocks get only the dark-blue steel fence posts */
function postsOnly(bag: ClubBag, slot: SlotId, s0: number, s1: number) {
  for (const s of samplesOf(s0, s1, 2.6, shape.r0 + FENCE_D)) {
    bag.beam('blueSteel', ringPt(slot, s, FENCE_D, FRONT_H - 0.04), ringPt(slot, s, FENCE_D, FENCE_TOP), 0.068)
  }
}

/** low blue waist rail on top of sector S-1's raised concrete front wall */
function coveredRail(bag: ClubBag) {
  const y0 = TIERS.covered.h0
  const y1 = y0 + 0.85
  const z = -(shape.r0 + FENCE_D)
  const [x0, x1] = COVERED
  for (const y of [y0 + 0.45, y1]) bag.beam('blueSteel', [x0, y, z], [x1, y, z], 0.05)
  const n = Math.round((x1 - x0) / 2.4)
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    bag.beam('blueSteel', [x, y0 - 0.04, z], [x, y1 + 0.02, z], 0.06)
  }
}

export function buildInside(bag: ClubBag) {
  // two team shelters + small officials shelter on the west blue strip
  shelter(bag, -11, 0, 16)
  shelter(bag, 0.3, 1.7, 2)
  shelter(bag, 2, 14, 18)

  sprintPocketWall(bag)

  const cut = notchCut()
  const idx = { n: 0 }
  // west straight: beside roof blocks + low rail on S-1
  frontRun(bag, 'N', northS(BESIDE[0][0]), northS(BESIDE[0][1]), false, idx, [northS(-19.5)])
  coveredRail(bag)
  frontRun(bag, 'N', northS(BESIDE[1][0]), northS(BESIDE[1][1]), false, idx, [northS(20.5)])

  // NW curve: closed D-17 (posts only), seated A-1 and A-2 (mesh + panels + orange gates)
  postsOnly(bag, 'NW', CURVES.NW[0] / 90, CURVES.NW[1] / 90)
  frontRun(bag, 'NW', CURVES.NW[1] / 90, CURVES.NW[3] / 90, true, idx, [CURVES.NW[2] / 90])

  // NE curve: seated A-5, B-6, B-7 (skipping sprint pocket)
  frontRun(bag, 'NE', CURVES.NE[0] / 90, cut.sOuter0, true, idx, [(CURVES.NE[0] + 2.5) / 90])
  frontRun(bag, 'NE', cut.sOuter1, CURVES.NE[3] / 90, true, idx, [CURVES.NE[2] / 90])

  // SE curve: V-8, V-9, V-10
  frontRun(bag, 'SE', CURVES.SE[0] / 90, CURVES.SE[3] / 90, true, idx, [CURVES.SE[1] / 90, CURVES.SE[2] / 90])

  // east straight: V-11 and G-12 (skipping the tunnel |x| < TUNNEL.front)
  frontRun(bag, 'S', southS(EAST_STAIRS[1]), southS(TUNNEL.front), false, idx, [southS(9.5)])
  frontRun(bag, 'S', southS(-TUNNEL.front), southS(EAST_STAIRS[0]), false, idx, [southS(-9.5)])

  // SW curve: seated G-13, G-14, then closed D-15, D-16 (posts only)
  frontRun(bag, 'SW', CURVES.SW[0] / 90, CURVES.SW[2] / 90, true, idx, [CURVES.SW[1] / 90])
  postsOnly(bag, 'SW', CURVES.SW[2] / 90, CURVES.SW[4] / 90)
}
