import { Color } from 'three'
import { BENDS, STAIRS, TIERS, WALL } from '../demo/bonchuk'
import { rowDepth, rowHeight } from '../stadium/geometry'
import { fence, range } from './hebarYardKit'
import { path, type Bag, type P, type V } from './ivayloYardKit'
import { at, back, endCap, face, lift, makeRuns, top, walkY, type Run } from './bonchukYardKit'
import { sign, type Sign } from './bonchukYardTex'

const RED = '#c62a33'
const WHITE_SHEET = '#d3d2cb'
const LIGHT = '#2b86c4'
const NAVY = '#2a2a80'
const YELLOW = 'flat|#d9bb1c'

/** how far the earth behind reaches: it narrows towards the two gates so their yards stay open */
const reach = ([x, z]: P) => 1 + 6 * Math.min(1, Math.max(0, (Math.abs(z + 1) - 6) / 14) + (Math.abs(x) < 70 ? 1 : 0))

function strip(bag: Bag, key: string, p: P[], y0: number, q: P[], y1: number | number[]) {
  const y = (i: number) => (typeof y1 === 'number' ? y1 : y1[i])
  for (let i = 1; i < p.length; i++) bag.quad(key, lift(p[i - 1], y0), lift(p[i], y0), lift(q[i], y(i)), lift(q[i - 1], y(i - 1)))
}

/** front wall, walk, path behind the last row, back wall and the earth down to the ground */
function body(bag: Bag, run: Run, rail: string | null) {
  const t = run.tier
  const [front, inner] = [run.line(0), run.line(0.25)]
  const walk = Math.max(walkY(t), 0.02)
  strip(bag, 'concrete|#a9a393', front, -0.04, front, 0.9)
  strip(bag, 'concrete|#bab4a4', front, 0.9, inner, 0.9)
  if (face(t) > 1) {
    strip(bag, 'concrete|#a9a393', inner, walk, inner, 0.9)
    strip(bag, 'concrete|#8f8a7e', inner, walk, run.line(face(t) + 0.02), walk)
  }
  if (rail) fence(bag, run.line(0.12).map((p) => lift(p, 0.9)), 0.6, { key: rail, bars: 0.5, post: 2.4, thick: 0.06 })
  const [b, w, y] = [back(t), back(t) + run.path, top(t)]
  strip(bag, 'concrete|#8f8a7e', run.line(b - 0.02), y, run.line(w), y)
  const wall = run.line(w)
  strip(bag, 'concrete|#8a857a', wall, -0.04, wall, y)
  const out = wall.map((p, i): P => {
    const q = run.line(w + 1)[i]
    const len = reach(p) / Math.hypot(q[0] - p[0], q[1] - p[1])
    return [p[0] + (q[0] - p[0]) * len, p[1] + (q[1] - p[1]) * len]
  })
  const mid = wall.map((p, i): P => [(p[0] + out[i][0]) / 2, (p[1] + out[i][1]) / 2])
  const skirt = run.line(w + 0.03)
  strip(bag, 'land|#74673f', skirt, y - 0.05, mid, y * 0.42)
  strip(bag, 'land|#5f6236', mid, y * 0.42, out, -0.028)
}

/** corrugated sheets along a line, standing at `y`; `h` may change from piece to piece */
function sheets(bag: Bag, line: P[], y: number, colour: string | ((s: number) => string), h: number | ((s: number) => number) = 2) {
  const way = path(line)
  const n = Math.ceil(way.length / 2)
  const rib = 0.5
  for (let i = 0; i < n; i++) {
    const [s0, s1] = [(way.length * i) / n, (way.length * (i + 1)) / n]
    const s = (s0 + s1) / 2
    const c = typeof colour === 'string' ? colour : colour(s)
    const high = typeof h === 'number' ? h : h(s)
    // one sheet out of line here and there
    const bent = i % 23 === 11 ? 0.2 : 0
    const [a, b] = [way.at(s0), way.at(s1)]
    bag.quad(`flat|${c}`, lift(a, y), lift(b, y), lift(b, y + high - bent), lift(a, y + high))
    // a paler skin outside, so the wall still reads at dusk with the sun behind it
    const [u, v] = [way.at(s0, -0.03), way.at(s1, -0.03)]
    const pale = `flat|#${new Color(c).lerp(new Color('#ffffff'), 0.3).getHexString()}`
    bag.quad(pale, lift(u, y), lift(v, y), lift(v, y + high - bent), lift(u, y + high))
    for (let r = s0 + rib / 2; r < s1; r += rib) {
      const p = way.at(r, 0.025)
      bag.beam(`flat|${c}`, lift(p, y), lift(p, y + high - bent - 0.02), 0.07, 0.03)
    }
  }
}

/** painted railings on the far path, one piece a block */
const railColours = ['flat|#d8dad6', 'flat|#6aa9d8', 'flat|#c4303a']
function rails(bag: Bag, line: P[], y: number, cuts: number[], first: number) {
  const way = path(line)
  for (let i = 1; i < cuts.length; i++) {
    const [s0, s1] = [cuts[i - 1] + 0.25, cuts[i] - 0.25]
    fence(bag, range(s0, s1, 2).map((s) => lift(way.at(s), y)), 1, { key: railColours[(first + i) % 3], bars: 0.5, post: 2.2, thick: 0.07 })
  }
}

/** a run of printed panels along a line, read from the pitch */
export function ribbon(bag: Bag, way: ReturnType<typeof path>, key: Sign, s0: number, s1: number, y: number, h: number, lifted = 0) {
  const n = Math.max(1, Math.ceil((s1 - s0) / 1.2))
  for (let i = 0; i < n; i++) {
    const [a, b] = [way.at(s0 + ((s1 - s0) * i) / n, lifted), way.at(s0 + ((s1 - s0) * (i + 1)) / n, lifted)]
    sign(bag, key, lift(a, y), lift(b, y), lift(b, y + h), lift(a, y + h), [i / n, (i + 1) / n], (s1 - s0) / h)
  }
}

/** the blue strip on the face under the first row, from B-1 to the end of B-11, with a crest at the foot of every stair */
function banners(bag: Bag) {
  const d = face(TIERS.far) - 0.12
  const line = [
    ...range(63.6, 86.6, 2.5).map((a) => at('SE', a, d)),
    ...range(98.7, 150, 2.5).map((a) => at('SW', a, d)),
  ]
  const way = path(line)
  const stairs = STAIRS.slice(1, -1).map((x) => way.near([x, WALL.far + d]))
  const ends = [way.near(at('SE', 86.6, d)), way.near(at('SW', 98.7, d)), way.near(at('SW', 113.6, d)), way.near(at('SW', 129, d))]
  const feet = [...stairs, ...ends].sort((a, b) => a - b)
  const red = way.near([-18, WALL.far + d])
  const keys: Sign[] = ['stripClub', 'stripYear', 'stripClub', 'stripCrest']
  let n = 0
  let from = 0
  for (const foot of [...feet, way.length + 0.5]) {
    const [a, b] = [from, foot - 0.5]
    if (b - a > 1) {
      const count = Math.max(1, Math.round((b - a) / 6))
      for (let i = 0; i < count; i++) {
        const [s0, s1] = [a + ((b - a) * i) / count, a + ((b - a) * (i + 1)) / count]
        if (s0 < red + 6 && s1 > red - 6) continue
        ribbon(bag, way, keys[n++ % keys.length], s0 + 0.03, s1 - 0.03, 1.0, 0.88)
      }
    }
    if (foot < way.length) ribbon(bag, way, 'foot', foot - 0.47, foot + 0.47, 1.0, 0.88)
    from = foot + 0.5
  }
  // the panel of the fans covers whatever it overlaps
  ribbon(bag, way, 'fans', red - 6.2, red + 6.2, 0.98, 0.92, 0.04)
  for (const [x, key] of [[-8.2, 'flagBlue'], [-10.4, 'flagRed']] as const) {
    const s = way.near([x, WALL.far + d])
    ribbon(bag, way, key, s - 1, s + 1, 0.5, 1.45, 0.09)
  }
}

/** the two long cloths over the bare steps of the lower left bend, 6 cm clear of the steps' edges */
function cloths(bag: Bag) {
  const t = TIERS.deep
  const d0 = rowDepth(t, 6)
  const depth = 3.06
  const y = (d: number) => t.h0 + ((d - t.d0) / t.rowDepth) * t.rise + 0.07
  const radius = BENDS.SW.r0 + d0 + depth / 2
  const deg = (m: number) => (m / radius) * (180 / Math.PI)
  let from = 114.6
  for (const [key, length] of [['clothClub', 24], ['clothTown', 12]] as const) {
    const n = 18
    for (let i = 0; i < n; i++) {
      const [a, b] = [from + (deg(length) * i) / n, from + (deg(length) * (i + 1)) / n]
      sign(bag, key, lift(at('SW', a, d0), y(d0)), lift(at('SW', b, d0), y(d0)), lift(at('SW', b, d0 + depth), y(d0 + depth)), lift(at('SW', a, d0 + depth), y(d0 + depth)), [i / n, (i + 1) / n], 7.5 * (length / 24))
    }
    from += deg(length + 0.6)
  }
}

/** yellow steps filling the wedge between a straight block and the block of a bend */
function wedge(bag: Bag, x: number, slot: 'SE' | 'SW', deg: number) {
  const t = TIERS.far
  for (let r = 0; r < t.rows; r++) {
    const [d0, d1] = [rowDepth(t, r), rowDepth(t, r + 1)]
    const y = rowHeight(t, r)
    const [p0, p1, p2, p3]: P[] = [[x, WALL.far + d0], at(slot, deg, d0), at(slot, deg, d1), [x, WALL.far + d1]]
    bag.quad(YELLOW, lift(p0, y), lift(p1, y), lift(p2, y), lift(p3, y))
    bag.quad(YELLOW, lift(p0, y - t.rise), lift(p1, y - t.rise), lift(p1, y), lift(p0, y))
  }
}

function ends(bag: Bag) {
  const cap = (run: Run, line: (d: number) => P) => endCap(bag, line, run.tier, run.path, reach(line(back(run.tier) + run.path)))
  const runs = makeRuns()
  cap(runs.left, (d) => at('NW', 171.6, d))
  cap(runs.deep, (d) => at('SW', 174.5, d))
  cap(runs.right, (d) => at('NE', 4.5, d))
  cap(runs.g34, (d) => at('SE', 5.5, d))
  cap(runs.a1, (d) => [-30, WALL.main - d])
  cap(runs.a5, (d) => [29.5, WALL.main - d])
  cap(runs.b9, (d) => at('SW', 113.55, d))
  cap(runs.deep, (d) => at('SW', 113.65, d))
  // the white handrail down the end of B-9
  const t = TIERS.long
  fence(bag, range(0, t.rows - 1, 1).map((r): V => lift(at('SW', 113.4, rowDepth(t, r) + 0.2), rowHeight(t, r))), 1, { bars: 0, post: 2 })
  // the stairs and passages beside the main stand
  for (const [x0, x1, tier] of [[-30, -28.5, TIERS.side], [28.5, 29.5, TIERS.bare]] as const) {
    const n = 20
    const depth = back(tier)
    for (let i = 0; i < n; i++) {
      const h = (top(tier) * (i + 1)) / n
      bag.box('concrete|#aaa596', [(x0 + x1) / 2, h / 2 - 0.02, WALL.main - (depth * (i + 0.5)) / n], x1 - x0 - 0.04, h, depth / n)
    }
    bag.box('concrete|#8a857a', [(x0 + x1) / 2, top(tier) / 2, WALL.main - depth - 0.5], x1 - x0, top(tier), 1)
    for (const x of [x0 + 0.1, x1 - 0.1]) fence(bag, [[x, top(tier) / n, WALL.main], [x, top(tier), WALL.main - depth]], 1.05, { key: 'flat|#3a4048', bars: 0.3 })
  }
}

/** the lettered dark blue wall behind the far stand */
function lettering(bag: Bag, way: ReturnType<typeof path>, y: number) {
  const sequence = [['wallClub', 8.4], ['wallCrest', 2.2], ['wallTown', 8.4], ['wallYear', 4.4]] as const
  let s = way.near([45.5, 62])
  const end = way.near([-40, 62])
  for (let i = 0; ; i++) {
    const [key, width] = sequence[i % sequence.length]
    if (s + width > end) break
    ribbon(bag, way, key, s, s + width, y + 0.1, 1.8, 0.07)
    s += width + 0.8
  }
}

export function buildStands(bag: Bag) {
  const runs = makeRuns()
  for (const run of [runs.left, runs.a1, runs.a5, runs.right]) {
    body(bag, run, null)
    // the mesh fence of the main side
    fence(bag, path(run.line(0.12)).length < 20 ? run.line(0.12).map((p) => lift(p, 0.9)) : every(run.line(0.12), 2.4).map((p) => lift(p, 0.9)), 1.1, { key: 'flat|#8b9298', bars: 0.22, post: 2.4, thick: 0.05 })
  }
  for (const run of [runs.g34, runs.b1, runs.far, runs.b9, runs.deep]) body(bag, run, 'flat|#d8dad6')

  const wallAt = (run: Run) => run.line(back(run.tier) + run.path - 0.06)
  const low = (run: Run) => top(run.tier)
  // the left bend: red behind V-5 and A-1, a low grey wall behind the others
  const leftLen = path(wallAt(runs.left)).length
  const v5 = leftLen * ((254 - 171.6) / (274 - 171.6))
  sheets(bag, wallAt(runs.left), low(runs.left), (s) => (s > v5 ? RED : '#99968d'), (s) => (s > v5 ? 2 : 0.7))
  sheets(bag, wallAt(runs.a1), low(runs.a1), RED)
  sheets(bag, wallAt(runs.a5), low(runs.a5), RED, (s) => (s < 6 ? 1.3 : 2))
  const rightLen = path(wallAt(runs.right)).length
  sheets(bag, wallAt(runs.right), low(runs.right), (s) => (s < rightLen * 0.3 ? RED : s < rightLen * 0.7 ? WHITE_SHEET : LIGHT))
  sheets(bag, wallAt(runs.g34), low(runs.g34), LIGHT)
  sheets(bag, wallAt(runs.b1), low(runs.b1), WHITE_SHEET)
  const farLine = wallAt(runs.far)
  const far = path(farLine)
  const navyFrom = far.near([46, 62])
  const redFrom = far.near([-40, 62])
  sheets(bag, farLine, low(runs.far), (s) => (s < navyFrom ? WHITE_SHEET : s < redFrom ? NAVY : RED))
  lettering(bag, far, low(runs.far))
  sheets(bag, wallAt(runs.b9), low(runs.b9), LIGHT)
  sheets(bag, wallAt(runs.deep), low(runs.deep), LIGHT)
  // the step in the wall where the bend gets four rows deeper
  sheets(bag, [at('SW', 113.6, back(TIERS.long) + 1.14), at('SW', 113.6, back(TIERS.deep) + 1.14)], top(TIERS.long), LIGHT)

  const t = TIERS.far
  const d = back(t) + 0.12
  rails(bag, runs.b1.line(d), top(t), [0, path(runs.b1.line(d)).length], 1)
  const rail = path(runs.far.line(d))
  rails(bag, runs.far.line(d), top(t), [0, ...STAIRS.slice(1, -1).map((x) => rail.near([x, WALL.far + d])), rail.length], 2)
  rails(bag, runs.b9.line(d), top(t), [0, path(runs.b9.line(d)).length], 0)

  banners(bag)
  cloths(bag)
  wedge(bag, STAIRS[0], 'SE', 86.6)
  wedge(bag, STAIRS[STAIRS.length - 1], 'SW', 98.7)
  ends(bag)
}

function every(line: P[], size: number): P[] {
  const way = path(line)
  return range(0, way.length, size).map((s) => way.at(s))
}
