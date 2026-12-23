import { PlaneGeometry, Vector3 } from 'three'
import { BENDS, FAR_STAIRS, farTerrace } from '../demo/spartakVarna'
import { rowHeight, tierFront } from '../stadium/geometry'
import { stadium } from '../store'
import { type Path, band, boxMatrix } from './band'
import { DUGOUTS, BENCH_SIDE, DUGOUT_ROOF, dugoutRoofProfile } from './layout'
import { BACK, type Bag, PAINTED, WALL_D, arc, frame, shape, southS, spot, sweep } from './spartakFarKit'
import { paintStair } from './spartakFarSteps'

export const ROOF = { x0: -29.5, x1: 28.9, front: 57, back: 63.7, yFront: 7.1, yBack: 6.5, fascia: 0.8 }
const POSTS = [28.6, 14.2, 4.3, 1.6, -0.9, -5.2, -14.7, -29.2]
/** z of the line where the canopy's ring distance is measured from */
const WALL_Z = shape.b + shape.r0 + WALL_D.S
const roofY = (z: number) => ROOF.yFront + ((ROOF.yBack - ROOF.yFront) * (z - ROOF.front)) / (ROOF.back - ROOF.front)
/** the height of the concrete at z under the canopy */
const stepY = (z: number) => {
  const row = Math.floor((z - WALL_Z - (farTerrace.d0 - tierFront(farTerrace))) / farTerrace.rowDepth)
  return rowHeight(farTerrace, Math.min(farTerrace.rows - 1, Math.max(0, row)))
}

/** a post stands where no chair is, moved along the stand by up to 0.3 m */
function freeX(x: number, z: number) {
  const near = stadium.blocks.filter((b) => b.slot === 'S').flatMap((b) => b.seats).filter((s) => Math.abs(s.z - z) < 1 && Math.abs(s.x - x) < 1.5)
  const clearance = (at: number) => Math.min(9, ...near.map((s) => Math.hypot(s.x - at, s.z - z)))
  return [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3].map((o) => x + o).reduce((best, at) => (clearance(at) > clearance(best) + 1e-6 ? at : best))
}

function canopy(bag: Bag) {
  const slope = (lift: number) => band([ROOF.front, ROOF.back].map((z) => ({ paths: [[[ROOF.x1, z], [ROOF.x0, z]]] as Path[], y: roofY(z) + lift })))
  bag.add('roofTop', slope(0.05))
  bag.add('soffit', slope(0))
  const v = (x: number, z: number, drop: number) => new Vector3(x, roofY(z) - drop, z)
  for (let x = ROOF.x0 + 0.1; x <= ROOF.x1; x += (ROOF.x1 - ROOF.x0 - 0.2) / 16) bag.beam('roofSteel', v(x, ROOF.front + 0.05, 0.09), v(x, ROOF.back - 0.1, 0.09), 0.1, 0.16)
  for (const z of [57.1, 59.2, 61.3, 63.3]) bag.beam('roofSteel', v(ROOF.x0, z, 0.21), v(ROOF.x1, z, 0.21), 0.09)
  for (const x of [ROOF.x0, ROOF.x1]) bag.beam('soffit', v(x, ROOF.front, -0.02), v(x, ROOF.back, -0.02), 0.08, 0.12)

  const fascia = new PlaneGeometry(ROOF.x1 - ROOF.x0, ROOF.fascia)
  // uvs in metres, so the eight panels are cut by the texture's repeat
  const uv = fascia.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (ROOF.x1 - ROOF.x0), uv.getY(i) * ROOF.fascia)
  bag.add('fascia', fascia.rotateY(Math.PI).translate((ROOF.x0 + ROOF.x1) / 2, ROOF.yFront + 0.05 - ROOF.fascia / 2, ROOF.front - 0.03))
  bag.box('soffit', boxMatrix((ROOF.x0 + ROOF.x1) / 2, ROOF.yFront + 0.05 - ROOF.fascia / 2, ROOF.front + 0.02, 0, ROOF.x1 - ROOF.x0, ROOF.fascia - 0.02, 0.06))

  const post = (x: number, z: number) => bag.beam('white', [x, stepY(z) - 0.02, z], [x, roofY(z) - 0.1, z], 0.12)
  // between two rows of chairs, not on one
  const front = WALL_Z + farTerrace.d0 - tierFront(farTerrace) + 3 * farTerrace.rowDepth + 0.08
  for (const x of POSTS) {
    post(freeX(x, front), front)
    post(x, WALL_Z + BACK.bare - 0.15)
  }

  // the weathered sheet wall behind, from the deck to the underside of the roof
  const z = WALL_Z + BACK.bare + 0.15
  bag.add('sheet', band([4.85, roofY(z)].map((y) => ({ paths: [[[ROOF.x1, z], [ROOF.x0, z]]] as Path[], y }))))
}

/** the dark blue family banner behind the uncovered rows, on the back fence */
function familyBanner(bag: Bag) {
  const segs = [arc('SE', BENDS.familyFrom, 90), { slot: 'S' as const, s0: 0, s1: southS(ROOF.x1 + 0.3) }]
  bag.add('family', sweep(segs, [[BACK.bare + 0.06, 5], [BACK.bare + 0.06, 6.1]]))
  bag.rail('white', segs, BACK.bare + 0.09, 6.13, 0.06)
  for (const g of segs) {
    for (let i = 0; i <= 8; i++) {
      const at = spot(g.slot, g.s0 + ((g.s1 - g.s0) * i) / 8, BACK.bare + 0.09)
      bag.box('white', at.box(0, 5.5, 0, 0.07, 1.25, 0.07))
    }
  }
}

/** the small third shelter between the two dugouts, on their line */
function shelter(bag: Bag) {
  if (!BENCH_SIDE || !DUGOUTS.length) return
  const { front, back } = DUGOUTS[0]
  const origin = BENCH_SIDE.toWorld(0, back)
  const at = frame(origin[0], origin[1], BENCH_SIDE.rot)
  const depth = front - back
  const profile = dugoutRoofProfile(depth)
  const { back: roofBack, lip, over } = DUGOUT_ROOF
  const sheet = (rows: [x: number, z: number, y: number][][]) => band(rows.map((row) => ({ paths: [row.map(([x, z, y]): [number, number, number] => { const p = at.at(x, y, z); return [p.x, p.z, p.y] })], y: 0 })))
  bag.add('glass', sheet(profile.map(([z, y]) => [[-2, z, y], [2, z, y]])))
  bag.add('glass', sheet([0.06, roofBack].map((y) => [[-2, 0, y], [2, 0, y]])))
  for (const x of [-2, 2]) {
    bag.add('glass', sheet([profile.map(([z]) => [x, z, 0.06]), profile.map(([z, y]) => [x, z, y])]))
    profile.slice(1).forEach(([z, y], i) => bag.beam('frame', at.at(x, profile[i][1], profile[i][0]), at.at(x, y, z), 0.06))
    bag.box('frame', at.box(x, lip / 2, depth + over - 0.04, 0.06, lip, 0.06))
    bag.box('frame', at.box(x, roofBack / 2, 0.02, 0.06, roofBack, 0.06))
  }
  profile.slice(1).forEach(([z, y], i) => bag.beam('frame', at.at(0, profile[i][1], profile[i][0]), at.at(0, y, z), 0.05))
  bag.box('frame', at.box(0, lip, depth + over, 4.06, 0.06, 0.06))
  bag.box('dark', at.box(0, 0.05, depth / 2, 4, 0.06, depth))
  for (const x of [-0.8, 0, 0.8]) {
    bag.box('blue', at.box(x, 0.5, depth - 0.45, 0.5, 0.09, 0.45))
    bag.box('blue', at.box(x, 0.77, depth - 0.7, 0.5, 0.5, 0.08))
    bag.box('frame', at.box(x, 0.27, depth - 0.5, 0.08, 0.44, 0.08))
  }
}

export function buildCanopy(bag: Bag) {
  canopy(bag)
  // the two stairs that are painted today
  for (const x of [FAR_STAIRS[1], FAR_STAIRS[3]]) paintStair(bag, 'yellow', 'S', southS(x), (farTerrace.aisle ?? 0.95) * 2 - 0.08)
  familyBanner(bag)
  shelter(bag)
}

/** the panels and banner over the painted steps, returned with the metres they span */
export function backBanner(bag: Bag) {
  const g = sweep(PAINTED, [[BACK.bare + 0.06, 4.95], [BACK.bare + 0.06, 6.25]])
  bag.add('breath', g)
  bag.rail('white', PAINTED, BACK.bare + 0.09, 6.28, 0.06)
  const uv = g.getAttribute('uv')
  return Math.max(...Array.from({ length: uv.count }, (_, i) => uv.getX(i)))
}
