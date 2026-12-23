import { Vector3 } from 'three'
import { BENDS, OFFSET, bareTerrace, farTerrace, mainWing } from '../demo/spartakVarna'
import type { SlotId, TierProfile } from '../stadium/types'
import { type Path, type Seg, band, boxMatrix } from './band'
import { blockGeometry, endCaps } from './extrude'
import { BACK, type Bag, PAINTED, RUN, arc, deg, length, shape, spot, sweep } from './spartakFarKit'

const STEP = { d0: farTerrace.d0 - OFFSET.far, depth: farTerrace.rowDepth, rise: farTerrace.rise, h0: farTerrace.h0, rows: farTerrace.rows }
/** height of the line over the step edges at d metres behind the front wall */
export const nosing = (d: number) => STEP.h0 + Math.max(0, (d - STEP.d0) / STEP.depth) * STEP.rise
export const TARP = { from: 146, to: 164, d0: STEP.d0 + 1.3, d1: STEP.d0 + 7.6 }
export const TUNNEL = { x: -59.4, z: 47.8, facing: 134, width: 6.5, depth: 7.5, wall: 3.3, ridge: 4.15 }

const SHELLS: [Seg, TierProfile][] = [
  ...PAINTED.map((g): [Seg, TierProfile] => [g, farTerrace]),
  [arc('SW', RUN.closedFrom, RUN.guestFrom), farTerrace],
  [arc('NW', RUN.guestTo, RUN.bayFrom), bareTerrace(OFFSET.main)],
  [arc('NW', RUN.bayTo, BENDS.wingLeft), mainWing],
]

/** half steps up the middle of a stair, on the treads of the terrace */
function stair(bag: Bag, name: string, slot: SlotId, s: number, width: number) {
  for (let r = 0; r < STEP.rows - 1; r++) {
    const d = STEP.d0 + (r + 1) * STEP.depth
    const at = spot(slot, s, d)
    const y = STEP.h0 + r * STEP.rise
    bag.box(name, at.box(0, y + STEP.rise / 4, -STEP.depth / 4, width, STEP.rise / 2, STEP.depth / 2))
    for (const [z, h] of [[-STEP.depth / 2, y + STEP.rise / 2], [0, y + STEP.rise]]) bag.box('edge', at.box(0, h + 0.008, z + 0.04, width, 0.014, 0.09))
  }
}

/** paint over one stair's treads and risers, `width` metres centred at fraction s of a slot */
export function paintStair(bag: Bag, name: string, slot: SlotId, s: number, width: number) {
  const w = width / 2 / length(slot)
  const half = STEP.rise / 2
  for (let r = 0; r < STEP.rows - 1; r++) {
    const d = STEP.d0 + (r + 1) * STEP.depth
    const y = STEP.h0 + r * STEP.rise + 0.016
    const profile = [[d - STEP.depth, y], [d - STEP.depth / 2 - 0.016, y], [d - STEP.depth / 2 - 0.016, y + half], [d - 0.016, y + half], [d - 0.016, y + half * 2]]
    bag.add(name, sweep([{ slot, s0: s - w, s1: s + w }], profile.map(([at, h]) => [at, h])))
  }
}

function steps(bag: Bag) {
  for (const [{ slot, s0, s1 }, tier] of SHELLS) bag.add('steps', blockGeometry(shape, tier, slot, s0, s1, null, true))
  bag.add('steps', endCaps(shape, [
    { tier: farTerrace, slot: 'SW', s: deg('SW', RUN.paintedEnd) }, { tier: farTerrace, slot: 'SW', s: deg('SW', RUN.closedFrom) },
    { tier: bareTerrace(OFFSET.main), slot: 'NW', s: deg('NW', RUN.bayFrom) }, { tier: mainWing, slot: 'NW', s: deg('NW', RUN.bayTo) },
  ]))
  // the last step up to the deck
  const top = STEP.h0 + (STEP.rows - 1) * STEP.rise
  bag.add('concrete', sweep([...PAINTED, arc('SW', RUN.closedFrom, RUN.guestFrom)], [[BACK.bare - 0.02, top], [BACK.bare - 0.02, 4.9]]))
  // painted risers, blue and white by turns; the treads stay bare
  for (let r = 1; r < STEP.rows; r++) {
    const d = STEP.d0 + r * STEP.depth - 0.012
    const y = STEP.h0 + r * STEP.rise
    bag.add(r % 2 ? 'paintBlue' : 'paintWhite', sweep(PAINTED, [[d, y - STEP.rise + 0.012], [d, y + 0.004], [d + 0.07, y + 0.004]]))
  }
  stair(bag, 'pale', 'SW', deg('SW', 112.6), 1.6)
  stair(bag, 'pale', 'SW', deg('SW', RUN.closedStair), 1.5)
  for (const [degrees, width] of [[112.6, 1.6], [RUN.closedStair, 1.5]]) paintStair(bag, 'pale', 'SW', deg('SW', degrees), width)
  // the floor of the bays where no terrace stands
  bag.add('concrete', sweep([arc('SW', RUN.paintedEnd, RUN.closedFrom), arc('NW', RUN.bayFrom, RUN.bayTo)], [[0.3, 0.012], [BACK.bare, 0.012]]))
  const tarp = [TARP.d0, TARP.d1].map((d): [number, number] => [d, nosing(d) + 0.07])
  bag.add('tarp', sweep([arc('SW', TARP.from, TARP.to)], tarp))
}

/** the old tunnel: concrete sides, a dark passage with a floor and an end, a shallow gable roof */
function tunnel(bag: Bag) {
  const { width, depth, wall, ridge } = TUNNEL
  // the frame's z runs into the tunnel
  const a = (TUNNEL.facing * Math.PI) / 180
  const rot = Math.atan2(Math.cos(a), Math.sin(a))
  const at = {
    p: (x: number, y: number, z: number) => new Vector3(TUNNEL.x + x * Math.cos(rot) + z * Math.sin(rot), y, TUNNEL.z - x * Math.sin(rot) + z * Math.cos(rot)),
    box(x: number, y: number, z: number, sx: number, sy: number, sz: number) {
      const c = this.p(x, y, z)
      return boxMatrix(c.x, c.y, c.z, rot, sx, sy, sz)
    },
  }
  for (const side of [-1, 1]) bag.block('concrete', at.box((side * (width - 0.4)) / 2, wall / 2, depth / 2, 0.4, wall, depth))
  bag.box('dark', at.box(0, 0.04, depth / 2, width - 0.8, 0.05, depth))
  // the passage ends before the earth rises behind the roof
  bag.box('black', at.box(0, wall / 2, depth * 0.6, width - 0.8, wall, 0.1))
  for (const side of [-1, 1]) bag.box('black', at.box(side * (width / 2 - 0.42), wall / 2, depth / 2 + 0.6, 0.03, wall, depth - 1.3))
  bag.box('black', at.box(0, wall - 0.05, depth / 2 + 0.3, width - 0.8, 0.06, depth - 0.6))
  const half = width / 2 + 0.15
  for (const side of [-1, 1]) {
    const edge = (x: number, y: number): Path => [-0.2, depth + 0.1].map((z) => {
      const p = at.p(x, y, z)
      return [p.x, p.z, p.y]
    })
    bag.add('sheetGrey', band([{ paths: [edge(0, ridge)], y: 0 }, { paths: [edge(side * half, wall)], y: 0 }]))
  }
  // gable ends, stepped in thin courses
  for (let k = 0; k < 5; k++) {
    const y = wall + ((ridge - wall) * k) / 5
    for (const z of [0.05, depth - 0.1]) bag.box('sheetGrey', at.box(0, y + 0.06, z, width * (1 - (k + 0.5) / 5), (ridge - wall) / 5, 0.08))
  }
}

/** a concrete pit round a mast, with a stair down under a blue rail */
function pit(bag: Bag, slot: SlotId, s: number, d: number) {
  const at = spot(slot, s, d)
  for (const x of [-2.3, 2.3]) bag.block('concrete', at.box(x, 1.1, 0, 0.3, 2.2, 4.6))
  bag.block('concrete', at.box(0, 1.1, 2.45, 4.9, 2.2, 0.3))
  bag.block('concrete', at.box(0, 0.45, -2.45, 4.9, 0.9, 0.3))
  for (let k = 0; k < 7; k++) bag.block('concrete', at.box(1.55, 0.15 * (k + 1), -1.6 + k * 0.55, 1.1, 0.3 * (k + 1), 0.55))
  bag.beam('blue', at.at(0.95, 1.3, -2), at.at(0.95, 3.1, 2), 0.07)
  for (let k = 0; k <= 3; k++) bag.beam('blue', at.at(0.95, 0.3, -2 + k * 1.33), at.at(0.95, 1.3 + k * 0.6, -2 + k * 1.33), 0.06)
  for (const [x0, z0, x1, z1, y] of [[-2.3, -2.3, -2.3, 2.45, 3.1], [2.3, -2.3, 2.3, 2.45, 3.1], [-2.3, 2.45, 2.3, 2.45, 3.1]]) {
    bag.beam('blue', at.at(x0, y, z0), at.at(x1, y, z1), 0.06)
    for (const t of [0, 0.5, 1]) bag.beam('blue', at.at(x0 + (x1 - x0) * t, 2.2, z0 + (z1 - z0) * t), at.at(x0 + (x1 - x0) * t, y, z0 + (z1 - z0) * t), 0.05)
  }
}

export function buildSteps(bag: Bag) {
  steps(bag)
  tunnel(bag)
  // round the two masts, each at the angle and distance its foot stands
  pit(bag, 'SW', deg('SW', 127), 3.8)
  pit(bag, 'NW', deg('NW', 242.5), 4.1)
}
