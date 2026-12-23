import { bareTerrace, BENDS, farTerrace, mainWing, OFFSET, spartakVarna } from '../demo/spartakVarna'
import { rowDepth, rowHeight, slotLength, tierBack, tierFront } from '../stadium/geometry'
import type { SlotId, TierProfile } from '../stadium/types'
import { along, band, carve, segPaths, type Cut, type Row, type Seg } from './band'
import { blockGeometry, endCaps } from './extrude'
import { bend, bendS, type Bag, type Bend, type V } from './spartakMainKit'

const { shape } = spartakVarna
const FOOT = -0.2
/** metres the two bends' bare terraces stand on their front walls, by slot */
export const TERRACE: Partial<Record<SlotId, TierProfile>> = {
  NE: bareTerrace(OFFSET.main), E: bareTerrace(OFFSET.falcon), SE: bareTerrace(OFFSET.far),
}
/** a yellow stair is this wide */
const STAIR = 2.3

/** rows `from` to `to` of a terrace on their own, solid down to the ground */
const rows = (t: TierProfile, from: number, to: number): TierProfile => ({
  ...t, d0: rowDepth(t, from), h0: rowHeight(t, from), apron: from ? 0 : t.apron, rows: to - from, fascia: rowHeight(t, from) - FOOT,
})

/** a yellow stair straight up the bend at `degrees`, two steps to a row */
function stair(bag: Bag, slot: Bend, degrees: number, t: TierProfile) {
  const half = t.rowDepth / 2
  const steps = [[tierFront(t), t.d0, t.h0], ...Array.from({ length: t.rows * 2 }, (_, i) => [t.d0 + i * half, t.d0 + (i + 1) * half, t.h0 + i * t.rise / 2])]
  for (const [a, b, y] of steps) {
    const p = bend(slot, degrees, (a + b) / 2)
    bag.box('yellow', [p.x, (y + FOOT) / 2, p.z], b - a, y - FOOT, STAIR, -degrees * Math.PI / 180)
  }
}

/** the blue rail between a yellow stair and the pale stair beside it */
function rail(bag: Bag, slot: Bend, degrees: number, t: TierProfile) {
  const at = (d: number, y: number): V => { const p = bend(slot, degrees, d); return [p.x, y, p.z] }
  const points = [[tierFront(t), t.h0], [t.d0, t.h0], [tierBack(t), rowHeight(t, t.rows - 1)]]
  for (let i = 1; i < points.length; i++) {
    const [d0, y0] = points[i - 1]
    const [d1, y1] = points[i]
    bag.beam('blue', at(d0, y0 + 1), at(d1, y1 + 1), 0.07)
    bag.beam('blue', at(d0, y0 + 0.55), at(d1, y1 + 0.55), 0.05)
    for (let k = 0; k <= 4; k++) {
      const [d, y] = [d0 + (d1 - d0) * k / 4, y0 + (y1 - y0) * k / 4]
      bag.beam('blue', at(d, y - 0.1), at(d, y + 1), 0.06)
    }
  }
}

/** steps with a closing wall at both ends */
function wedge(bag: Bag, slot: Bend, from: number, to: number, t: TierProfile) {
  const [s0, s1] = [bendS(slot, from), bendS(slot, to)]
  bag.add('steps', blockGeometry(shape, t, slot, s0, s1, null, true))
  bag.add('steps', endCaps(shape, [{ tier: t, slot, s: s0 }, { tier: t, slot, s: s1 }]))
}

/** the floor of the pit round a mast's foot, with a low kerb round its pitch side */
function pit(bag: Bag, slot: Bend, from: number, to: number, d0: number, d1: number, y: number) {
  const path = (d: number) => segPaths(shape, [{ slot, s0: bendS(slot, from), s1: bendS(slot, to) }], d)
  bag.add('paving', band([{ paths: path(d0), y }, { paths: path(d1), y }]))
  bag.add('stone', band([{ paths: path(d0), y: FOOT }, { paths: path(d0), y: y + 0.5 }]))
}

/** the two corners of Соколъ where a floodlight mast stands in the terrace */
function bays(bag: Bag) {
  const ne = TERRACE.NE!
  const se = TERRACE.SE!
  // NE: the stair right beside Сектор А's last pale one, then the pit and the upper steps behind the mast
  const after = BENDS.wingRight + 3.1
  stair(bag, 'NE', BENDS.wingRight + 1.5, ne)
  rail(bag, 'NE', BENDS.wingRight + 0.1, ne)
  wedge(bag, 'NE', after, BENDS.falconFrom, rows(ne, 6, ne.rows))
  pit(bag, 'NE', after, BENDS.falconFrom, tierFront(ne), rowDepth(ne, 6), mainWing.h0)
  // SE: the same the other way round, a few low steps in front of the pit
  const before = BENDS.familyFrom - 2.5
  stair(bag, 'SE', BENDS.familyFrom - 1.2, se)
  rail(bag, 'SE', BENDS.familyFrom - 0.1, farTerrace)
  wedge(bag, 'SE', BENDS.falconTo, before, rows(se, 0, 3))
  wedge(bag, 'SE', BENDS.falconTo, before, rows(se, 8, se.rows))
  pit(bag, 'SE', BENDS.falconTo, before, rowDepth(se, 3), rowDepth(se, 8), se.h0)
}

/** where the three yellow stairs cross a terrace */
const STAIRS: Cut[] = [
  { slot: 'NE', s: bendS('NE', BENDS.falconStair), width: STAIR },
  { slot: 'E', s: 1, width: STAIR },
  { slot: 'SE', s: bendS('SE', BENDS.falconStair2), width: STAIR },
]
const TERRACES: Seg[] = [
  { slot: 'NE', s0: bendS('NE', BENDS.falconFrom), s1: 1 }, { slot: 'E', s0: 0, s1: 1 }, { slot: 'SE', s0: 0, s1: bendS('SE', BENDS.falconTo) },
]
const open = (cuts: Cut[]) => carve(TERRACES, cuts, (slot) => slotLength(shape, slot, tierFront(TERRACE[slot]!)))

/** staggered rows of thin blue crush barriers */
function barriers(bag: Bag) {
  const [width, height, apart] = [1.9, 0.98, 3.8]
  // no hoop sticks out over a mast's pit
  const pits: Cut[] = [{ slot: 'NE', s: bendS('NE', BENDS.falconFrom), width }, { slot: 'SE', s: bendS('SE', BENDS.falconTo), width }]
  const clear = open([...STAIRS.map((c) => ({ ...c, width: STAIR + width })), ...pits])
  for (const row of [2, 5, 8]) {
    const paths = segPaths(shape, clear, (slot) => rowDepth(TERRACE[slot]!, row) + 0.2)
    const y = rowHeight(mainWing, row)
    along(paths, apart / 2).forEach(({ x, z, rot }, i) => {
      // every other place, shifted a place on the middle row
      if (i % 2 !== (row === 5 ? 1 : 0)) return
      const [dx, dz] = [Math.sin(rot) * width / 2, Math.cos(rot) * width / 2]
      bag.beam('blue', [x - dx, y + height, z - dz], [x + dx, y + height, z + dz], 0.07)
      for (const k of [-1, 1]) bag.beam('blue', [x + k * dx, y, z + k * dz], [x + k * dx, y + height, z + k * dz], 0.07)
    })
  }
}

/** the low blue and white banner wall on the back edge of the top step, open at the stairs */
function lowWall(bag: Bag) {
  const paths = segPaths(shape, open(STAIRS), (slot) => tierBack(TERRACE[slot]!) + 0.06)
  const y = rowHeight(mainWing, mainWing.rows - 1)
  const wall = band([0, 1.1].map((up): Row => ({ paths: paths.map((p) => p.map(([x, z]) => [x, z, up])), y })))
  bag.add('low', wall)
  // its plain back, seen from the deck
  bag.add('pale', wall.clone().translate(0.02, 0, 0))
}

export function buildSokol(bag: Bag) {
  bays(bag)
  barriers(bag)
  lowWall(bag)
}
