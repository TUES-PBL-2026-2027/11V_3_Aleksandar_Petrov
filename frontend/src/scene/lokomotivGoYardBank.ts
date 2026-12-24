import { BufferGeometry, Float32BufferAttribute, ShapeUtils, Vector2 } from 'three'
import { rowDepth, rowHeight } from '../stadium/geometry'
import type { Block } from '../stadium/types'
import type { Bag, P } from './ivayloYardKit'
import { at, backPoint, metres, range, rowsAt, runs, SITE, STREET, streetY, terraces, up } from './lokomotivGoYardKit'
import { ribbon, PANELS } from './lokomotivGoYardGround'

interface Edge { p: P; y: number; open?: boolean }
const GRASS = 'land|#66713c'
const WALL = 'concrete|#97938a'

/** the back of one block: along its last rows, with the steps where they stop short */
function backOf(b: Block, rows: number): { edge: Edge[]; rows: number } {
  const edge: Edge[] = []
  for (const run of runs(b)) {
    // step up or down along the radial line, one row at a time
    while (rows && rows !== run.rows) {
      const next = rows + Math.sign(run.rows - rows)
      edge.push({ p: at(b, run.s0, rowDepth(b.profile, rows)), y: rowHeight(b.profile, Math.max(rows, next) - 1) })
      edge.push({ p: at(b, run.s0, rowDepth(b.profile, next)), y: rowHeight(b.profile, Math.max(rows, next) - 1) })
      rows = next
    }
    rows = run.rows
    const n = Math.max(1, Math.ceil(metres(b, run.s0, run.s1, rowDepth(b.profile, rows)) / 2.5))
    for (const s of range(run.s0, run.s1, (run.s1 - run.s0) / n)) edge.push(backPoint(b, s, rows))
  }
  return { edge, rows }
}

/** the line round the stands where the earth starts, with the yards of the gates and the far passage */
function loop() {
  const edge: Edge[] = []
  let rows = 0
  for (const b of terraces()) {
    // a change of rows becomes a step, except across an opening
    const here = backOf(b, ['V-1', 'G-1', 'G-5'].includes(b.id) ? 0 : rows)
    if (b.id === 'V-1') {
      // the main part's ground: flat up to the street house, the street above it
      const [a, c] = [edge[edge.length - 1], here.edge[0]]
      edge.push({ p: [-17.05, a.p[1]], y: a.y }, { p: [-17.05, -81.45], y: STREET }, { p: [14.55, -81.45], y: STREET }, { p: [14.55, c.p[1]], y: c.y })
    }
    if (b.id === 'G-1') edge.push({ p: [114, -6.6], y: 3, open: true }, { p: [114, 10], y: 3 })
    if (b.id === 'G-5') edge.push({ p: [9, 60.5], y: 2.9 }, { p: [9, 80], y: 3 }, { p: [4, 80], y: 3 }, { p: [4, 62], y: 3 }, { p: [-7.2, 62], y: 3 })
    edge.push(...here.edge)
    rows = here.rows
  }
  edge.push({ p: [-105, 4], y: 3 }, { p: [-105, -6.5], y: 3 })
  return edge
}

/** the closed end of a stand: under every row down to the ground, a hair outside the engine's own concrete */
function cap(bag: Bag, id: string, end: 's0' | 's1') {
  const b = terraces().find((x) => x.id === id)!
  const t = b.profile
  const out = (end === 's0' ? -0.0002 : 0.0002)
  const s = b[end] + out
  const face = (d0: number, d1: number, y: number) => bag.quad(WALL, up(at(b, s, d0), -0.06), up(at(b, s, d1), -0.06), up(at(b, s, d1), y), up(at(b, s, d0), y))
  face(0, t.d0, t.h0)
  for (let r = 0; r < rowsAt(b, b[end] - out * 10); r++) face(rowDepth(t, r), rowDepth(t, r + 1), rowHeight(t, r))
}

/** `m` metres outside the closed outline */
function grown(points: P[], m: number): P[] {
  return points.map(([x, z], i) => {
    const [a, b] = [points[(i + points.length - 1) % points.length], points[(i + 1) % points.length]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [x + ((b[1] - a[1]) / len) * m, z - ((b[0] - a[0]) / len) * m]
  })
}
const outline = () => SITE.flatMap((a, i) => {
  const b = SITE[(i + 1) % SITE.length]
  return range(0, 1, 4 / Math.hypot(b[0] - a[0], b[1] - a[1])).slice(0, -1).map((t): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])
})

function bank(bag: Bag, edge: Edge[], site: P[]) {
  // the walls under the last rows and round the yards
  edge.forEach((a, i) => {
    const b = edge[(i + 1) % edge.length]
    if (a.open || Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) < 0.01) return
    bag.quad(WALL, up(a.p, -0.06), up(b.p, -0.06), up(b.p, b.y), up(a.p, a.y))
    bag.beam('concrete|#b3ae9f', up(a.p, a.y - 0.04), up(b.p, b.y - 0.04), 0.3, 0.1)
  })
  // one sheet of grass from there up to the wall
  const hole = edge.filter((a, i) => {
    const b = edge[(i + 1) % edge.length]
    return Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) > 0.01
  })
  const flat = (list: P[]) => list.map(([x, z]) => new Vector2(x, z))
  const all = [...site.map((p) => up(p, streetY(p))), ...hole.map((e) => up(e.p, e.y - 0.02))]
  const faces = ShapeUtils.triangulateShape(flat(site), [flat(hole.map((e) => e.p))])
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(faces.flatMap((f) => f.flatMap((i) => all[i])), 3))
  g.setAttribute('uv', new Float32BufferAttribute(faces.flatMap((f) => f.flatMap((i) => [all[i][0], all[i][2]])), 2))
  g.computeVertexNormals()
  bag.add(GRASS, g)
}

/** the wall round the site with banners facing in, the street behind it and the ground falling away */
function outside(bag: Bag, site: P[]) {
  const [far, street, foot] = [grown(site, 40), grown(site, 8), grown(site, 0.01)]
  site.forEach((a, i) => {
    const j = (i + 1) % site.length
    const b = site[j]
    const [ya, yb] = [streetY(a), streetY(b)]
    bag.quad('mark|#66686a', up(foot[i], ya + 0.02), up(foot[j], yb + 0.02), up(street[j], yb), up(street[i], ya))
    bag.quad('land|#4a5434', up(street[i], ya), up(street[j], yb), up(far[j], -0.62), up(far[i], -0.62))
    const mid: P = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    // no wall behind the street house, and a gap for the road of the +x gate
    if ((Math.abs(mid[0]) < 19 && mid[1] < -80) || (mid[0] > 100 && Math.abs(mid[1]) < 6)) return
    bag.beam('flat|#8d897f', up(a, ya + 0.8), up(b, yb + 0.8), 0.3, 2)
  })
  // panels on some runs of the wall, just inside its face
  const inner = grown(SITE, -0.18)
  for (const k of [0, 4, 7, 8, 10]) {
    const [from, to] = [inner[k], inner[k + 1]]
    const point = (t: number): P => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t]
    const n = Math.floor((Math.hypot(to[0] - from[0], to[1] - from[1]) - 3) / 7.3)
    for (let i = 0; i < n; i++) {
      const [a, b] = [point(0.04 + (0.92 * i) / n), point(0.04 + (0.92 * (i + 0.86)) / n)]
      ribbon(bag, [a, b], [PANELS[i % PANELS.length]], Math.max(streetY(a), streetY(b)) + 0.45, 1.1, WALL)
    }
  }
}

export function buildBank(bag: Bag) {
  const site = outline()
  bank(bag, loop(), site)
  outside(bag, site)
  cap(bag, 'G-9', 's0')
  cap(bag, 'V-4', 's1')
  cap(bag, 'G-1', 's0')
  cap(bag, 'G-4', 's1')
  cap(bag, 'G-5', 's0')
  cap(bag, 'G-8', 's1')
}
