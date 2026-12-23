import { BENDS, farTerrace, guestShallow, guestTerrace, mainTerrace, ticha } from '../demo/ticha'
import { pathPoint, slotAt, slotLength, tierFront } from '../stadium/geometry'
import type { SlotId, TierProfile } from '../stadium/types'
import { type Bag, type Name, type V } from './tichaFarKit'

const { shape } = ticha

const STRETCH = 4.3
const FENCE_H = 1.1
const BEND_START = 0.86
const BEND_OUT = 0.17
// extrude.ts pushes bare front wall panels to d0 - 0.09 and trim strips to d0 - 0.13
const WALL_PAD = 0.145
const FENCE_D = 0.07
const GATE_W = 1.0
const GATE_H = 1.1

interface Run {
  slot: SlotId
  s0: number
  s1: number
  profile: TierProfile
  visitor?: boolean
  startGreen?: boolean
}

interface GateSpec {
  slot: SlotId
  s: number
  profile: TierProfile
  open?: 'double'
  meshWidth?: number
}

const RUNS: Run[] = [
  { slot: 'NW', s0: BENDS.mainLeft, s1: 1, profile: mainTerrace, startGreen: true },
  { slot: 'N', s0: 0, s1: 1, profile: mainTerrace },
  { slot: 'NE', s0: 0, s1: BENDS.mainRight, profile: mainTerrace },
  { slot: 'SE', s0: BENDS.guestFrom, s1: BENDS.guestDeep, profile: guestShallow, visitor: true, startGreen: true },
  { slot: 'SE', s0: BENDS.guestDeep, s1: BENDS.guestTo, profile: guestTerrace, visitor: true },
  { slot: 'SE', s0: BENDS.guestTo, s1: 1, profile: farTerrace, startGreen: true },
  { slot: 'S', s0: 0, s1: 1, profile: farTerrace, startGreen: true },
  { slot: 'SW', s0: 0, s1: BENDS.farLeft, profile: farTerrace },
]

// yellow single-leaf 1 m gates at foot of main stairs (x -8.6 opens in c2) and yellow spots on Б in c5/c7
const GATES: GateSpec[] = [
  { slot: 'N', s: slotAt(shape, 'N', -53.5), profile: mainTerrace },
  { slot: 'N', s: slotAt(shape, 'N', -8.6), profile: mainTerrace, open: 'double' },
  { slot: 'N', s: slotAt(shape, 'N', 54.3), profile: mainTerrace },
  { slot: 'S', s: slotAt(shape, 'S', 48.5), profile: farTerrace },
  { slot: 'S', s: slotAt(shape, 'S', -8), profile: farTerrace, meshWidth: 1.8 },
  { slot: 'S', s: slotAt(shape, 'S', -49.1), profile: farTerrace },
]

const pointAt = (slot: SlotId, s: number, d: number, y: number): V => {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, y, p.z]
}

function drawGate(bag: Bag, g: GateSpec) {
  const front = tierFront(g.profile) - FENCE_D
  const h = g.profile.h0 + 0.02
  const len = slotLength(shape, g.slot, front)
  const halfS = (g.meshWidth ?? GATE_W) / 2 / len
  const p = pathPoint(shape, g.slot, g.s, front)
  const tx = p.nz
  const tz = -p.nx
  const pL = pathPoint(shape, g.slot, Math.max(0, g.s - halfS), front)
  const pR = pathPoint(shape, g.slot, Math.min(1, g.s + halfS), front)

  const leaf = (hinge: V, dirX: number, dirZ: number, w: number, openAngle: number) => {
    const c = Math.cos(openAngle)
    const s = Math.sin(openAngle)
    const dx = dirX * c - dirZ * s
    const dz = dirX * s + dirZ * c
    const end = (t: number, y: number): V => [hinge[0] + dx * w * t, y, hinge[2] + dz * w * t]
    for (const y of [h + 0.08, h + GATE_H * 0.52, h + GATE_H - 0.03]) bag.beam('yellow', end(0, y), end(1, y), 0.045)
    for (const t of [0, 1]) bag.beam('yellow', end(t, h), end(t, h + GATE_H), 0.055)
    bag.quad('yellow', [end(0, h + 0.08), end(1, h + 0.08), end(1, h + GATE_H * 0.52), end(0, h + GATE_H * 0.52)])
    bag.beam('yellow', end(0, h + 0.08), end(1, h + GATE_H - 0.03), 0.03)
    const bars = Math.max(2, Math.round(w / 0.16))
    for (let i = 1; i < bars; i++) bag.beam('yellow', end(i / bars, h + 0.52), end(i / bars, h + GATE_H - 0.03), 0.02)
  }

  for (const post of [pL, pR]) {
    bag.tube('yellow', [post.x, h - 0.02, post.z], [post.x, h + GATE_H + 0.06, post.z], 0.038, 8)
  }
  if (g.meshWidth) {
    const leaf = (t: number, y: number): V => [pL.x + (pR.x - pL.x) * t, y, pL.z + (pR.z - pL.z) * t]
    for (const [a, b] of [[0, 0.49], [0.51, 1]]) {
      bag.quad('meshYellow', [leaf(a, h), leaf(b, h), leaf(b, h + GATE_H), leaf(a, h + GATE_H)], g.meshWidth / 2, GATE_H)
      for (const y of [h, h + GATE_H * 0.55, h + GATE_H]) bag.beam('yellow', leaf(a, y), leaf(b, y), 0.04)
      for (const t of [a, b]) bag.beam('yellow', leaf(t, h), leaf(t, h + GATE_H), 0.04)
    }
  } else if (g.open === 'double') {
    const hingeL: V = [pL.x, 0, pL.z]
    const hingeR: V = [pR.x, 0, pR.z]
    // swing both yellow leaves out toward the pitch like c2.png
    const leafW = 0.72
    leaf(hingeL, tx, tz, leafW, -1.15)
    leaf(hingeR, -tx, -tz, leafW, 1.15)
  } else {
    leaf([pL.x, 0, pL.z], pR.x - pL.x, pR.z - pL.z, 1, 0)
  }
}

function drawWallAndFence(bag: Bag, run: Run, gates: GateSpec[]) {
  const front = tierFront(run.profile)
  const h = run.profile.h0
  const len = slotLength(shape, run.slot, front)
  const totalM = (run.s1 - run.s0) * len
  const nStretch = Math.max(1, Math.round(totalM / STRETCH))

  const gateRanges = gates.filter((g) => g.slot === run.slot).map((g) => {
    const half = ((g.meshWidth ?? GATE_W) / 2 + 0.06) / len
    return [Math.max(run.s0, g.s - half), Math.min(run.s1, g.s + half)] as [number, number]
  }).filter(([a, b]) => b > a)

  const clipOut = (a: number, b: number): [number, number][] => {
    let segs: [number, number][] = [[a, b]]
    for (const [ga, gb] of gateRanges) {
      segs = segs.flatMap(([x, y]) => {
        if (gb <= x || ga >= y) return [[x, y]]
        const out: [number, number][] = []
        if (ga > x + 1e-4) out.push([x, ga])
        if (gb < y - 1e-4) out.push([gb, y])
        return out
      })
    }
    return segs
  }

  for (let i = 0; i < nStretch; i++) {
    const sa = run.s0 + ((run.s1 - run.s0) * i) / nStretch
    const sb = run.s0 + ((run.s1 - run.s0) * (i + 1)) / nStretch
    const isGreen = (i % 2 === 1) !== !!run.startGreen
    const wallMat: Name = isGreen ? 'green' : 'white'
    const meshMat: Name = isGreen ? 'meshGreen' : 'meshWhite'

    // paint the front face and coping slab over the concrete wall + trim
    const sub = Math.max(1, Math.ceil((sb - sa) * (run.slot === 'N' || run.slot === 'S' ? 2 : 18)))
    for (let k = 0; k < sub; k++) {
      const a = sa + ((sb - sa) * k) / sub
      const b = sa + ((sb - sa) * (k + 1)) / sub
      const p0 = pointAt(run.slot, a, front - WALL_PAD, 0)
      const p1 = pointAt(run.slot, b, front - WALL_PAD, 0)
      const p2 = pointAt(run.slot, b, front - WALL_PAD, h + 0.015)
      const p3 = pointAt(run.slot, a, front - WALL_PAD, h + 0.015)
      bag.quad(wallMat, [p0, p1, p2, p3])
      const c0 = pointAt(run.slot, a, front - WALL_PAD, h + 0.015)
      const c1 = pointAt(run.slot, b, front - WALL_PAD, h + 0.015)
      const c2 = pointAt(run.slot, b, front + 0.06, h + 0.015)
      const c3 = pointAt(run.slot, a, front + 0.06, h + 0.015)
      bag.quad(wallMat, [c0, c1, c2, c3])
    }

    // visitors' curve only mounts white mesh panels over white stretches
    if (run.visitor && isGreen) continue

    for (const [xa, xb] of clipOut(sa, sb)) {
      const spanM = (xb - xa) * len
      if (spanM < 0.18) continue
      const fSub = Math.max(1, Math.ceil((xb - xa) * (run.slot === 'N' || run.slot === 'S' ? 1 : 12)))
      const midY = h + FENCE_H * BEND_START
      const topY = h + FENCE_H

      for (let k = 0; k < fSub; k++) {
        const a = xa + ((xb - xa) * k) / fSub
        const b = xa + ((xb - xa) * (k + 1)) / fSub
        const segLen = (b - a) * len
        const b0 = pointAt(run.slot, a, front - FENCE_D, h + 0.02)
        const b1 = pointAt(run.slot, b, front - FENCE_D, h + 0.02)
        const m0 = pointAt(run.slot, a, front - FENCE_D, midY)
        const m1 = pointAt(run.slot, b, front - FENCE_D, midY)
        const t0 = pointAt(run.slot, a, front - FENCE_D - BEND_OUT, topY)
        const t1 = pointAt(run.slot, b, front - FENCE_D - BEND_OUT, topY)
        bag.quad(meshMat, [b0, b1, m1, m0], segLen, FENCE_H * BEND_START)
        bag.quad(meshMat, [m0, m1, t1, t0], segLen, FENCE_H * (1 - BEND_START) + 0.06)
        bag.beam(wallMat, [b0[0], h + 0.06, b0[2]], [b1[0], h + 0.06, b1[2]], 0.035)
        bag.beam(wallMat, [b0[0], h + FENCE_H * 0.45, b0[2]], [b1[0], h + FENCE_H * 0.45, b1[2]], 0.028)
        bag.beam(wallMat, m0, m1, 0.032)
        bag.beam(wallMat, t0, t1, 0.036)
      }

      const posts = Math.max(1, Math.round(spanM / 2.15))
      for (let p = 0; p <= posts; p++) {
        const sp = xa + ((xb - xa) * p) / posts
        const bot = pointAt(run.slot, sp, front - FENCE_D, h)
        const mid = pointAt(run.slot, sp, front - FENCE_D, midY)
        const top = pointAt(run.slot, sp, front - FENCE_D - BEND_OUT, topY)
        bag.tube(wallMat, bot, mid, 0.026, 6)
        bag.tube(wallMat, mid, top, 0.024, 6)
      }
    }
  }

  // tall thin green posts standing in front of the visitors' terrace (c6)
  if (run.visitor) {
    const postCount = Math.max(2, Math.round(totalM / 4.2))
    for (let i = 0; i <= postCount; i++) {
      const s = run.s0 + ((run.s1 - run.s0) * i) / postCount
      const bot = pointAt(run.slot, s, front - WALL_PAD - 0.14, 0)
      const top = pointAt(run.slot, s, front - WALL_PAD - 0.14, 2.75)
      bag.tube('green', bot, top, 0.034, 6)
    }
  }
}

/** point 1: alternating white/green front wall paint, welded mesh fence, yellow gates */
export function buildFrontFence(bag: Bag) {
  for (const run of RUNS) drawWallAndFence(bag, run, GATES)
  for (const gate of GATES) drawGate(bag, gate)
}
