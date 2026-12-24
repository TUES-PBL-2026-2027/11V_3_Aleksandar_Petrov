import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { CURVES, HOUSE, MASTS, TIERS } from '../demo/hristoBotevVratsa'
import { rowDepth, rowHeight, tierBack, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { boxMatrix } from './band'
import { A, at3, BANK, type Bag, FRONT, GREEN, inHouse, inLodge, NOTCH, notchHalf, out, type P, polar, R0, runs, STATIONS, type Station, type V, WALK, WHITE } from './hristoBotevVratsaYardKit'

const GRASS = 'land|#53703c'
const CONCRETE = 'concrete|#b4ab98'
const RAIL = `flat|${GREEN}`

/** where the earth bank starts behind a station */
const bankTop = (s: Station): [d: number, y: number] => {
  if (s.lodge) return [tierBack(TIERS.west), tierTop(TIERS.lodge)]
  return [s.back + (s.slot === 'S' ? WALK : 0), s.top]
}

/** grass from the back of the last row down to the ground, all round; a jump in the profile is closed by the same skin */
function banks(bag: Bag) {
  for (const run of runs((s) => !inHouse(s))) {
    for (let i = 1; i < run.length; i++) {
      const [a, b] = [run[i - 1], run[i]]
      const [[da, ya], [db, yb]] = [bankTop(a), bankTop(b)]
      bag.quad(GRASS, at3(out(a, da), ya - 0.02), at3(out(b, db), yb - 0.02), at3(out(b, db + BANK), -0.04), at3(out(a, da + BANK), -0.04))
    }
  }
  // the walk on past the ends of the red seats before the building
  for (const run of runs((s) => inLodge(s) && !inHouse(s))) {
    for (let i = 1; i < run.length; i++) {
      const [a, b] = [run[i - 1], run[i]]
      const y = tierTop(TIERS.lodge)
      bag.quad(CONCRETE, at3(out(a, a.back), y), at3(out(b, b.back), y), at3(out(b, tierBack(TIERS.west)), y), at3(out(a, tierBack(TIERS.west)), y))
      bag.quad(CONCRETE, at3(out(a, a.back), 0), at3(out(b, b.back), 0), at3(out(b, b.back), y), at3(out(a, a.back), y))
    }
  }
}

/** a wall along one end of a terrace at a bend angle, following the rows and running down the bank */
function cheek(bag: Bag, t: TierProfile, deg: number) {
  const top: [number, number][] = [[FRONT, t.h0 + 0.9], [t.d0, t.h0 + 0.9]]
  for (let r = 0; r < t.rows; r++) top.push([rowDepth(t, r), rowHeight(t, r) + 0.9], [rowDepth(t, r + 1), rowHeight(t, r) + 0.9])
  top.push([tierBack(t) + BANK, 0.5])
  for (let i = 1; i < top.length; i++) {
    const [[da, ya], [db, yb]] = [top[i - 1], top[i]]
    bag.quad(CONCRETE, at3(polar(deg, da), -0.03), at3(polar(deg, db), -0.03), at3(polar(deg, db), yb), at3(polar(deg, da), ya))
    bag.beam('concrete|#cfc7b4', at3(polar(deg, da), ya), at3(polar(deg, db), yb), 0.3, 0.12)
  }
}

/** the open road out through the north bend, its walls, bridge and barred gate */
function gate(bag: Bag) {
  const [from, to] = CURVES.gate
  cheek(bag, TIERS.bareNorth, from)
  cheek(bag, TIERS.bare, to)
  bag.flat('land|#77736c', [polar(from, FRONT), polar(from, 17), [A + R0 + 44, -4.5], [A + R0 + 44, 5.5], polar(to, 17), polar(to, FRONT)], 0.006)

  const y = rowHeight(TIERS.bare, 12)
  const deck = (d: number, h: number): [V, V] => [at3(polar(from, d), h), at3(polar(to, d), h)]
  const [[a, b], [d, c]] = [deck(10, y), deck(12.6, y)]
  bag.quad(CONCRETE, a, b, c, d)
  for (const at of [10, 12.6]) {
    bag.beam(CONCRETE, ...deck(at, y - 0.2), 0.2, 0.45)
    for (const h of [0.55, 1.05]) bag.beam(RAIL, ...deck(at, y + h), 0.06)
    for (let i = 0; i <= 8; i++) {
      const [p, q] = deck(at, y)
      const x = p.map((v, k) => v + (q[k] - v) * i / 8) as V
      bag.beam(RAIL, x, [x[0], y + 1.05, x[2]], 0.05)
    }
  }
  const [p, q] = [polar(from, FRONT + 0.3), polar(to, FRONT + 0.3)]
  const bars = 44
  for (let i = 0; i <= bars; i++) bag.box(RAIL, [p[0] + (q[0] - p[0]) * i / bars, 1.1, p[1] + (q[1] - p[1]) * i / bars], 0.05, 2.2, 0.05)
  for (const h of [0.25, 1.95]) bag.beam(RAIL, [p[0], h, p[1]], [q[0], h, q[1]], 0.08)

  // a stair down the bank beside the south wall
  const back = tierBack(TIERS.bare)
  const steps = 24
  for (let k = 0; k < steps; k++) {
    const t = k / steps
    const h = tierTop(TIERS.bare) * (1 - t) + 0.12
    bag.beam(CONCRETE, at3(polar(to + 0.4, back + BANK * t), h), at3(polar(to + 1.8, back + BANK * t), h), BANK / steps + 0.05, 0.22)
  }
}

/** the slanted way in: stairs from the track up a narrowing wedge to a level landing */
function wedge(bag: Bag) {
  const top = TIERS.west.h0 + NOTCH.rows * TIERS.west.rise
  const end = NOTCH.rows * TIERS.west.rowDepth
  const side = (k: number, d: number) => polar(NOTCH.deg + k * notchHalf(d), d)
  const floor = (d: number) => top * Math.min(1, (d - FRONT) / (end - 2 - FRONT))
  const n = 22
  for (let i = 0; i < n; i++) {
    const [a, b] = [FRONT + (end - FRONT) * i / n, FRONT + (end - FRONT) * (i + 1) / n]
    const y = floor(b)
    bag.quad(CONCRETE, at3(side(-1, a), floor(a)), at3(side(1, a), floor(a)), at3(side(1, a), y), at3(side(-1, a), y))
    bag.quad('concrete|#cdc4b0', at3(side(-1, a), y), at3(side(1, a), y), at3(side(1, b), y), at3(side(-1, b), y))
    for (const k of [-1, 1]) {
      const rows = (d: number) => TIERS.west.h0 + Math.max(0, d) / TIERS.west.rowDepth * TIERS.west.rise + 0.45
      bag.quad('concrete|#c9c1ae', at3(side(k, a), 0), at3(side(k, b), 0), at3(side(k, b), rows(b)), at3(side(k, a), rows(a)))
      bag.beam(RAIL, at3(side(k, a), rows(a) + 0.5), at3(side(k, b), rows(b) + 0.5), 0.06)
      bag.beam(RAIL, at3(side(k, a), rows(a)), at3(side(k, a), rows(a) + 0.5), 0.05)
    }
  }
}

/** four white glass cabins on green legs behind the green blocks */
function cabins(bag: Bag) {
  for (const x of [-50, -35, 38, 56]) {
    const main = STATIONS.filter((s) => s.nz < 0 && !s.lodge)
    const s = main.reduce((best, s) => (Math.abs(out(s, s.back)[0] - x) < Math.abs(out(best, best.back)[0] - x) ? s : best))
    const [cx, cz] = out(s, s.back + 1.3)
    const turn = Math.atan2(s.nx, s.nz)
    const m = new Matrix4().makeRotationY(turn).setPosition(cx, s.top + 1.7, cz)
    const p = (u: number, v: number, w: number): V => new Vector3(u, v, w).applyMatrix4(m).toArray()
    bag.box('flat|#dcdcd6', p(0, 0, 0), 2.4, 0.15, 2.2, turn)
    bag.box('flat|#e8e8e2', p(0, 2.35, 0), 2.5, 0.2, 2.3, turn)
    bag.box('glass', p(0, 1.2, 0), 2.1, 2.1, 1.9, turn)
    for (const u of [-1.07, 0, 1.07]) for (const w of [-0.97, 0.97]) bag.box(`flat|${WHITE}`, p(u, 1.2, w), 0.09, 2.2, 0.09, turn)
    for (const w of [-0.98, 0.98]) bag.box(`flat|${WHITE}`, p(0, 0.9, w), 2.2, 0.08, 0.03, turn)
    for (const u of [-1, 1]) for (const w of [-0.9, 0.9]) bag.beam(RAIL, [p(u, 0, w)[0], 0, p(u, 0, w)[2]], p(u, 0, w), 0.14)
  }
}

/** four round steel poles with a rectangular head of lamps turned to the pitch */
function masts(bag: Bag) {
  const lamps: Matrix4[] = []
  for (const [x, z] of MASTS.feet) {
    const turn = Math.atan2(-x, -z)
    const m = new Matrix4().makeRotationY(turn).setPosition(x, 0, z)
    const p = (u: number, v: number, w: number): V => new Vector3(u, v, w).applyMatrix4(m).toArray()
    bag.add('flat|#c9cdd1', new CylinderGeometry(0.17, 0.34, MASTS.lamps - 1, 12).translate(x, (MASTS.lamps - 1) / 2, z))
    for (let r = 0; r < 4; r++) {
      const y = MASTS.lamps - 1.2 + r * 0.8
      bag.beam('flat|#9aa0a8', p(-1.7, y - 0.35, 0.05), p(1.7, y - 0.35, 0.05), 0.1)
      for (let c = 0; c < (r % 2 ? 5 : 4); c++) {
        const u = (c - (r % 2 ? 2 : 1.5)) * 0.68
        bag.box('flat|#5b6068', p(u, y, 0.2), 0.5, 0.46, 0.24, turn)
        const [lx, ly, lz] = p(u, y, 0.36)
        lamps.push(boxMatrix(lx, ly, lz, turn, 0.42, 0.38, 0.05))
      }
    }
    for (const u of [-0.9, 0.9]) bag.beam('flat|#9aa0a8', p(u, MASTS.lamps - 1.8, 0), p(u, MASTS.lamps + 1.4, 0), 0.1)
    bag.box('flat|#e4e4de', p(0.7, 0.5, 0), 0.6, 1, 0.45, turn)
  }
  return lamps
}

/** the ground round the oval: the west road behind its retaining wall, the raised forecourt and the eastern path */
function grounds(bag: Bag) {
  const inner: P[] = Array.from({ length: 121 }, (_, i) => {
    const deg = -90 + i * 3
    return i <= 60 ? polar(deg, FRONT) : polar(deg - 3, FRONT)
  })
  bag.flat('land|#4d5c38', [[-140, -115], [140, -115], [140, 115], [-140, 115]], -0.05, inner)
  const ring = (name: string, from: number, to: number, d0: number, d1: number, y: number) => {
    for (let deg = from; deg < to; deg += 4) {
      const next = Math.min(to, deg + 4)
      bag.quad(name, at3(polar(deg, d0), y), at3(polar(next, d0), y), at3(polar(next, d1), y), at3(polar(deg, d1), y))
    }
  }
  ring('land|#55565c', 100, 262, 28, 35, -0.02)
  for (let deg = 112; deg < 250; deg += 4) bag.quad(CONCRETE, at3(polar(deg, 27), -0.05), at3(polar(deg + 4, 27), -0.05), at3(polar(deg + 4, 27), 1.1), at3(polar(deg, 27), 1.1))
  const rect = (name: string, x0: number, z0: number, x1: number, z1: number, y: number) => bag.flat(name, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y)
  const house = R0 + HOUSE.d[1]
  bag.box('concrete|#a49c8c', [(HOUSE.x[0] + HOUSE.x[1]) / 2, 0.45, -(house + 7)], HOUSE.x[1] - HOUSE.x[0] + 8, 1.1, 14.4)
  rect('land|#8a847a', HOUSE.x[0] - 4, -(house + 14.2), HOUSE.x[1] + 4, -(house - 0.1), 1.02)
  rect('land|#55565c', -100, -(house + 24), 100, -(house + 14.2), -0.02)
  rect('land|#86704f', 122, -70, 126, 70, -0.02)
}

export function buildOuter(bag: Bag) {
  banks(bag)
  gate(bag)
  wedge(bag)
  cabins(bag)
  grounds(bag)
  return masts(bag)
}
