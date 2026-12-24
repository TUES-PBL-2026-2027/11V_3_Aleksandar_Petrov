import { CURVE, RING, TIERS } from '../demo/pirin'
import { rowDepth, rowHeight, tierBack, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { rng } from '../rng'
import type { Bag, P, V } from './ivayloYardKit'
import { arc, at, CONCRETE, DARK, FAR, fence, HOUSE, MAIN, NEAR, PALE, PLASTER, range, STEEL, up, WHITE, YELLOW } from './pirinYardKit'
import { hillHeight } from './pirinYardHill'
import { sign } from './pirinYardTex'

/** height of the step under a place `d` metres in */
const stepY = (t: TierProfile, d: number) => rowHeight(t, Math.max(0, Math.min(t.rows - 1, Math.floor((d - t.d0) / t.rowDepth))))
/** the middle yellow stair climbs like the near steps, up to the far part's top */
export const stairY = (d: number) => Math.min(tierTop(FAR.t), stepY({ ...TIERS.steps, rows: TIERS.far.rows }, d))

/** an upright strip round the bend */
const round = (bag: Bag, key: string, from: number, to: number, d: number, y0: number, y1: number) => bag.wall(key, arc(from, to, d), y0, y1)

/** solid steps between two angles */
function flight(bag: Bag, key: string, from: number, to: number, d0: number, d1: number, y: (d: number) => number) {
  const depth = TIERS.steps.rowDepth
  const cuts = [d0, ...range(0, 20, 1).map((r) => TIERS.steps.d0 + r * depth).filter((d) => d > d0 && d < d1), d1]
  for (let i = 1; i < cuts.length; i++) {
    const [a, b] = [cuts[i - 1], cuts[i]]
    const h = y((a + b) / 2)
    const [p, q, r, s] = [at(from, a), at(to, a), at(to, b), at(from, b)]
    bag.quad(key, up(p, h), up(q, h), up(r, h), up(s, h))
    bag.quad(key, up(p, 0), up(q, 0), up(q, h), up(p, h))
    bag.quad(key, up(p, 0), up(p, h), up(s, h), up(s, 0))
    bag.quad(key, up(q, 0), up(q, h), up(r, h), up(r, 0))
    if (b === d1) bag.quad(key, up(s, 0), up(r, 0), up(r, h), up(s, h))
  }
}

function parts(bag: Bag) {
  const rand = rng(44)
  for (const [part, hoops] of [[NEAR, 10], [FAR, 26]] as const) {
    const { from, to, t, front, back } = part
    round(bag, WHITE, from, to, front - 0.26, 0, t.h0 + 0.12)
    const lip = arc(from, to, front - 0.26)
    const inner = arc(from, to, front + 0.02)
    for (let i = 1; i < lip.length; i++) bag.quad(WHITE, up(lip[i - 1], t.h0 + 0.12), up(lip[i], t.h0 + 0.12), up(inner[i], t.h0 + 0.12), up(inner[i - 1], t.h0 + 0.12))
    round(bag, PLASTER, from, to, back + 0.08, 0, tierTop(t) + 0.2)
    round(bag, CONCRETE, from, to, back + 0.02, 0, tierTop(t))
    fence(bag, arc(from + 0.4, to - 0.4, front + 0.1, 3).map((p) => up(p, t.h0)), 2.6)
    // sides of the rows, closed to the ground
    for (const a of [from, to]) {
      for (let r = 0; r < t.rows; r++) {
        const [p, q] = [at(a, rowDepth(t, r)), at(a, rowDepth(t, r + 1))]
        bag.quad(PLASTER, up(p, 0), up(q, 0), up(q, rowHeight(t, r)), up(p, rowHeight(t, r)))
      }
      bag.quad(PLASTER, up(at(a, front), 0), up(at(a, t.d0), 0), up(at(a, t.d0), t.h0), up(at(a, front), t.h0))
    }
    // crush barriers scattered in rows
    for (let i = 0; i < hoops; i++) {
      const r = 1 + Math.floor((i + 0.5) / hoops * (t.rows - 2))
      const a = from + 2 + rand() * (to - from - 4)
      const d = rowDepth(t, r) + 0.15
      const half = 0.65 / (34.6 + d) * 180 / Math.PI
      const y = rowHeight(t, r)
      const [p, q] = [at(a - half, d), at(a + half, d)]
      for (const s of [p, q]) bag.beam(PALE, up(s, y - 0.05), up(s, y + 1), 0.07)
      bag.beam(PALE, up(p, y + 1), up(q, y + 1), 0.07)
    }
  }
}

function stairs(bag: Bag) {
  const [s0, s1] = CURVE.stair
  flight(bag, YELLOW, s0, s1, NEAR.front, FAR.back, stairY)
  for (const a of [s0 + 0.15, s1 - 0.15]) fence(bag, range(NEAR.front, FAR.back, 1.44).map((d) => up(at(a, d), stairY(d))), 1.2, { sheet: true })
  // the gate at the back
  fence(bag, [at(s0, FAR.back), at(s1, FAR.back)].map((p) => up(p, tierTop(FAR.t))), 2.4)

  const endY = (d: number) => stepY(FAR.t, d)
  flight(bag, YELLOW, CURVE.end, CURVE.lastStair, FAR.front, FAR.back, endY)
  fence(bag, range(FAR.front, FAR.back, 1.44).map((d) => up(at(CURVE.end + 0.1, d), endY(d))), 1.2, { sheet: true })
  // the rounded white retaining wall past it
  const line = range(0, 1, 0.06).map((t) => ({ d: FAR.front + (FAR.back + 0.3 - FAR.front) * t, a: CURVE.lastStair + 0.1 + 2.6 * Math.sin(Math.PI * t) }))
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const [p, q] = [at(a.a, a.d), at(b.a, b.d)]
    const [h, k] = [endY(a.d) + 1.1, endY(b.d) + 1.1]
    bag.quad(WHITE, up(p, 0), up(q, 0), up(q, k), up(p, h))
    bag.beam(WHITE, up(p, h), up(q, k), 0.3, 0.14)
  }
  flight(bag, CONCRETE, CURVE.lastStair, CURVE.lastStair + 0.1, FAR.front, FAR.back, endY)

  // behind the far part: a tall bar fence, and the sheet fence going up the hill at its left end
  const top = tierTop(FAR.t)
  fence(bag, arc(s1, CURVE.lastStair, FAR.back - 0.1, 3).map((p) => up(p, top)), 2.4)
  fence(bag, range(FAR.back, FAR.back + 13, 1.6).map((d): V => {
    const p = at(s1, d)
    return up(p, d > FAR.back ? hillHeight(...p) : top)
  }), 2.2, { sheet: true })

  // the wedge between the main stand's side and the first steps
  for (let r = -1; r < TIERS.steps.rows; r++) {
    const [d0, d1] = r < 0 ? [NEAR.front, TIERS.steps.d0] : [rowDepth(TIERS.steps, r), rowDepth(TIERS.steps, r + 1)]
    const h = rowHeight(TIERS.steps, Math.max(0, r))
    const [p, q] = [at(NEAR.from, d0), at(NEAR.from, d1)]
    const [a, b]: P[] = [[MAIN.to + 0.03, p[1]], [MAIN.to + 0.03, q[1]]]
    bag.quad(YELLOW, up(a, h), up(p, h), up(q, h), up(b, h))
    bag.quad(PLASTER, up(a, 0), up(p, 0), up(p, h), up(a, h))
    if (r === TIERS.steps.rows - 1) bag.quad(PLASTER, up(b, 0), up(q, 0), up(q, h), up(b, h))
  }
}

/** the white commentary house on the near part, in straight pieces round the curve */
function house(bag: Bag) {
  const d = NEAR.back + 0.12
  const far = d + HOUSE.depth
  const angles = range(HOUSE.from, HOUSE.to, (HOUSE.to - HOUSE.from) / 7)
  const n = angles.length - 1
  for (let i = 0; i < n; i++) {
    const [a, b] = [angles[i], angles[i + 1]]
    const [p, q] = [at(a, d), at(b, d)]
    const face = (key: string, y0: number, y1: number, inset: number) => {
      const [u, v] = [at(a, d + inset), at(b, d + inset)]
      bag.quad(key, up(u, y0), up(v, y0), up(v, y1), up(u, y1))
    }
    face(WHITE, 0, 9.4, 0)
    face('glass', 9.4, 11.8, 0.08)
    for (const y of [9.43, 11.77]) bag.beam(WHITE, up(p, y), up(q, y), 0.1)
    bag.beam(WHITE, up(p, 9.4), up(p, 11.8), 0.1)
    bag.beam(DARK, up(at(a, d - 0.25), 11.86), up(at(b, d - 0.25), 11.86), 0.08, 0.12)
    bag.quad(WHITE, up(at(a, d - 0.25), 11.92), up(at(b, d - 0.25), 11.92), up(at(b, far), 11.92), up(at(a, far), 11.92))
    bag.quad(WHITE, up(at(a, far), 0), up(at(b, far), 0), up(at(b, far), 11.92), up(at(a, far), 11.92))
    if (i === 3) {
      const [u, v] = [at(a + 0.5, d + 0.03), at(b - 0.5, d + 0.03)]
      sign(bag, 'pane', up(u, 9.65), up(v, 9.65), up(v, 11.55), up(u, 11.55))
    }
    // the board on its yellow frame
    const [u, v] = [at(a, d + 0.3), at(b, d + 0.3)]
    sign(bag, 'house', up(u, 12.2), up(v, 12.2), up(v, 14.8), up(u, 14.8), [i / n, (i + 1) / n])
    const [w, x] = [at(a, d + 0.36), at(b, d + 0.36)]
    bag.quad(STEEL, up(w, 12.2), up(x, 12.2), up(x, 14.8), up(w, 14.8))
    for (const y of [12.15, 14.86]) bag.beam(YELLOW, up(u, y), up(v, y), 0.1)
  }
  for (const a of [...angles.filter((_, i) => i % 2 === 0), HOUSE.to]) {
    bag.beam(YELLOW, up(at(a, d + 0.42), 11.9), up(at(a, d + 0.42), 15.05), 0.1)
    bag.beam(YELLOW, up(at(a, d + 1.6), 11.9), up(at(a, d + 0.42), 14.2), 0.07)
  }
  for (const a of [HOUSE.from, HOUSE.to]) bag.quad(WHITE, up(at(a, d), 0), up(at(a, far), 0), up(at(a, far), 11.9), up(at(a, d), 11.9))
  // the stair house at its left end, with a door and a little window
  const [a, b] = [NEAR.from + 0.1, HOUSE.from - 0.02]
  const [f0, f1] = [d - 0.6, far - 0.8]
  for (const [p, q] of [[at(a, f0), at(b, f0)], [at(b, f0), at(b, f1)], [at(b, f1), at(a, f1)], [at(a, f1), at(a, f0)]]) bag.quad(WHITE, up(p, 0), up(q, 0), up(q, 9.6), up(p, 9.6))
  bag.quad(WHITE, up(at(a, f0), 9.6), up(at(b, f0), 9.6), up(at(b, f1), 9.6), up(at(a, f1), 9.6))
  const slot = (y0: number, y1: number, key: string) => {
    const [u, v] = [at(a + 0.6, f0 - 0.04), at(b - 0.6, f0 - 0.04)]
    bag.quad(key, up(u, y0), up(v, y0), up(v, y1), up(u, y1))
  }
  slot(tierTop(NEAR.t), tierTop(NEAR.t) + 2.1, DARK)
  slot(8.4, 9.1, 'glass')
  // the white wall from it to the main stand's stair, a sheet fence on it, and the fence going up beside the stair
  const y = 10.2
  const edge = MAIN.to + 0.06
  const end = at(a, f0 + 1)
  bag.quad(WHITE, [edge, 0, end[1]], up(end, 0), up(end, y), [edge, y, end[1]])
  fence(bag, [[edge, y, end[1]], up(end, y)], 1.9, { sheet: true })
  const rows = range(end[1], -tierBack(TIERS.main) - RING, 2.2)
  fence(bag, rows.map((at): V => [edge, stepY(TIERS.main, -at - RING), at]), 2.3)
}

export function buildBend(bag: Bag) {
  parts(bag)
  stairs(bag)
  house(bag)
}
