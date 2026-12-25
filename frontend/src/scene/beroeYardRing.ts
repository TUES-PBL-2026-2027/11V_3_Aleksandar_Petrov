import { GATE, SPRINT_ROWS, TIERS, TUNNEL } from '../demo/beroe'
import { rowDepth, rowHeight } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { closeRadialStep, curveArcs, FRONT_D, FRONT_H, GROUND, ringPt, samplesOf, sweepRibbon, sweepSlot } from './beroeYardKit'
import { buildOuter } from './beroeYardOuter'
import { uvOf, type BoardRect } from './beroeYardTex'
import type { ClubBag, V } from './minyorClubKit'

const PANEL_ORDER: BoardRect[] = ['club', 'town', 'year', 'crestBar', 'darkBar']

/** smooth height of the asphalt walk behind the ring, sinking from ~7.5 at main stand to ~3 at low side */
export function walkHeight(slot: 'NW' | 'NE' | 'SE' | 'SW', s: number): number {
  if (slot === 'NW') return 4.2 + 3.4 * Math.sin(s * Math.PI * 0.5)
  if (slot === 'NE') return 7.6 - 3.2 * Math.pow(s, 1.35)
  if (slot === 'SE') return 3.35 - 0.3 * Math.sin(s * Math.PI)
  return 3.05 + 0.5 * s
}

/** front green mesh fence (1.7 m) with green posts every 2.5 m along a slot range */
function meshFence(bag: ClubBag, slot: SlotId, s0: number, s1: number) {
  const d = FRONT_D + 0.08
  sweepSlot(bag, 'fence', slot, s0, s1, [d, FRONT_H], [d, FRONT_H + 1.7], { tile: 2.5, step: 2.5 })
  for (const s of samplesOf(s0, s1, 2.5, 52.4)) {
    bag.beam('greenSteel', ringPt(slot, s, d, FRONT_H - 0.04), ringPt(slot, s, d, FRONT_H + 1.74), 0.075)
  }
}

/** pitch-side club panels (0.9 m high) along the front wall, proud of Bowl's -0.09 m fascia panels */
function wallPanels(bag: ClubBag, slot: SlotId, s0: number, s1: number, idx: { n: number }) {
  const d = FRONT_D - 0.16
  const list = samplesOf(s0, s1, 5.8, 52.4)
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]]
    const pad = (b - a) * 0.035
    const [u0, v0, u1, v1] = uvOf(PANEL_ORDER[idx.n++ % PANEL_ORDER.length])
    const sub = samplesOf(a + pad, b - pad, 2.2, 52.4)
    for (let k = 1; k < sub.length; k++) {
      const t0 = (k - 1) / (sub.length - 1)
      const t1 = k / (sub.length - 1)
      const p0 = ringPt(slot, sub[k - 1], d, 0.52)
      const p1 = ringPt(slot, sub[k], d, 0.52)
      const p2 = ringPt(slot, sub[k], d, 1.42)
      const p3 = ringPt(slot, sub[k - 1], d, 1.42)
      bag.quad('board', p0, p1, p2, p3, [u0 + (u1 - u0) * t0, v0, u0 + (u1 - u0) * t1, v1])
    }
  }
}

/** low green rail along the main stand's outer front wall (keeping sightlines clear) + steward gates */
function mainFront(bag: ClubBag, idx: { n: number }) {
  const z = -52.4
  for (const [x0, x1] of [[-38.2, -19.8], [15.2, 35.6]]) {
    for (const y of [1.95, 2.38]) bag.beam('greenSteel', [x0, y, z - 0.08], [x1, y, z - 0.08], 0.055)
    const n = Math.max(2, Math.round((x1 - x0) / 2.5))
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n
      bag.beam('greenSteel', [x, FRONT_H - 0.04, z - 0.08], [x, 2.42, z - 0.08], 0.065)
    }
    const count = Math.max(1, Math.round((x1 - x0) / 5.5))
    for (let i = 0; i < count; i++) {
      const a = x0 + ((x1 - x0) * i) / count + 0.12
      const b = x0 + ((x1 - x0) * (i + 1)) / count - 0.12
      const uv = uvOf(PANEL_ORDER[idx.n++ % PANEL_ORDER.length])
      bag.quad('board', [a, 0.52, z + 0.16], [b, 0.52, z + 0.16], [b, 1.42, z + 0.16], [a, 1.42, z + 0.16], uv)
    }
  }
  for (const gx of [-19.0, 14.4, TUNNEL.x - TUNNEL.half - 0.8]) {
    bag.box('greenSteel', [gx, 1.1, z + 0.02], 1.45, 2.1, 0.07)
  }
}

/** close the NE sprint cut (32.5°..38.7°, lowest 5 rows missing): retaining walls, rail, tall green gate */
function sprintCut(bag: ClubBag) {
  const s0 = 32.5 / 90
  const s1 = 38.7 / 90
  const dCut = rowDepth(TIERS.ring, SPRINT_ROWS)
  const hCut = rowHeight(TIERS.ring, SPRINT_ROWS)
  for (const s of [s0, s1]) {
    const a = ringPt('NE', s, FRONT_D, GROUND)
    const b = ringPt('NE', s, dCut, GROUND)
    const c = ringPt('NE', s, dCut, hCut)
    const d = ringPt('NE', s, FRONT_D, FRONT_H)
    bag.quad('concrete', a, b, c, d)
    bag.beam('greenSteel', ringPt('NE', s, FRONT_D, FRONT_H + 0.9), ringPt('NE', s, dCut, hCut + 0.95), 0.06)
    bag.beam('greenSteel', ringPt('NE', s, dCut, hCut), ringPt('NE', s, dCut, hCut + 0.98), 0.07)
  }
  const cNW = ringPt('NE', s0, dCut, hCut)
  const cNE = ringPt('NE', s1, dCut, hCut)
  const fSE = ringPt('NE', s1, FRONT_D, hCut)
  const wA: V = [63.8, 0, -47]
  const wB: V = [70.6, 0, -47]
  const wC: V = [fSE[0], 0, fSE[2]]
  bag.quad('concrete', [wA[0], GROUND, wA[2]], [wB[0], GROUND, wB[2]], [wB[0], hCut, wB[2]], [wA[0], hCut, wA[2]])
  bag.quad('concrete', [wB[0], GROUND, wB[2]], [wC[0], GROUND, wC[2]], [wC[0], hCut, wC[2]], [wB[0], hCut, wB[2]])
  bag.quad('concrete', [wA[0], hCut, wA[2]], [wB[0], hCut, wB[2]], cNE, cNW)
  bag.quad('concrete', [wB[0], hCut, wB[2]], [wC[0], hCut, wC[2]], fSE, cNE)
  sweepSlot(bag, 'greenSteel', 'NE', s0, s1, [dCut - 0.08, hCut + 0.92], [dCut - 0.08, hCut + 0.98], { step: 2 })
  bag.beam('greenSteel', [wA[0], hCut + 0.95, wA[2]], [wB[0], hCut + 0.95, wB[2]], 0.06)
  bag.beam('greenSteel', [wB[0], hCut + 0.95, wB[2]], [wC[0], hCut + 0.95, wC[2]], 0.06)
  for (const [x, z] of [[65.5, -47], [68.2, -47], [70.6, -47], [wC[0], wC[2]]]) {
    bag.beam('greenSteel', [x, hCut, z], [x, hCut + 0.98, z], 0.065)
  }
  // tall green framed gate closing the east end of the sprint straight (sdb05, z-ne)
  bag.quad('fence', [70.35, 0.05, -46.8], [68.45, 0.05, -41.4], [68.45, 3.25, -41.4], [70.35, 3.25, -46.8], [0, 0, 2.2, 1])
  bag.quad('board', [69.8, 0.5, -45.48], [68.85, 0.5, -42.72], [68.85, 2.95, -42.72], [69.8, 2.95, -45.48], uvOf('boardLeft'))
  for (const [x, z] of [[70.35, -46.8], [69.4, -44.1], [68.45, -41.4]]) bag.beam('greenSteel', [x, 0, z], [x, 3.32, z], 0.1)
  for (const y of [0.2, 1.65, 3.28]) bag.beam('greenSteel', [70.35, y, -46.8], [68.45, y, -41.4], 0.085)
}

/** walk behind the ring, closing every block back wall and step between differing row counts */
function backWalk(bag: ClubBag) {
  const WALK_W = 4.2
  const defs: ['NW' | 'NE' | 'SE' | 'SW', number][] = [['NW', 0], ['NE', 0], ['SE', GATE.south], ['SW', 0]]
  for (const [slot, fromDeg] of defs) {
    const arcs = curveArcs(slot, fromDeg)
    const walkPairs: [V, V][] = []
    arcs.forEach((arc, i) => {
      if (i > 0) closeRadialStep(bag, 'concrete', slot, arc.s0, arcs[i - 1].rows, arc.rows)
      const list = samplesOf(arc.s0, arc.s1, 2.6, 68)
      for (let k = 0; k < list.length; k++) {
        const s = list[k]
        const wy = walkHeight(slot, s)
        const pIn = ringPt(slot, s, arc.back, wy)
        const pOut = ringPt(slot, s, arc.back + WALK_W, wy)
        if (k > 0 || i === 0) walkPairs.push([pIn, pOut])
      }
      sweepSlot(bag, 'concrete', slot, arc.s0, arc.s1, [arc.back, GROUND], [arc.back, Math.max(arc.top, walkHeight(slot, (arc.s0 + arc.s1) / 2)) + 0.05], { step: 3 })
    })
    sweepRibbon(bag, 'asphalt', walkPairs, 12)
  }
}

export function buildRing(bag: ClubBag) {
  const idx = { n: 0 }
  for (const [slot, s0, s1] of [
    ['NW', 0, 1],
    ['NE', 0, 32.5 / 90],
    ['NE', 38.7 / 90, GATE.north / 90],
    ['SE', GATE.south / 90, 1],
    ['S', 0, 1],
    ['SW', 0, 1],
  ] as [SlotId, number, number][]) {
    meshFence(bag, slot, s0, s1)
    wallPanels(bag, slot, s0, s1, idx)
  }
  mainFront(bag, idx)
  sprintCut(bag)
  backWalk(bag)
  buildOuter(bag)
}
