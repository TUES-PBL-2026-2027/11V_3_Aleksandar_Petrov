import { ShapeUtils, BufferGeometry, Float32BufferAttribute, Vector2 } from 'three'
import { CURVES, STAIRS, TIERS } from '../demo/yantra'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { Bag, P } from './ivayloYardKit'
import { at, backOf, FRONT, line, perMetre, range, type Seg, SEGS, type Slot, topOf, up, WALL } from './yantraMainKit'
import { BOARDS, type Picture, PICTURES, uvOf } from './yantraMainTex'

const RAIL = 'flat|#c3c7c8'
const STONE = 'concrete|#aaa79e'

/** a picture on a flat board from a to b (left to right as read), its bottom at y */
export function picture(bag: Bag, key: Picture, a: P, b: P, y: number) {
  const h = PICTURES[key][1]
  bag.quad('panel', up(a, y), up(b, y), up(b, y + h), up(a, y + h), uvOf(key))
}
/** a board of its own picture's width on the wall line d, centred at v */
function hung(bag: Bag, key: Picture, slot: Slot, v: number, d: number, y: number) {
  const half = PICTURES[key][0] / 2 * perMetre(slot, d)
  const [a, b] = [at(slot, v - half, d), at(slot, v + half, d)]
  // a chord of a bend is shorter than its arc: widen it back so the picture keeps its shape
  const k = (PICTURES[key][0] / Math.hypot(b[0] - a[0], b[1] - a[1]) - 1) / 2
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
  const [from, to]: P[] = [[a[0] - dx * k, a[1] - dz * k], [b[0] + dx * k, b[1] + dz * k]]
  picture(bag, key, from, to, y)
  // a blank back, so that the words never read mirrored from the seats
  const away = 0.03 / Math.hypot(dx, dz)
  const [p, q]: P[] = [[from[0] + dz * away, from[1] - dx * away], [to[0] + dz * away, to[1] - dx * away]]
  bag.wall('flat|#7d827f', [p, q], y, y + PICTURES[key][1])
}

/** the yellow stairs that come through the front wall */
const WAYS: [Slot, number][] = [['NW', CURVES.NW.stair], ...STAIRS.map((x): [Slot, number] => ['N', x])]

function front(bag: Bag) {
  let n = 0
  for (const s of SEGS) {
    if (s.gap) continue
    const metre = perMetre(s.slot, FRONT)
    const ways = WAYS.filter(([slot]) => slot === s.slot).map(([, v]) => v)
    const open = (v: number, margin: number) => ways.some((w) => Math.abs(v - w) < margin * metre)
    const count = Math.max(1, Math.round((s.to - s.from) / (4.12 * metre)))
    const step = (s.to - s.from) / count
    for (let i = 0; i < count; i++, n++) {
      const v = s.from + step * (i + 0.5)
      const posts = range(v - step / 2, v + step / 2, 1.4 * metre)
      for (let k = 1; k < posts.length; k++) {
        if (open((posts[k - 1] + posts[k]) / 2, 1.2)) continue
        const [a, b] = [at(s.slot, posts[k - 1], FRONT + 0.1), at(s.slot, posts[k], FRONT + 0.1)]
        bag.beam(RAIL, up(a, WALL + 0.92), up(b, WALL + 0.92), 0.05)
        bag.beam(RAIL, up(a, WALL - 0.1), up(a, WALL + 0.92), 0.05)
      }
      if (step / metre < 3.9 || open(v, 3.1)) continue
      hung(bag, BOARDS[n % BOARDS.length], s.slot, v, FRONT - 0.17, WALL - 0.2)
      // a second, lower row here and there down on the track side
      if (s.slot !== 'NE' && n % 5 < 2) hung(bag, BOARDS[(n + 3) % BOARDS.length], s.slot, v, FRONT - 1.3, 0.05)
    }
  }
  for (const [slot, v] of WAYS) {
    for (let k = 0; k < 6; k++) {
      const h = WALL - k * 0.25
      const half = 0.7 * perMetre(slot, FRONT)
      const [d0, d1] = [FRONT - 0.14 - (k + 1) * 0.28, FRONT - 0.14 - k * 0.28]
      const [a, b, c, e] = [at(slot, v - half, d0), at(slot, v + half, d0), at(slot, v + half, d1), at(slot, v - half, d1)]
      bag.quad(STONE, up(a, h), up(b, h), up(c, h), up(e, h))
      bag.quad(STONE, up(a, 0), up(b, 0), up(b, h), up(a, h))
      bag.quad(STONE, up(a, 0), up(e, 0), up(e, h), up(a, h))
      bag.quad(STONE, up(b, 0), up(c, 0), up(c, h), up(b, h))
    }
  }
}

/** the walk between the tiers, the stained wall behind it, its mural and signs */
function walkway(bag: Bag) {
  for (const s of SEGS) {
    if (!s.high) continue
    const y = tierTop(s.low)
    const [a, b] = [line(s.slot, s.from, s.to, tierBack(s.low)), line(s.slot, s.from, s.to, s.high.d0)]
    for (let i = 1; i < a.length; i++) bag.quad(STONE, up(a[i - 1], y), up(a[i], y), up(b[i], y), up(b[i - 1], y))
    // below the tier's own face
    bag.wall('concrete|#8d8a82', b, y, s.high.h0 - s.high.fascia + 0.02)
    bag.wall('flat|#bfbcb0', line(s.slot, s.from, s.to, s.high.d0 - 0.16), y + 0.02, y + 0.3)
  }
  const wallD = (t: typeof TIERS.high) => tierFront(t) - 0.17
  picture(bag, 'mural', at('N', -6.4, wallD(TIERS.middle)), at('N', 7.6, wallD(TIERS.middle)), tierTop(TIERS.low) + 0.3)
  const signs: [Picture, number, typeof TIERS.high][] = [['b1', -33.4, TIERS.high], ['b2', -12, TIERS.high], ['a1', -8, TIERS.middle], ['v1', 13.2, TIERS.high], ['v2', 39, TIERS.high]]
  for (const [key, x, t] of signs) hung(bag, key, 'N', x, wallD(t), tierTop(TIERS.low) + 0.33)
}

/** the side of the whole stand at one place, down to the ground, where the rows change or end */
function cap(bag: Bag, s: Seg, v: number) {
  const side: P[] = [[FRONT, 0], [FRONT, WALL]]
  for (const t of s.high ? [s.low, s.high] : [s.low]) {
    if (t !== s.low) side.push([t.d0, tierTop(s.low)], [t.d0, t.h0])
    for (let r = 0; r < t.rows; r++) {
      side.push([rowDepth(t, r + 1), rowHeight(t, r)])
      if (r < t.rows - 1) side.push([rowDepth(t, r + 1), rowHeight(t, r + 1)])
    }
  }
  side.push([backOf(s) + 0.06, topOf(s)], [backOf(s) + 0.06, 0])
  const tris = ShapeUtils.triangulateShape(side.map(([d, y]) => new Vector2(d, y)), []).flat()
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(tris.flatMap((i) => up(at(s.slot, v, side[i][0]), side[i][1])), 3))
  g.setAttribute('uv', new Float32BufferAttribute(tris.flatMap((i) => side[i]), 2))
  g.setIndex(tris.map((_, i) => i))
  g.computeVertexNormals()
  bag.add('concrete|#9a978f', g.toNonIndexed())
  g.dispose()
  // a coping down its top edge
  for (let i = 2; i < side.length - 1; i++) bag.beam('concrete|#b5b2a8', up(at(s.slot, v, side[i - 1][0]), side[i - 1][1]), up(at(s.slot, v, side[i][0]), side[i][1]), 0.1)
}

function caps(bag: Bag) {
  const size = (s?: Seg) => (!s || s.gap ? 0 : backOf(s) * topOf(s) + (s.high && s.high === TIERS.high ? 1 : 0))
  for (let i = 0; i <= SEGS.length; i++) {
    const [a, b] = [SEGS[i - 1], SEGS[i]]
    if (size(a) > size(b)) cap(bag, a!, a!.to)
    else if (size(b) > size(a)) cap(bag, b!, b!.from)
  }
}

export function buildStand(bag: Bag) {
  front(bag)
  walkway(bag)
  caps(bag)
}
