import { CURVES, FAR_BLOCKS, LOWER_STAIRS, TIERS } from '../demo/ivaylo'
import { pathPoint, rowDepth, rowHeight, slotLength, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { A, type Bag, CZ, type P, path, polar, PURPLE, R, RING, STEEL, steps, type V, WALL_Y, YELLOW } from './ivayloYardKit'
import { panelAt } from './ivayloYardTex'
import { CORNER, eastZ, MAIN_LINE, YARD_LINE } from './ivayloYardTrack'

/** the barred gate to the pitch under the arched building, in degrees */
export const GATE = [-3.7, 6.2] as const
export const PASSAGES = [[-46.7, FAR_BLOCKS[0][0]], [FAR_BLOCKS[0][1], FAR_BLOCKS[1][0]], [FAR_BLOCKS[1][1], FAR_BLOCKS[2][0]]] as const
const south = (x: number): P => [x, CZ + R]
/** small steel stairs from the terraces down to the track */
const STAIRS: P[] = [...PASSAGES.map(([a, b]) => south((a + b) / 2)), polar(CURVES.northEast[1], R), polar(CURVES.southEast[1], R), polar(CURVES.west[1], R), polar(CURVES.west[2], R)]

export function buildFront(bag: Bag) {
  const yard = path(YARD_LINE)
  const main = path(MAIN_LINE)
  const stairs = STAIRS.map(yard.near)
  const gate = [yard.near([A + R, eastZ(GATE[0])]), yard.near([A + R, eastZ(GATE[1])])]
  const cuts = [...stairs.map((s) => [s - 0.95, s + 0.95]), gate]
  const mainCuts = [[main.near([-4.5, -51]), main.near([6, -51])], ...LOWER_STAIRS.map((x) => [main.near([x, -51]) - 1, main.near([x, -51]) + 1])]

  /** the stretches of a line between the cuts */
  const runs = (length: number, holes: number[][]) => {
    let from = 0
    const out: [number, number][] = []
    for (const [a, b] of [...holes].sort((p, q) => p[0] - q[0])) {
      if (a > from) out.push([from, a])
      from = Math.max(from, b)
    }
    if (from < length) out.push([from, length])
    return out
  }

  // proud of the shared terrace fronts, whose own strips stand 9 cm out
  for (const [a, b] of runs(yard.length, [gate])) {
    const list = steps(a, b, 1.5)
    bag.wall('concrete|#c3bfb4', list.map((s) => yard.at(s, 0.13)), -0.02, WALL_Y + 0.02)
    for (let i = 1; i < list.length; i++) {
      const [p, q, r, s] = [yard.at(list[i - 1], 0.13), yard.at(list[i], 0.13), yard.at(list[i], -0.02), yard.at(list[i - 1], -0.02)]
      bag.quad('concrete|#c3bfb4', [p[0], WALL_Y + 0.02, p[1]], [q[0], WALL_Y + 0.02, q[1]], [r[0], WALL_Y + 0.02, r[1]], [s[0], WALL_Y + 0.02, s[1]])
    }
  }
  // the purple railing
  for (const [a, b] of runs(yard.length, cuts)) {
    const list = steps(a, b, 2)
    for (let i = 1; i < list.length; i++) {
      const [p, q] = [yard.at(list[i - 1], 0.06), yard.at(list[i], 0.06)]
      for (const y of [WALL_Y + 0.15, WALL_Y + 0.98]) bag.beam('flat|#8a70cc', [p[0], y, p[1]], [q[0], y, q[1]], 0.05)
      bag.box('flat|#8a70cc', [q[0], WALL_Y + 0.52, q[1]], 0.08, 1.02, 0.08)
    }
    for (let s = a; s < b; s += 0.24) {
      const [x, z] = yard.at(s, 0.06)
      bag.box('flat|#8a70cc', [x, WALL_Y + 0.56, z], 0.03, 0.84, 0.03)
    }
  }
  // the walk between the wall and the north-east terrace, which starts further back
  const gap = RING + tierFront(TIERS.northEast)
  bag.sweep('concrete|#c3bfb4', CURVES.northEast[0], GATE[0], [R, WALL_Y], [gap, WALL_Y])

  // club panels, turn after turn; none is folded round the corner at the end of the sprint
  const bend = yard.near(polar(CORNER, R))
  const corner = [bend - 0.2, bend + 0.2]
  let i = 0
  for (const [line, holes, lift] of [[yard, [...cuts, corner], 0.16], [main, mainCuts, 0.3]] as [ReturnType<typeof path>, number[][], number][]) {
    for (const [a, b] of runs(line.length, holes)) {
      const n = Math.ceil((b - a) / 5.25)
      const w = (b - a) / n
      if (w < 1.2) continue
      for (let k = 0; k < n; k++, i++) {
        const [u0, v0, u1, v1] = panelAt(i, w / 1.05)
        for (let part = 0; part < 4; part++) {
          const [p, q] = [line.at(a + w * (k + part / 4), lift), line.at(a + w * (k + (part + 1) / 4), lift)]
          bag.quad('panel', [p[0], 0.13, p[1]], [q[0], 0.13, q[1]], [q[0], 1.18, q[1]], [p[0], 1.18, p[1]], [u0 + (u1 - u0) * part / 4, v0, u0 + (u1 - u0) * (part + 1) / 4, v1])
        }
      }
    }
  }

  // five steps up to the top of the wall, with handrails
  for (const s of stairs) {
    const at = (du: number, out: number, y: number): V => {
      const [x, z] = yard.at(s + du, out)
      return [x, y, z]
    }
    for (let k = 0; k < 5; k++) bag.beam(`flat|${STEEL}`, at(-0.8, 1.55 - k * 0.3, WALL_Y * (k + 1) / 5 - 0.04), at(0.8, 1.55 - k * 0.3, WALL_Y * (k + 1) / 5 - 0.04), 0.3, 0.08)
    for (const du of [-0.85, 0.85]) {
      bag.beam('flat|#8a70cc', at(du, 1.75, 0.95), at(du, 0.15, WALL_Y + 1), 0.06)
      bag.beam('flat|#8a70cc', at(du, 1.75, 0), at(du, 1.75, 0.95), 0.06)
      bag.beam(`flat|${PURPLE}`, at(du, 1.75, 0.08), at(du, 0.15, WALL_Y), 0.08, 0.2)
    }
  }
}

/** a closed face under a terrace's stepped profile where its end is in the open, at a bend angle */
export function endFace(bag: Bag, t: TierProfile, deg: number, name = 'concrete|#b9b5aa') {
  const at = (d: number, y: number): V => {
    const [x, z] = polar(deg, RING + d)
    return [x, y, z]
  }
  const face = (d0: number, d1: number, y: number) => bag.quad(name, at(d0, 0), at(d1, 0), at(d1, y), at(d0, y))
  face(tierFront(t), t.d0, t.h0)
  for (let r = 0; r < t.rows; r++) face(rowDepth(t, r), rowDepth(t, r + 1), rowHeight(t, r))
}

export function buildBenches(bag: Bag) {
  const { shape } = stadium
  for (const b of stadium.blocks) {
    const upper = b.id === 'B-3' || b.id === 'B-4'
    const planks = b.id.startsWith('V-') || b.id.startsWith('G-') || upper
    if (!planks) continue
    const t = b.profile
    for (let r = upper ? Math.floor(t.rows * 0.55) : 0; r < t.rows; r++) {
      const d = rowDepth(t, r) + t.rowDepth * 0.5
      const y = rowHeight(t, r)
      const length = slotLength(shape, b.slot, d)
      const margin = (t.aisle ?? 0.6) + 0.1
      const run = (b.s1 - b.s0) * length - 2 * margin
      const n = Math.ceil(run / 2.1)
      const at = (m: number, h: number): V => {
        const p = pathPoint(shape, b.slot, b.s0 + (margin + m) / length, d)
        return [p.x, h, p.z]
      }
      for (let k = 0; k < n; k++) {
        const [from, to] = [(run * k) / n + 0.06, (run * (k + 1)) / n - 0.06]
        bag.beam('flat|#4b4063', at(from, y + 0.4), at(to, y + 0.4), 0.26, 0.06)
        for (const m of [from + 0.15, to - 0.15]) bag.beam('flat|#8d897f', at(m, y), at(m, y + 0.38), 0.12)
      }
    }
    // yellow edges on both stairs of the south side
    if (!b.id.startsWith('V-')) continue
    const width = t.aisle ?? 0.6
    for (let r = 0; r < t.rows - 1; r++) {
      const d = rowDepth(t, r + 1)
      const length = slotLength(shape, b.slot, d)
      for (const s of [b.s0 + 0.07 / length, b.s0 + (width - 0.05) / length, b.s1 - (width - 0.05) / length, b.s1 - 0.07 / length]) {
        for (const [from, to, y] of [[d - t.rowDepth / 2, d, rowHeight(t, r) + t.rise / 2], [d, d + t.rowDepth / 2, rowHeight(t, r + 1)]]) {
          const [p, q] = [pathPoint(shape, b.slot, s, from), pathPoint(shape, b.slot, s, to)]
          bag.beam(`flat|${YELLOW}`, [p.x, y + 0.012, p.z], [q.x, y + 0.012, q.z], 0.11, 0.02)
        }
      }
    }
  }
  // the ends of the terraces that stand open
  const { far, west, northEast, southEast } = TIERS
  for (const [t, deg] of [[far, 97], [far, 124.5], [west, 144], [west, 242], [northEast, CURVES.northEast[0]], [northEast, CURVES.northEast[2]], [southEast, CURVES.southEast[0]]] as const) endFace(bag, t, deg)

  // the two lowest rows run on across the passages
  const z = (d: number) => CZ + RING + d
  for (const [x0, x1] of PASSAGES) {
    const [mid, w] = [(x0 + x1) / 2, x1 - x0 - 0.1]
    const low = rowHeight(far, 0)
    const high = rowHeight(far, 1)
    bag.box('concrete|#b9b5aa', [mid, low / 2, (z(tierFront(far)) + z(rowDepth(far, 1))) / 2], w, low, rowDepth(far, 1) - tierFront(far))
    bag.box('concrete|#b9b5aa', [mid, high / 2, (z(rowDepth(far, 1)) + z(tierBack(far))) / 2], w, high, tierBack(far) - rowDepth(far, 1))
    for (const x of [x0 + 0.1, x1 - 0.1]) {
      bag.beam(`flat|${STEEL}`, [x, low + 1, z(far.d0)], [x, tierTop(far) + 1, z(tierBack(far))], 0.07)
      for (let r = 1; r < far.rows; r += 3) bag.beam(`flat|${STEEL}`, [x, rowHeight(far, r), z(rowDepth(far, r))], [x, rowHeight(far, r) + 1, z(rowDepth(far, r))], 0.06)
    }
  }
}
