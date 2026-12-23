import { TURNS } from '../demo/lazur'
import { rowDepth, rowHeight } from '../stadium/geometry'
import { degrees, EAST, GROUND, polar, stations, sweepArc, WEST, type Curve } from './lazurYardKit'
import { uvOf, type Board } from './lazurYardTex'
import type { ClubBag, V } from './minyorClubKit'

const ARCS: [Curve, number, number][] = [
  [WEST, -TURNS.westNorth, TURNS.westSouth],
  [EAST, -TURNS.eastNorth, -TURNS.gateNorth],
  [EAST, TURNS.gateSouth, TURNS.eastSouth],
]
/** where each printed panel starts, in degrees, with gaps between the runs */
const PANELS: [Curve, number[]][] = [
  [WEST, [-41, -34.5, -16, -9.5, -3, 3.5, 10, 26, 32.5]],
  [EAST, [-31, -24.8, -18.6, 4, 24, 30.2]],
]
const WORDS: Board[] = ['club', 'town', 'year', 'ground']

function front(bag: ClubBag, c: Curve, a0: number, a1: number) {
  const { front: r, tier: { h0, fascia } } = c
  // the wall under the terrace's front, so it stands on the ground
  sweepArc(bag, 'cream', c, a0, a1, [r + 0.03, GROUND], [r + 0.03, h0 - fascia + 0.05])
  const f = r + 0.12
  sweepArc(bag, 'fence', c, a0, a1, [f, h0], [f, h0 + 1.4], 2.5, 1.2)
  sweepArc(bag, 'fence', c, a0, a1, [f, h0 + 1.4], [f + 0.28, h0 + 1.68], 2.5, 1.2)
  for (const a of stations(a0, a1, f, 2.5)) {
    bag.beam('white', polar(c, f, a, h0), polar(c, f, a, h0 + 1.4), 0.08)
    bag.beam('white', polar(c, f, a, h0 + 1.4), polar(c, f + 0.3, a, h0 + 1.7), 0.08)
  }
}

function back(bag: ClubBag, c: Curve, a0: number, a1: number) {
  const { back: r, top, walk } = c
  const out = r + walk
  sweepArc(bag, 'walk', c, a0, a1, [r, top], [out, top])
  sweepArc(bag, 'fence', c, a0, a1, [out - 0.15, top], [out - 0.15, top + 1.8], 2.5, 1.5)
  sweepArc(bag, 'cream', c, a0, a1, [out, GROUND], [out, top + 0.15])
  sweepArc(bag, 'trim', c, a0, a1, [out - 0.1, top + 0.15], [out + 0.12, top + 0.15])
  stations(a0, a1, out, 5).forEach((a, i, all) => {
    bag.beam('trim', polar(c, out + 0.15, a, GROUND), polar(c, out + 0.15, a, top + 0.15), 0.45)
    bag.beam('white', polar(c, out - 0.15, a, top), polar(c, out - 0.15, a, top + 1.85), 0.09)
    if (i % 3 === 1 && i < all.length - 1) sweepArc(bag, 'dark', c, a + degrees(1.4, out), a + degrees(3.4, out), [out + 0.03, 2.3], [out + 0.03, 4])
  })
  sweepArc(bag, 'bank', c, a0, a1, [out + 0.05, 1.7], [out + 4.5, GROUND + 0.02], 12)
}

/** the cream wall closing a terrace's free end, stepped with the rows; `way` is the side the end looks to */
function endWall(bag: ClubBag, c: Curve, angle: number, way: -1 | 1) {
  const { tier: t } = c
  const at = (r: number, y: number) => polar(c, r, angle + way * degrees(0.17, r), y)
  const piece = (r0: number, r1: number, top: number) => {
    bag.beam('cream', at(r0, (top + GROUND) / 2), at(r1, (top + GROUND) / 2), 0.3, top - GROUND)
  }
  piece(c.front, 58 + t.d0, t.h0 + 0.5)
  for (let r = 0; r < t.rows; r += 3) {
    const last = Math.min(t.rows, r + 3)
    piece(58 + rowDepth(t, r), 58 + rowDepth(t, last), rowHeight(t, last - 1) + 0.55)
  }
  piece(c.back, c.back + c.walk, c.top + 0.2)
}

/** the yellow stair outside the north end of the west curve, behind a slanting white parapet */
function yellowStair(bag: ClubBag) {
  const c = WEST
  const { tier: t } = c
  const at = (r: number, off: number, y: number): V => polar(c, r, -TURNS.westNorth - degrees(off, r), y)
  for (let r = 0; r < t.rows; r++) {
    const d = 58 + rowDepth(t, r + 0.5)
    const y = (rowHeight(t, r) + GROUND) / 2
    bag.beam('yellow', at(d, 0.05, y), at(d, 2.1, y), t.rowDepth, rowHeight(t, r) - GROUND)
  }
  const [r0, r1] = [c.front, c.back]
  bag.quad('cream', at(r0, 2.2, GROUND), at(r1, 2.2, GROUND), at(r1, 2.2, c.top + 1), at(r0, 2.2, t.h0 + 0.8))
  bag.beam('white', at(r0, 2.2, t.h0 + 0.8), at(r1, 2.2, c.top + 1), 0.4, 0.3)
  bag.beam('cream', at(r1, 1.1, (c.top + GROUND) / 2), at(r1 + c.walk, 1.1, (c.top + GROUND) / 2), 2.3, c.top - GROUND)
}

function panels(bag: ClubBag) {
  let word = 0
  for (const [c, starts] of PANELS) {
    const r = c.front - 0.17
    for (const start of starts) {
      const [u0, v0, u1, v1] = uvOf(WORDS[word++ % WORDS.length])
      const span = degrees(6, r)
      for (let i = 0; i < 4; i++) {
        // left to right as seen from the pitch: southwards on the east curve, northwards on the west
        const [p, q] = [i, i + 1].map((k) => start + span * (c.side > 0 ? k / 4 : 1 - k / 4))
        const [a, b] = [u0 + (u1 - u0) * i / 4, u0 + (u1 - u0) * (i + 1) / 4]
        bag.quad('board', polar(c, r, p, 0.3), polar(c, r, q, 0.3), polar(c, r, q, 1.3), polar(c, r, p, 1.3), [a, v0, b, v1])
      }
    }
  }
}

/** G-3: weathered wooden benches on concrete feet along every row, and blue crush barriers between them */
function standing(bag: ClubBag) {
  const c = EAST
  const { tier: t } = c
  for (let r = 0; r < t.rows; r++) {
    const d = 58 + rowDepth(t, r)
    const y = rowHeight(t, r)
    const seat = d + t.rowDepth * 0.55
    const [a0, a1] = [TURNS.gateSouth + degrees(2.45, seat), TURNS.eastStair - degrees(1.35, seat)]
    const list = stations(a0, a1, seat, 1.6)
    list.forEach((a, i) => {
      bag.beam('foot', polar(c, seat - 0.13, a, y), polar(c, seat + 0.13, a, y), 0.14, 0.78)
      if (i) bag.beam((i * 3 + r * 5) % 7 < 3 ? 'green' : 'faded', polar(c, seat, list[i - 1], y + 0.43), polar(c, seat, a, y + 0.43), 0.28, 0.07)
    })
    if (r % 2 === 0) continue
    for (let a = a0 + degrees(r % 4 === 1 ? 0.5 : 2.6, d); a + degrees(1.8, d) < a1; a += degrees(4.2, d)) {
      const [p, q] = [a, a + degrees(1.8, d)].map((angle) => [polar(c, d + 0.14, angle, y), polar(c, d + 0.14, angle, y + 1.1)])
      for (const [foot, head] of [p, q]) bag.beam('barrier', foot, head, 0.09)
      bag.beam('barrier', p[1], q[1], 0.09)
    }
  }
}

export function buildCurves(bag: ClubBag) {
  for (const [c, a0, a1] of ARCS) {
    front(bag, c, a0, a1)
    back(bag, c, a0, a1)
  }
  // the west north end has its stair; the gate walls close the two ends by the gate
  yellowStair(bag)
  endWall(bag, WEST, TURNS.westSouth, 1)
  endWall(bag, EAST, -TURNS.eastNorth, -1)
  endWall(bag, EAST, TURNS.eastSouth, 1)
  panels(bag)
  standing(bag)
}
