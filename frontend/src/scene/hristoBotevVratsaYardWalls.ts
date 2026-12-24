import { BOARD, CURVES, HOUSE, LODGE } from '../demo/hristoBotevVratsa'
import { stadium } from '../store'
import { pathPoint, rowDepth, rowHeight, slotAt, slotLength, tierBack, tierTop } from '../stadium/geometry'
import { at3, type Bag, endFace, FRONT, GREEN, inNotch, inTunnel, out, type P, path, polar, runs, type Station, type V, WALL_Y } from './hristoBotevVratsaYardKit'
import { panelAt } from './hristoBotevVratsaYardTex'

const RAIL = `flat|${GREEN}`
/** the wide yellow stairs through the front wall: a point of each on the wall line */
const STAIRS: P[] = [
  ...[CURVES.west[1], CURVES.west[2], CURVES.northWest[1], CURVES.west[0], CURVES.south[2]].map((deg) => polar(deg, FRONT)),
  ...[LODGE[0] + 0.9, LODGE[1] - 0.9, -stadium.shape.a, stadium.shape.a].map((x): P => [x, -(stadium.shape.r0 + FRONT)]),
  [-0.2, stadium.shape.r0 + FRONT],
]
const nearStair = ([x, z]: P, by: number) => STAIRS.some(([u, w]) => Math.hypot(u - x, w - z) < by)
const gap = (s: Station, d: number) => inNotch(s, d) || inTunnel(...out(s, d))

/** posts, two rails and thin square bars along a line of points */
function railing(bag: Bag, name: string, points: P[], y: number, height: number, bars: number) {
  const line = path(points)
  if (line.length < 0.4) return
  const n = Math.ceil(line.length / 2)
  for (let i = 0; i <= n; i++) {
    const [x, z] = line.at(line.length * i / n)
    bag.box(name, [x, y + height / 2, z], 0.08, height, 0.08)
    if (!i) continue
    const [px, pz] = line.at(line.length * (i - 1) / n)
    for (const h of [0.15, height]) bag.beam(name, [px, y + h, pz], [x, y + h, z], 0.05)
  }
  for (let s = 0; bars && s < line.length; s += bars) {
    const [x, z] = line.at(s)
    bag.box(name, [x, y + (height + 0.15) / 2, z], 0.025, height - 0.15, 0.025)
  }
}

/** club panels one after another along a line, facing the pitch */
let panel = 0
function panels(bag: Bag, points: P[], y0: number, y1: number, lift: number) {
  const line = path(points)
  // never wider than the picture, or its letters stretch
  const n = line.length < 1 ? 0 : Math.ceil(line.length / 3.3)
  if (!n) return
  const w = line.length / n
  for (let k = 0; k < n; k++, panel++) {
    const [u0, v0, u1, v1] = panelAt(panel, w / (y1 - y0))
    for (let part = 0; part < 4; part++) {
      const [p, q] = [line.at(w * (k + part / 4), lift), line.at(w * (k + (part + 1) / 4), lift)]
      // a plain back, so nothing reads mirrored from behind
      const [r, t] = [line.at(w * (k + part / 4), lift - 0.02), line.at(w * (k + (part + 1) / 4), lift - 0.02)]
      bag.quad('flat|#b9c2b6', at3(r, y0), at3(t, y0), at3(t, y1), at3(r, y1))
      bag.quad('sign', at3(p, y0), at3(q, y0), at3(q, y1), at3(p, y1), [u0 + (u1 - u0) * part / 4, v0, u0 + (u1 - u0) * (part + 1) / 4, v1])
    }
  }
}

/** the stone front wall, its green railing and panels, and the little steps down to the track */
function front(bag: Bag) {
  for (const run of runs((s) => !gap(s, FRONT))) {
    const face = run.map((s) => out(s, FRONT - 0.11))
    let u = 0
    for (let i = 1; i < face.length; i++) {
      const [a, b] = [face[i - 1], face[i]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      bag.quad('stone', at3(a, -0.02), at3(b, -0.02), at3(b, WALL_Y + 0.03), at3(a, WALL_Y + 0.03), [u, 0, u + len, WALL_Y])
      const [c, d] = [out(run[i], FRONT + 0.2), out(run[i - 1], FRONT + 0.2)]
      bag.quad('stone', at3(a, WALL_Y + 0.03), at3(b, WALL_Y + 0.03), at3(c, WALL_Y + 0.03), at3(d, WALL_Y + 0.03), [u, 0, u + len, 0.31])
      u += len
    }
  }
  for (const run of runs((s) => !gap(s, FRONT) && !nearStair(out(s, FRONT), 1.1))) {
    railing(bag, RAIL, run.map((s) => out(s, FRONT + 0.02)), WALL_Y, 1.1, 0.3)
  }
  // no panels before the building
  for (const run of runs((s) => !gap(s, FRONT) && !nearStair(out(s, FRONT), 1.1) && !(s.z < 0 && s.x > -20 && s.x < 21 && s.nz < -0.99))) {
    panels(bag, run.map((s) => out(s, FRONT)), WALL_Y + 0.08, WALL_Y + 0.88, 0.06)
  }
  for (const [x, z] of STAIRS) {
    const bend = Math.abs(x) > stadium.shape.a
    const [cx, len] = [bend ? Math.sign(x) * stadium.shape.a : x, bend ? Math.hypot(Math.abs(x) - stadium.shape.a, z) : Math.abs(z)]
    const [nx, nz] = [(x - cx) / len, z / len]
    const p = (side: number, back: number, y: number): V => [x - nx * back - nz * side, y, z - nz * back + nx * side]
    for (let k = 0; k < 5; k++) bag.beam('concrete|#b9b2a2', p(-0.75, 1.5 - k * 0.3, WALL_Y * (k + 1) / 5 - 0.1), p(0.75, 1.5 - k * 0.3, WALL_Y * (k + 1) / 5 - 0.1), 0.32, 0.2)
    for (const side of [-0.85, 0.85]) {
      bag.beam(RAIL, p(side, 1.7, 0.9), p(side, 0.15, WALL_Y + 0.95), 0.06)
      bag.beam(RAIL, p(side, 1.7, 0), p(side, 1.7, 0.9), 0.06)
    }
  }
}

/** the second row of panels behind the last row of seats and steps */
function back(bag: Bag) {
  const open = (s: Station) => {
    const [x, z] = out(s, s.back)
    return !s.lodge && !(z < 0 && x > HOUSE.x[0] - 0.5 && x < HOUSE.x[1] + 0.5) && !(s.nz > 0.99 && Math.abs(x + 0.2) < 2.2)
      && Math.hypot(x - polar(BOARD.deg, s.back)[0], z - polar(BOARD.deg, s.back)[1]) > BOARD_GAP
  }
  for (const run of runs(open)) {
    // a new stretch wherever the height changes
    let from = 0
    for (let i = 1; i <= run.length; i++) {
      if (i < run.length && run[i].back === run[from].back && run[i].top === run[from].top) continue
      const points = run.slice(from, i).map((s) => out(s, s.back - 0.08))
      from = i
      if (points.length < 2) continue
      const y = run[i - 1].top
      railing(bag, RAIL, points, y, 1.1, 0)
      panels(bag, points, y + 0.15, y + 1.1, 0.07)
    }
  }
}
const BOARD_GAP = 2.6

/** rails up the middle of the wide stairs */
function stairRails(bag: Bag) {
  const t = stadium.blocks.find((b) => b.id === 'G-1')!.profile
  for (const deg of [CURVES.west[1], CURVES.northWest[1]]) rail(bag, (d) => polar(deg, d), t.d0, tierBack(t), t.h0, tierTop(t))
  for (const deg of [CURVES.west[0], CURVES.south[2]]) rail(bag, (d) => polar(deg, d), t.d0, tierBack(t), t.h0, tierTop(t))
  const east = stadium.blocks.find((b) => b.id === 'V-1')!.profile
  rail(bag, (d) => { const p = pathPoint(stadium.shape, 'S', slotAt(stadium.shape, 'S', -0.2), d); return [p.x, p.z] }, east.d0, tierBack(east), east.h0, tierTop(east))
  // the open ends of the red blocks' neighbours and the seats beside the building
  for (const x of [LODGE[0], LODGE[1]]) endFace(bag, stadium.blocks.find((b) => b.id === 'A-3')!.profile, (d) => [x, -(stadium.shape.r0 + d)])
}
function rail(bag: Bag, point: (d: number) => P, d0: number, d1: number, y0: number, y1: number) {
  bag.beam(RAIL, at3(point(d0), y0 + 0.9), at3(point(d1), y1 + 0.9), 0.07)
  for (let i = 0; i <= 6; i++) {
    const [d, y] = [d0 + (d1 - d0) * i / 6, y0 + (y1 - y0) * i / 6]
    bag.beam(RAIL, at3(point(d), y - 0.1), at3(point(d), y + 0.9), 0.05)
  }
}

/** the worn bare steps: green stair rails at the block edges and a few crush barriers */
function bare(bag: Bag) {
  for (const b of stadium.blocks.filter((b) => b.standing)) {
    const t = b.profile
    const at = (s: number, d: number): P => { const p = pathPoint(stadium.shape, b.slot, s, d); return [p.x, p.z] }
    const length = slotLength(stadium.shape, b.slot, 8)
    for (const s of [b.s0 + 1.2 / length, b.s1 - 1.2 / length]) rail(bag, (d) => at(s, d), t.d0, tierBack(t), t.h0, tierTop(t))
    for (const row of [5, 12]) {
      for (let m = row === 5 ? 5 : 9; m < (b.s1 - b.s0) * length - 4; m += 9) {
        const d = rowDepth(t, row) + 0.1
        const y = rowHeight(t, row)
        const [p, q] = [at(b.s0 + m / length, d), at(b.s0 + (m + 2.2) / length, d)]
        bag.beam(RAIL, at3(p, y + 0.95), at3(q, y + 0.95), 0.07)
        for (const e of [p, q]) bag.beam(RAIL, at3(e, y), at3(e, y + 0.95), 0.06)
      }
    }
  }
}

export function buildWalls(bag: Bag) {
  panel = 0
  front(bag)
  back(bag)
  stairRails(bag)
  bare(bag)
}
