import { CatmullRomCurve3, Vector3 } from 'three'
import { CURVE, TIERS } from '../demo/hebar'
import { rng } from '../rng'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Bag, P, V } from './ivayloYardKit'
import { arc, at, block, DARK, fence, range, up } from './hebarYardKit'

const WALL = 'concrete|#6c6a65'
const SIDE = 'flat|#85837b'
const EARTH = 'land|#8a7a52'
const GRASS = 'land|#6f6e3c'
const PATH = 'concrete|#8c887d'

const { steps } = TIERS
export const FRONT = tierFront(steps)
const BACK = tierBack(steps)
const WALK = BACK + 3
const FOOT = BACK + 8.5
const TOP = tierTop(steps)
const [START, END] = CURVE.ends

/** the bend of bare steps: the engine makes the steps, here are its walls, path, fence and slope */
function bend(bag: Bag) {
  const strip = (key: string, d0: number, y0: number, d1: number, y1: number) => {
    const [p, q] = [arc(START, END, d0), arc(START, END, d1)]
    for (let i = 1; i < p.length; i++) bag.quad(key, up(p[i - 1], y0), up(p[i], y0), up(q[i], y1), up(q[i - 1], y1))
  }
  // the low front wall, a thin rail on it
  const [face, lip] = [FRONT - 0.3, steps.h0 + 0.08]
  strip(WALL, face, -0.04, face, lip)
  strip(WALL, face, lip, FRONT - 0.14, lip)
  fence(bag, arc(START, END, FRONT - 0.22, 2.4).map((p) => up(p, lip)), 1, { bars: 0, post: 2.4, thick: 0.07 })

  strip(SIDE, BACK + 0.03, -0.04, BACK + 0.03, TOP - 0.02)
  strip(PATH, BACK, TOP, WALK, TOP)
  strip(EARTH, WALK, TOP, (WALK + FOOT) / 2, TOP * 0.55)
  strip(GRASS, (WALK + FOOT) / 2, TOP * 0.55, FOOT, -0.04)
  fence(bag, arc(START, END, WALK - 0.2, 2.4).map((p) => up(p, TOP)), 1.8, { key: DARK, bars: 0.3, post: 2.4, thick: 0.09 })

  for (const a of [START, END]) {
    const face = (d0: number, y0: number, d1: number, y1: number) =>
      bag.quad(SIDE, up(at(a, d0), -0.04), up(at(a, d1), -0.04), up(at(a, d1), y1), up(at(a, d0), y0))
    face(FRONT - 0.3, lip, steps.d0, lip)
    for (let r = 0; r < steps.rows; r++) face(rowDepth(steps, r), rowHeight(steps, r), rowDepth(steps, r + 1), rowHeight(steps, r))
    face(BACK, TOP, WALK, TOP)
    face(WALK, TOP, (WALK + FOOT) / 2, TOP * 0.55)
    face((WALK + FOOT) / 2, TOP * 0.55, FOOT, -0.03)
    fence(bag, range(0, steps.rows - 1, 1).map((r) => up(at(a, rowDepth(steps, r) + 0.2), rowHeight(steps, r))), 1, { bars: 0, post: 3 })
  }
}

/** the flight down between the far stand's +x end and the bend */
function flight(bag: Bag) {
  const [x0, x1, z0, z1] = [60.85, 63, 45.4, 55]
  const count = 18
  const rise = TOP / count
  const run = (z1 - z0) / count
  for (let i = 0; i < count; i++) block(bag, 'concrete|#a5a298', x0, x1, -0.04, (i + 1) * rise, z0 + i * run, z0 + (i + 1) * run)
  block(bag, 'concrete|#9b988e', x0, 68.2, -0.04, TOP - 0.01, z1, 57.4)
  for (const x of [x0 + 0.08, x1 - 0.08]) fence(bag, [[x, rise, z0], [x, TOP, z1]], 1, { bars: 0.5 })
  fence(bag, [[x0 + 0.08, TOP, z1], [x0 + 0.08, TOP, 57.3], [68, TOP, 57.3]], 1, { bars: 0.3 })
}

const curve = new CatmullRomCurve3([[-68, -39], [-86, -20], [-92.5, 0], [-86, 20], [-66, 40]].map(([x, z]) => new Vector3(x, 0, z)), false, 'centripetal')
/** points of the left bend's low wall, `out` away from the pitch */
export const LEFT = curve.getSpacedPoints(80).map((p, i, all) => {
  const [a, b] = [all[Math.max(0, i - 1)], all[Math.min(all.length - 1, i + 1)]]
  const len = Math.hypot(b.x - a.x, b.z - a.z)
  return { p: [p.x, p.z] as P, out: [-(b.z - a.z) / len, (b.x - a.x) / len] as P }
})
export const off = ({ p, out }: (typeof LEFT)[number], d: number): P => [p[0] + out[0] * d, p[1] + out[1] * d]

/** how much of its height the bank has at a point of the wall: it dies away at both ends */
const swell = (i: number) => Math.min(1, Math.min(i, LEFT.length - 1 - i) / 7)
const bankY = (d: number) => (d < 7 ? 2.4 * d / 7 : d < 10 ? 2.4 : 2.4 * (15 - d) / 5)

/** the other bend: a low wall, an earth bank with a path on it, broken old steps and a fence */
function bank(bag: Bag) {
  const profile = [[0.15, GRASS], [3.5, EARTH], [7, PATH], [10, GRASS], [15, '']] as const
  for (let i = 1; i < LEFT.length; i++) {
    const [a, b] = [LEFT[i - 1], LEFT[i]]
    const v = (r: typeof a, j: number, d: number): V => up(off(r, d), Math.max(-0.04, bankY(d) * swell(j)))
    for (let k = 0; k + 1 < profile.length; k++) {
      const [d0, key] = profile[k]
      const d1 = profile[k + 1][0]
      bag.quad(key, v(a, i - 1, d0), v(b, i, d0), v(b, i, d1), v(a, i - 1, d1))
    }
    for (const d of [-0.15, 0.15]) bag.quad(WALL, up(off(a, d), -0.04), up(off(b, d), -0.04), up(off(b, d), 0.5), up(off(a, d), 0.5))
    bag.quad(WALL, up(off(a, -0.15), 0.5), up(off(b, -0.15), 0.5), up(off(b, 0.15), 0.5), up(off(a, 0.15), 0.5))
  }
  const top = LEFT.map((r, i) => up(off(r, 9.7), 2.4 * swell(i))).filter((_, i) => i % 3 === 1)
  fence(bag, top, 1.6, { key: DARK, bars: 0.35, post: 3 })

  // eight broken steps, in pieces that no longer line up
  const rand = rng(1918)
  const run = LEFT.map((r, i) => ({ r, i })).filter(({ r }) => r.p[0] < -70 && r.p[1] > 19 && r.p[1] < 37)
  for (let k = 0; k < 8; k++) {
    const d = 0.9 + k * 0.75
    for (let n = 1; n < run.length; n++) {
      if (rand() < 0.12) continue
      const [a, b] = [run[n - 1], run[n]]
      const y = bankY(d + 0.75) * swell(a.i) + 0.04 + rand() * 0.07
      const [p, q, s, t] = [off(a.r, d), off(b.r, d), off(b.r, d + 0.7), off(a.r, d + 0.7)]
      bag.quad('concrete|#b4b0a4', up(p, y), up(q, y), up(s, y), up(t, y))
      bag.quad(SIDE, up(p, y - 0.4), up(q, y - 0.4), up(q, y), up(p, y))
    }
  }
  // the short yellowish stair among them
  const near = LEFT.reduce((best, r, i) => (Math.abs(r.p[1] - 25) < Math.abs(LEFT[best].p[1] - 25) && r.p[0] < -70 ? i : best), 0)
  for (let k = 0; k < 14; k++) {
    const d = 0.3 + k * 0.45
    const p = off(LEFT[near], d + 0.22)
    const y = bankY(d + 0.45) * swell(near) + 0.16
    const [ox, oz] = LEFT[near].out
    bag.box('flat|#b7a256', [p[0], y - 0.25, p[1]], 0.47, 0.5, 1.4, Math.atan2(-oz, ox))
  }
}

export function buildBends(bag: Bag) {
  bend(bag)
  flight(bag)
  bank(bag)
}
