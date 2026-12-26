import { rowDepth, rowHeight, slotLength } from '../stadium/geometry'
import { rng } from '../rng'
import { stadium } from '../store'
import { path, type Bag } from './ivayloYardKit'
import { ribbon, PANELS } from './lokomotivGoYardGround'
import { at, frontLines, range, terraces, up } from './lokomotivGoYardKit'
import { sign, type Sign } from './lokomotivGoYardTex'

const WALK_Y = 0.35
const POST = 'flat|#c9bca8'
const RUST = 'flat|#8d5a41'

/** the kerb, the walk behind it, and the fence: banners below, mesh above */
function front(bag: Bag) {
  frontLines().forEach((line, n) => {
    const way = path(line)
    const s = range(0, way.length, 1.5)
    for (let i = 1; i < s.length; i++) {
      const [a, b] = [way.at(s[i - 1]), way.at(s[i])]
      const [c, d] = [way.at(s[i], -2.05), way.at(s[i - 1], -2.05)]
      bag.quad('concrete|#a9a393', up(a, -0.06), up(b, -0.06), up(b, WALK_Y + 0.02), up(a, WALK_Y + 0.02))
      bag.quad('concrete|#8f8a7e', up(a, WALK_Y), up(b, WALK_Y), up(c, WALK_Y), up(d, WALK_Y))
      // the mesh, its uvs in metres
      bag.quad('mesh', up(a, 1.38), up(b, 1.38), up(b, 2.33), up(a, 2.33), [s[i - 1], 0, s[i], 0.95])
      bag.beam(POST, up(a, 2.35), up(b, 2.35), 0.05)
      bag.beam(RUST, up(a, 1.38), up(b, 1.38), 0.05)
    }
    for (const [i, k] of range(0, way.length, 2.5).entries()) {
      const p = way.at(k, -0.08)
      bag.beam(i % 5 === 2 ? RUST : POST, up(p, WALK_Y), up(p, 2.42), 0.07)
    }
    // the banners start at another panel on every line
    ribbon(bag, line, [...PANELS.slice(n * 2), ...PANELS.slice(0, n * 2)], 0.38, 1)
  })
}

/** two dark planks on small concrete feet on every step of the standing sectors */
function benches(bag: Bag) {
  const rand = rng(1932)
  for (const b of terraces().filter((t) => t.id.startsWith('G-'))) {
    const t = b.profile
    const inset = 0.85 / slotLength(stadium.shape, b.slot, t.d0)
    for (let r = 0; r < t.rows; r++) {
      const d = rowDepth(t, r) + 0.25
      const y = rowHeight(t, r)
      const way = path(range(b.s0 + inset, b.s1 - inset, (b.s1 - b.s0) / 24).map((s) => at(b, s, d)))
      const count = Math.max(1, Math.round(way.length / 4))
      for (let i = 0; i < count; i++) {
        const [s0, s1] = [(way.length * i) / count + 0.08, (way.length * (i + 1)) / count - 0.08]
        const roll = rand()
        if (roll < 0.03) continue
        const colour = roll > 0.9 ? 'flat|#77665a' : roll > 0.6 ? 'flat|#43382f' : 'flat|#4a4038'
        const parts = range(s0, s1, 1.35)
        for (const lift of [-0.08, 0.08]) {
          for (let k = 1; k < parts.length; k++) bag.beam(colour, up(way.at(parts[k - 1], lift), y + 0.36), up(way.at(parts[k], lift), y + 0.36), 0.14, 0.05)
        }
        for (const s of [s0 + 0.35, s1 - 0.35]) {
          const [a, c] = [way.at(s, -0.13), way.at(s, 0.13)]
          bag.beam('concrete|#8f8a7e', up(a, y + 0.16), up(c, y + 0.16), 0.1, 0.36)
        }
      }
    }
  }
}

/** three big cloths lying over the benches of the far straight, read from the pitch */
function cloths(bag: Bag) {
  const t = terraces().find((b) => b.id === 'G-5')!.profile
  const z = stadium.shape.r0 + (stadium.shape.centerZ ?? 0)
  const slope = t.rise / t.rowDepth
  // along the steps' own slope, clear of every board
  const y = (d: number) => t.h0 + (d - rowDepth(t, 0)) * slope + 0.5
  const [d0, depth] = [rowDepth(t, 1), 3.6 * Math.cos(Math.atan(slope))]
  const list: [Sign, number][] = [['clothClub', -7.75], ['clothTown', -18.25], ['clothYear', -28.75]]
  for (const [key, x] of list) {
    const [a, b] = [x, x - 9]
    sign(bag, key, [a, y(d0), z + d0], [b, y(d0), z + d0], [b, y(d0 + depth), z + d0 + depth], [a, y(d0 + depth), z + d0 + depth])
  }
}

export function buildStands(bag: Bag) {
  front(bag)
  benches(bag)
  cloths(bag)
}
