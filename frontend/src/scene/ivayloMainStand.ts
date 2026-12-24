import { Vector3 } from 'three'
import { CURVES, EXITS, LOWER_STAIRS, MAIN_END, RING, SPRINT, UPPER } from '../demo/ivaylo'
import { rowDepth, rowHeight, tierBack } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { A, C, END, type Outline, type Piles, ROOM, S, at, box, card, castle, lower, prism, rail, rad, stations, terrace, upper } from './ivayloMainKit'
import { UV } from './ivayloMainTex'

const FRONT = -2.6
const DECK = lower.h0
const STEEL_STAIRS = [-END + 1, LOWER_STAIRS[0] + 1.3, LOWER_STAIRS[1], LOWER_STAIRS[4], LOWER_STAIRS[5]]
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
/** the upper terrace from its walk down to the lower one's back */
const upperSolid: Outline = [[10.8, 5.6], ...terrace(upper), [ROOM - 0.3, 5.6]]

/** half steps of a stair between s0 and s1, on the rows of a tier */
function steps({ solid }: Piles, t: TierProfile, s0: number, s1: number, rows = t.rows - 1) {
  for (let r = 0; r < rows; r++) box(solid, s0, s1, rowDepth(t, r) + t.rowDepth / 2, rowDepth(t, r + 1), rowHeight(t, r) - 0.02, rowHeight(t, r) + t.rise / 2, C.pale)
}

/** a 12 cm yellow line down one side of a stair, `off` metres from the block edge at s */
function line({ solid }: Piles, t: TierProfile, s: number, off: number, rows = t.rows - 1) {
  for (let r = 0; r < rows; r++) {
    const [d, y] = [rowDepth(t, r), rowHeight(t, r)]
    const mid = d + t.rowDepth / 2
    const a = s + off * RING / (RING + d)
    for (const [d0, d1, y0, y1] of [
      [d - 0.012, mid, y + 0.02, y + 0.02], [mid - 0.012, mid - 0.012, y, y + t.rise / 2],
      [mid - 0.012, d + t.rowDepth, y + t.rise / 2 + 0.02, y + t.rise / 2 + 0.02], [d + t.rowDepth - 0.012, d + t.rowDepth - 0.012, y + t.rise / 2, y + t.rise],
    ]) solid.quad(at(a - 0.06, d0, y0), at(a + 0.06, d0, y0), at(a + 0.06, d1, y1), at(a - 0.06, d1, y1), C.yellow)
  }
}

function stairs(piles: Piles) {
  const L = LOWER_STAIRS
  line(piles, lower, L[0], 0.07)
  line(piles, lower, L[0], 2.55)
  for (const [i, w] of [[1, 1.05], [4, 1.05]]) for (const side of [-w, w]) line(piles, lower, L[i], side)
  line(piles, lower, L[2], -1.05)
  line(piles, lower, L[3], 1.05)
  line(piles, castle, L[2], 1.05)
  line(piles, castle, L[3], -1.05)
  for (const off of [-0.35, 0.35]) line(piles, lower, L[5], off)
  for (const x of UPPER.stairs) {
    steps(piles, upper, x - UPPER.stairHalf, x + UPPER.stairHalf)
    for (const off of [-0.9, 0.9]) line(piles, upper, x, off)
  }
  // the stairs at the ends of blocks 1 and 4
  for (const [s, w] of [[-S(EXITS.ends), 1.05], [-S(EXITS.outer), -1.05], [S(4), 1.05], [S(EXITS.ends), -1.05]]) line(piles, upper, s, w)
}

/** a white entrance box over the three lowest upper rows; `lo` and `hi` are its sides */
function exit(piles: Piles, lo: number, hi: number, home: boolean) {
  const { solid, glass, signs } = piles
  const side = Math.sign(lo + hi)
  prism(solid, lo, hi, upperSolid, C.concrete)
  const d0 = rowDepth(upper, EXITS.overRows)
  const base = rowHeight(upper, EXITS.overRows - 1)
  const top = base + 1.95
  const stair = 1.1
  const [a, b] = side > 0 ? [lo + 0.3, hi - 0.3 - stair] : [lo + 0.3 + stair, hi - 0.3]
  const [c, e] = side > 0 ? [b, hi - 0.3] : [lo + 0.3, a]
  box(solid, a, b, d0, d0 + 2, base, top, C.white)
  for (const k of [0.3, 0.7]) box(glass, a + (b - a) * k - 0.3, a + (b - a) * k + 0.3, d0 - 0.04, d0, top - 0.85, top - 0.35, C.glass)
  for (let i = 0; i < 6; i++) box(solid, c, e, d0 + i / 3, d0 + 2, base + i * 0.325, base + (i + 1) * 0.325, C.pale)
  box(solid, lo + 0.3, hi - 0.3, d0 + 2, 21.4, base, top, C.pale)
  box(solid, lo + 0.3, hi - 0.3, 21.4, ROOM - 0.3, base, 13.3, C.plaster)
  const middle = (lo + hi) / 2
  const quarter = (hi - lo) / 5
  for (const k of [-1, 1]) box(glass, middle + k * quarter - 0.6, middle + k * quarter + 0.6, 21.34, 21.4, top, top + 2.1, '#0e1016')
  box(solid, lo + 0.3, hi - 0.3, 21.2, 21.4, top + 2.1, top + 2.22, C.white)
  card(signs, middle, 21.36, 12.05, 12.7, 3.6, home ? UV.home : UV.exit)
  for (const s of [lo, hi - 0.3]) {
    prism(solid, s, s + 0.3, [[d0 - 0.05, base - 0.4], [d0 - 0.05, top + 0.1], [d0 + 2, top + 0.6], [ROOM - 0.3, 13.5], [ROOM - 0.3, base - 0.4]], C.white)
  }
}

function exits(piles: Piles) {
  const [west, east] = EXITS.inner
  exit(piles, -S(EXITS.outer), west, true)
  exit(piles, -S(MAIN_END), -S(EXITS.ends), true)
  exit(piles, east, S(EXITS.outer), false)
  exit(piles, S(EXITS.ends), S(MAIN_END), false)
}

function centralBox(piles: Piles) {
  const { solid, signs } = piles
  const [x0, x1] = UPPER.box
  const [in0, in1] = [x0 + 1.2, x1 - 1.2]
  const middle = (x0 + x1) / 2
  // purple cloth on the parapet behind the front row, a pale panel and a small stair between
  box(solid, in0 + 0.1, middle - 1.3, 12.95, 13, 6.75, 7.45, C.purple)
  box(solid, middle + 1.3, in1 - 0.1, 12.95, 13, 6.75, 7.45, C.purple)
  box(solid, middle - 1.3, middle + 1.3, 12.94, 13, 6.42, 7.55, C.pale)
  for (let i = 0; i < 4; i++) box(solid, middle - 0.45, middle + 0.45, 12.2 + i * 0.18, 12.94, 6.4 + i * 0.27, 6.4 + (i + 1) * 0.27, C.concrete)
  for (const [a, b] of [[x0, in0], [in1, x1]]) {
    prism(solid, a, b, upperSolid, C.concrete)
    steps(piles, upper, a + 0.04, b - 0.04)
  }
  for (const [a, off, to] of [[x0, 0.07, in0 - 0.32], [in1 + 0.25, 0.07, x1 - 0.07]]) {
    line(piles, upper, a, off)
    line(piles, upper, to, 0)
  }
  for (const [a, b] of [[in0 - 0.25, in0], [in1, in1 + 0.25]]) {
    prism(solid, a, b, [[13.3, 6], [13.3, 8.8], [ROOM - 0.3, 13.6], [ROOM - 0.3, 6]], C.grey)
  }
  // two wide benches and the wall up to the windows
  box(solid, in0, in1, 17.5, 20.5, 5.6, 8.9, C.wall)
  box(solid, in0, in1, 20.5, ROOM - 0.3, 5.6, 10.2, C.wall)
  for (const [d, y] of [[18.4, 8.9], [21.4, 10.2]]) {
    box(solid, in0 + 0.4, middle - 0.3, d, d + 0.6, y, y + 0.45, C.grey)
    box(solid, middle + 0.3, in1 - 0.4, d, d + 0.6, y, y + 0.45, C.grey)
  }
  box(solid, x0, x1, ROOM - 0.3, ROOM, 5.6, 12.62, C.wall)
  card(signs, in0 + 1.5, ROOM - 0.32, 10.7, 12.4, 2.27, UV.ring)
}

/** purple bars on the front wall, broken at the steel stairs and over the way out */
function frontWall(piles: Piles) {
  const { solid } = piles
  const d = FRONT + 0.08
  const open: [number, number][] = [...STEEL_STAIRS.map((s): [number, number] => [s - 0.95, s + 0.95]), [-2.4, 4.1]]
  const run = (feet: Vector3[]) => {
    if (feet.length < 2) return
    rail(solid, feet, 1, C.purple)
  }
  let feet: Vector3[] = []
  for (const s of stations(-END, A, 0.4).flatMap((s, i, all) => {
    const next = all[i + 1]
    const n = next === undefined ? 1 : Math.max(1, Math.round((next - s) / 0.4))
    return Array.from({ length: n }, (_, k) => s + ((next ?? s) - s) * k / n)
  })) {
    if (open.some(([a, b]) => s > a && s < b)) {
      run(feet)
      feet = []
    } else feet.push(at(s, d, DECK))
  }
  // the sprint straight: the wall runs straight on and cuts the lowest rows of block 9
  for (let x = A + 0.95; x < SPRINT.end; x += 0.4) feet.push(v(x, DECK, SPRINT.wall - 0.08))
  run(feet)
  const [z0, z1] = [SPRINT.front, SPRINT.wall]
  const slab = (x0: number, x1: number, za: number, zb: number, y0: number, y1: number, colour: string) => {
    const g = [v(x0, y0, za), v(x1, y0, za), v(x1, y0, zb), v(x0, y0, zb)]
    const t = g.map((p) => p.clone().setY(y1))
    solid.quad(t[0], t[1], t[2], t[3], colour)
    for (let i = 0; i < 4; i++) solid.quad(g[i], g[(i + 1) % 4], t[(i + 1) % 4], t[i], colour)
  }
  slab(A, SPRINT.end, z0, z1, -0.05, DECK + 0.004, C.concrete)
  // and the face of the rows it cuts, stepping up eastwards
  const cutAt = (r: number) => A + Math.sqrt(Math.max(0, (RING + rowDepth(lower, r)) ** 2 - (-1.8 - z0) ** 2))
  for (let r = 0; r < lower.rows - 1; r++) {
    const [a, b] = [cutAt(r), Math.min(SPRINT.end, cutAt(r + 1))]
    if (b > a) slab(a, b, z0 - 0.18, z0 + 0.02, DECK, rowHeight(lower, r + 1) + 0.03, C.wall)
  }
}

/** purple steel stairs from the walk down to the track */
function steelStairs({ solid }: Piles) {
  for (const s of STEEL_STAIRS) {
    for (let i = 0; i < 7; i++) box(solid, s - 0.85, s + 0.85, FRONT - 0.3 * (i + 1), FRONT - 0.3 * i, DECK - 0.29 * (i + 1) - 0.06, DECK - 0.29 * (i + 1) + 0.02, C.steel)
    for (const k of [-0.9, 0.9]) {
      solid.beam(at(s + k, FRONT, DECK - 0.15), at(s + k, FRONT - 2.2, 0), 0.1, 0.18, C.purple)
      rail(solid, [at(s + k, FRONT, DECK), at(s + k, FRONT - 1.1, DECK / 2), at(s + k, FRONT - 2.2, 0)], 1, C.purple)
    }
  }
}

/** the sloping rail beside the first letter and the crush barriers of the bare blocks */
function steelwork({ solid }: Piles) {
  const s = -A - 0.12
  rail(solid, Array.from({ length: 8 }, (_, i) => i * 2).map((r) => {
    const row = Math.min(r, lower.rows - 1)
    return at(s, rowDepth(lower, row) + 0.3, rowHeight(lower, row))
  }), 1, C.steel)
  const barriers = (t: TierProfile, rows: number[], from: number, to: number) => {
    for (const r of rows) {
      const d = rowDepth(t, r) + 0.15
      for (let m = from; m + 2.4 <= to; m += 3.4) {
        const [a, b] = [-A - (m - A) * RING / (RING + d), -A - (m + 2.4 - A) * RING / (RING + d)]
        rail(solid, [at(a, d, rowHeight(t, r)), at((a + b) / 2, d, rowHeight(t, r)), at(b, d, rowHeight(t, r))], 1.05, C.steel, false)
      }
    }
  }
  const arc = (deg: number, d: number) => A + rad(deg) * (RING + d)
  barriers(lower, [2, 5, 8, 11], A + 1.5, arc(MAIN_END - 3, 5))
  barriers(upper, [3, 7, 11], arc(EXITS.outer + 1.5, 17), arc(EXITS.ends - 1, 17))
}

/** end walls with their wide stairs, and the bare sloping slab between block 9 and sector Б */
function ends(piles: Piles) {
  const { solid } = piles
  const profile: Outline = [[FRONT, -0.05], ...terrace(lower), [10.8, rowHeight(lower, lower.rows - 1)], ...terrace(upper), [tierBack(upper), 12.7], [ROOM - 0.02, 12.7], [ROOM - 0.02, -0.05]]
  prism(solid, -END - 0.3, -END, profile, C.wall)
  // the east one starts behind the straight wall, or it would stand out on the sprint track
  const cut = -SPRINT.front - 1.8
  const d = cut / Math.cos(rad(MAIN_END)) - RING
  const row = Math.floor(d / lower.rowDepth)
  prism(solid, END, END + 0.3, [[d, -0.05], [d, rowHeight(lower, row)], ...profile.slice(1).filter(([x]) => x > d)], C.wall)

  steps(piles, lower, -END, -END + 1.7)
  steps(piles, upper, -END, -END + 1.7, 3)
  for (const off of [0.1, 1.6]) line(piles, lower, -END, off)

  const [from, to] = [MAIN_END, CURVES.northEast[0] + 90]
  const BACK = 14.3
  const N = 12
  const front = (deg: number) => {
    const straight = (-SPRINT.front - 1.8) / Math.cos(rad(deg))
    const corner = (SPRINT.end - A) / Math.sin(rad(deg))
    return Math.max(-1.2, Math.min(straight, corner) - RING)
  }
  const degs = Array.from({ length: 23 }, (_, i) => from + (to - from) * i / 22)
  const step = (deg: number, k: number) => front(deg) + (BACK - front(deg)) * k / N
  const height = (k: number) => DECK + (k + 1) * 0.33
  for (let i = 1; i < degs.length; i++) {
    const [p, q] = [degs[i - 1], degs[i]]
    const [s, t] = [S(p) + (i === 1 ? 0.3 : 0), S(q)]
    for (let k = 0; k < N; k++) {
      const y = height(k)
      solid.quad(at(s, step(p, k), y), at(t, step(q, k), y), at(t, step(q, k + 1), y), at(s, step(p, k + 1), y), k % 2 ? C.concrete : C.wall)
      solid.quad(at(s, step(p, k), y - 0.33), at(t, step(q, k), y - 0.33), at(t, step(q, k), y), at(s, step(p, k), y), C.grey)
    }
    solid.quad(at(s, front(p), -0.05), at(t, front(q), -0.05), at(t, front(q), DECK), at(s, front(p), DECK), C.wall)
    solid.quad(at(s, BACK, -0.05), at(t, BACK, -0.05), at(t, BACK, height(N - 1)), at(s, BACK, height(N - 1)), C.wall)
  }
  const side = (deg: number) => {
    for (let k = 0; k < N; k++) solid.quad(at(S(deg), step(deg, k), -0.05), at(S(deg), step(deg, k + 1), -0.05), at(S(deg), step(deg, k + 1), height(k)), at(S(deg), step(deg, k), height(k)), C.wall)
  }
  side(to)
  // the stair down the end wall to the slab
  for (let k = 0; k < N; k++) box(solid, END + 0.3, END + 1.9, step(from, k + 0.5), step(from, k + 1), height(k), height(k) + 0.17, C.pale)
}

export function buildStand(piles: Piles) {
  stairs(piles)
  exits(piles)
  centralBox(piles)
  frontWall(piles)
  steelStairs(piles)
  steelwork(piles)
  ends(piles)
}
