import { HOUSE, MIDDLE, SUPER, TIERS, TUNNEL } from '../demo/hristoBotevVratsa'
import { tierBack, tierFront, tierTop } from '../stadium/geometry'
import { type Bag, endFace, R0, type V } from './hristoBotevVratsaYardKit'
import { mainUv } from './hristoBotevVratsaMainTex'

const PINK = 'flat|#d9a487'
const DEEP = 'flat|#b87f66'
const TRIM = 'flat|#e6dbc6'
const PAVING = 'concrete|#b7ae9d'
const IRON = 'flat|#22242a'
const z = (d: number) => -(R0 + d)
/** the roof's white edge is 0.8 m */
const UNDER = HOUSE.top - 0.8
/** outer faces of the two wings, their fronts, the set-back wall between them and the street front */
const OUTER = [HOUSE.x[0] + 0.8, HOUSE.x[1] - 0.8]
const INNER = [SUPER[0] - 0.3, SUPER[1] + 0.3]
const WING = TIERS.superLodge.d0
const SET = tierBack(TIERS.superLodge) + 0.5
const BACK = HOUSE.d[1] - 0.2
/** the deck beside the seats under the roof */
const DECK = tierFront(TIERS.superLodge)

/** a wall across, facing the pitch or the street */
const across = (bag: Bag, name: string, x0: number, x1: number, d: number, y0: number, y1: number) =>
  bag.quad(name, [x0, y0, z(d)], [x1, y0, z(d)], [x1, y1, z(d)], [x0, y1, z(d)])
/** a wall running back at x */
const along = (bag: Bag, name: string, x: number, d0: number, d1: number, y0: number, y1: number) =>
  bag.quad(name, [x, y0, z(d0)], [x, y0, z(d1)], [x, y1, z(d1)], [x, y1, z(d0)])

/** dark panes in a pale frame on a wall facing the pitch (`face` 1) or the street (-1) */
function pane(bag: Bag, x: number, y: number, d: number, w: number, h: number, panes: number, face = 1) {
  bag.box(TRIM, [x, y, z(d - face * 0.03)], w + 0.16, h + 0.16, 0.06)
  for (let i = 0; i < panes; i++) bag.box('glass', [x - w / 2 + w * (i + 0.5) / panes, y, z(d - face * 0.07)], w / panes - 0.09, h, 0.06)
}

function rail(bag: Bag, a: V, b: V) {
  const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.22))
  for (let i = 0; i <= n; i++) {
    const [x, y, at] = a.map((v, k) => v + (b[k] - v) * i / n)
    bag.box(IRON, [x, y + 0.5, at], 0.035, 1, 0.035)
  }
  bag.beam(IRON, [a[0], a[1] + 1.02, a[2]], [b[0], b[1] + 1.02, b[2]], 0.07)
}

function roof(bag: Bag) {
  const [x0, x1] = HOUSE.x
  const [front, back] = HOUSE.d
  bag.box(TRIM, [(x0 + x1) / 2, (UNDER + HOUSE.top) / 2, z((front + back) / 2)], x1 - x0, HOUSE.top - UNDER, back - front)
  bag.flat('concrete|#c2beb4', [[x0 + 0.2, z(front + 0.2)], [x1 - 0.2, z(front + 0.2)], [x1 - 0.2, z(back - 0.2)], [x0 + 0.2, z(back - 0.2)]], HOUSE.top + 0.02)
  bag.quad('flat|#c99a80', [x0 + 0.25, UNDER - 0.02, z(front + 0.25)], [x1 - 0.25, UNDER - 0.02, z(front + 0.25)], [x1 - 0.25, UNDER - 0.02, z(SET)], [x0 + 0.25, UNDER - 0.02, z(SET)])
  // seven pillars, each with a slanted beam up to the front edge
  for (let k = -3; k <= 3; k++) {
    const x = MIDDLE + k * 3.35
    bag.box(PINK, [x, (tierTop(TIERS.superLodge) + UNDER) / 2, z(SET - 0.2)], 0.4, UNDER - tierTop(TIERS.superLodge), 0.4)
    bag.beam(TRIM, [x, HOUSE.under - 1.3, z(SET - 0.3)], [x, UNDER - 0.3, z(front + 0.3)], 0.34, 0.5)
  }
}

function wings(bag: Bag) {
  const deck = TIERS.superLodge.h0
  for (const side of [0, 1]) {
    const [out, inner] = [OUTER[side], INNER[side]]
    const [x0, x1] = [Math.min(out, inner), Math.max(out, inner)]
    across(bag, PINK, x0, x1, WING, 0, UNDER)
    along(bag, PINK, inner, WING, SET, 0, UNDER)
    along(bag, PINK, out, WING, BACK, 0, UNDER)
    pane(bag, (x0 + x1) / 2, 9.4, WING, 3, 1.05, 3)
    // the paved deck before the wing, out to the roof's end
    const edge = HOUSE.x[side]
    const [a, b] = [Math.min(edge, inner), Math.max(edge, inner)]
    bag.flat(PAVING, [[a, z(DECK)], [b, z(DECK)], [b, z(WING)], [a, z(WING)]], deck)
    along(bag, PAVING, edge, DECK, WING, 0, deck)
    rail(bag, [edge, deck, z(DECK + 0.1)], [inner, deck, z(DECK + 0.1)])
    rail(bag, [edge, deck, z(DECK + 0.1)], [edge, deck, z(WING)])
    endFace(bag, TIERS.superLodge, (d) => [SUPER[side], z(d)])
    for (const [d, y] of [[14.5, 9.4], [18, 9.4], [18, 4]]) {
      bag.box('glass', [out + (side ? 0.03 : -0.03), y, z(d)], 0.06, 1.1, 1.6)
    }
  }
  // closed under the decks and the walk, but for the way in
  for (const [x0, x1] of [[HOUSE.x[0], TUNNEL[0]], [TUNNEL[1], HOUSE.x[1]]]) across(bag, PAVING, x0, x1, DECK - 0.02, 0, tierTop(TIERS.lodge))
  for (const [x0, x1] of [[HOUSE.x[0], INNER[0]], [INNER[1], HOUSE.x[1]]]) across(bag, PAVING, x0, x1, DECK - 0.02, tierTop(TIERS.lodge), deck)
  // the black railing of the walk before the seats under the roof
  rail(bag, [SUPER[0], deck, z(DECK + 0.08)], [TUNNEL[0], deck, z(DECK + 0.08)])
  rail(bag, [TUNNEL[1], deck, z(DECK + 0.08)], [SUPER[1], deck, z(DECK + 0.08)])
}

function setBack(bag: Bag) {
  across(bag, DEEP, INNER[0], INNER[1], SET, 0, UNDER)
  const top = tierTop(TIERS.superLodge)
  bag.flat(PAVING, [[INNER[0], z(SET - 0.5)], [INNER[1], z(SET - 0.5)], [INNER[1], z(SET)], [INNER[0], z(SET)]], top)
  for (const x of [-8.7, -7, 7.8, 9.5]) pane(bag, x, 9.2, SET, 1.3, 1.25, 2)
  for (const x of [-3, 0.4, 3.8]) pane(bag, x, 7.9, SET, 2.6, 0.8, 2)
  // the balcony parapet with the centenary sign
  const front = SET - 0.65
  bag.box(TRIM, [MIDDLE, 8.55, z(SET - 0.32)], 10.4, 0.14, 0.65)
  bag.box(TRIM, [MIDDLE, 9.15, z(front + 0.06)], 10.1, 1.12, 0.1)
  bag.quad('sign', [MIDDLE - 4.9, 8.68, z(front - 0.02)], [MIDDLE + 4.9, 8.68, z(front - 0.02)], [MIDDLE + 4.9, 9.63, z(front - 0.02)], [MIDDLE - 4.9, 9.63, z(front - 0.02)], mainUv('house'))
}

/** two storeys of tall windows between pillars, with the entrances, on the forecourt 1 m up */
function street(bag: Bag) {
  const [x0, x1] = OUTER
  across(bag, PINK, x0, x1, BACK, 0, UNDER)
  const n = 11
  const bay = (x1 - x0 - 4) / n
  for (let i = 0; i <= n; i++) bag.box(PINK, [x0 + 2 + bay * i, (1 + UNDER) / 2, z(BACK + 0.2)], 0.45, UNDER - 1, 0.45)
  for (let i = 0; i < n; i++) {
    const x = x0 + 2 + bay * (i + 0.5)
    pane(bag, x, 8.3, BACK, bay - 0.8, 3.6, 2, -1)
    bag.box(TRIM, [x, 8.9, z(BACK + 0.13)], bay - 0.8, 0.08, 0.04)
    if (Math.abs(i - (n - 1) / 2) > 1) pane(bag, x, 3.4, BACK, bay - 0.8, 2.2, 2, -1)
    else pane(bag, x, 2.35, BACK, bay - 0.7, 2.6, 2, -1)
  }
  bag.box(TRIM, [(x0 + x1) / 2, 4.15, z(BACK + 0.8)], bay * 3 + 0.4, 0.22, 1.6)
  bag.box(TRIM, [(x0 + x1) / 2, 5.6, z(BACK + 0.12)], x1 - x0, 0.3, 0.2)
}

export function buildHouse(bag: Bag) {
  roof(bag)
  wings(bag)
  setBack(bag)
  street(bag)
}
