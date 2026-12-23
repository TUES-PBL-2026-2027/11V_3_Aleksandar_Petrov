import { Vector2 } from 'three'
import { ROOF, stand } from '../demo/lauta'
import { BAND, GROUND, type Parts, TOP_BACK, columnAt, fencing, rake, wallQuad } from './lautaParts'
import { PORCH, type Stand } from './lautaStandsKit'
import type { Kit, Point } from './standKit'

/** the floor behind the entrances, level with their landing */
const FLOOR = stand.h0 + stand.portal!.row * stand.rise
/** the recessed glass front of the ground floor, between the feet of the columns */
const SHOPS = 18.3
export const bandFace = (y: number) => BAND.face[0] + (BAND.face[1] - BAND.face[0]) * (y - BAND.low) / (BAND.high - BAND.low)

/** the hanging dark sheet from `from` to `to`, closed at both ends towards the columns */
function band(k: Kit, p: Parts, from: number, to: number) {
  const [lo, hi] = BAND.face
  const uv = (len: number) => [new Vector2(0, BAND.low), new Vector2(len, BAND.low), new Vector2(len, BAND.high), new Vector2(0, BAND.high)]
  p.mesh.band.push(k.quad([[from, BAND.low, lo], [to, BAND.low, lo], [to, BAND.high, hi], [from, BAND.high, hi]], uv(to - from)))
  for (const x of [from, to]) {
    p.mesh.band.push(k.quad([[x, BAND.low, columnAt('back', BAND.low) - 0.1], [x, BAND.low, lo], [x, BAND.high, hi], [x, BAND.high, columnAt('back', BAND.high) - 0.1]], uv(2)))
  }
  for (const [y, b] of [[BAND.low, lo], [BAND.high, hi]]) p.box.steel.push(k.box((from + to) / 2, y, b - 0.03, to - from, 0.1, 0.12))
}

function groundFloor(k: Kit, p: Parts, from: number, to: number) {
  const n = Math.round((to - from) / (ROOF.bay / 2))
  const w = (to - from) / n
  for (let i = 0; i < n; i++) {
    const a = from + i * w
    // a shop here and there still has its light on
    if ((i * 7) % 11 < 4) p.mesh.lit.push(k.quad(
      [[a + 0.06, GROUND, SHOPS], [a + w - 0.06, GROUND, SHOPS], [a + w - 0.06, BAND.low, SHOPS], [a + 0.06, BAND.low, SHOPS]],
      [new Vector2(a, 0), new Vector2(a + w, 0), new Vector2(a + w, BAND.low - GROUND), new Vector2(a, BAND.low - GROUND)],
    ))
    else p.box.window.push(k.box(a + w / 2, (BAND.low + GROUND) / 2, SHOPS + 0.04, w - 0.12, BAND.low - GROUND, 0.06))
    p.box.steel.push(k.box(a, (BAND.low + GROUND) / 2, SHOPS, 0.12, BAND.low - GROUND, 0.14))
  }
  p.box.steel.push(k.box((from + to) / 2, BAND.low - 0.12, SHOPS - 0.02, to - from, 0.24, 0.16))
  p.box.grey.push(k.box((from + to) / 2, GROUND / 2, SHOPS + 0.04, to - from, -GROUND, 0.1))
}

/** the open entrance of Спортклуб: terrace, double stair, canopy */
function porch(k: Kit, p: Parts) {
  const half = stand.portal!.half
  const edge = 23.3
  // the dark wall of the terrace with its doors, open only where one walks through to the pitch
  for (const side of [-1, 1]) {
    p.box.dark.push(k.box(side * (half + PORCH) / 2, (FLOOR + 10) / 2, 16.08, PORCH - half, 10 - FLOOR, 0.12))
    for (const at of [2.8, 7.4]) p.box.window.push(k.box(side * at, FLOOR + 1.15, 16.18, 1.1, 2.3, 0.05))
  }
  p.box.dark.push(k.box(0, (6.75 + 10) / 2, 16.07, 2 * half, 3.25, 0.1))
  p.box.dark.push(k.box(0, 1, SHOPS, 2 * PORCH, 3.2, 0.12))
  for (const side of [-1, 1]) p.box.window.push(k.box(side * 7, 2.25, SHOPS + 0.09, 5.6, 0.7, 0.05))
  p.box.grey.push(k.box(0, (BAND.low + FLOOR - 0.02) / 2, edge - 0.07, 2 * PORCH, FLOOR - 0.02 - BAND.low, 0.16))
  for (const side of [-1, 1]) fencing(k, p, [side * 2.05, FLOOR - 0.02, edge - 0.05], [side * (PORCH - 0.3), FLOOR - 0.02, edge - 0.05])

  // the middle flight down to a landing, then a flight to each side down to the street
  const mid = { y: 1.2, from: 27.9, to: 29.7, half: 2.4 }
  const steps = 16
  const rise = (FLOOR - mid.y) / steps
  const run = (mid.from - edge) / steps
  const step = (along: number, w: number, top: number, back: number, deep: number) => {
    p.box.dark.push(k.box(along, (top + GROUND) / 2 - 0.035, back, w, top - GROUND - 0.07, deep))
    p.box.grey.push(k.box(along, top - 0.035, back, w, 0.07, deep + 0.03))
  }
  for (let i = 0; i < steps - 1; i++) step(0, 3.9, FLOOR - (i + 1) * rise, edge + (i + 0.5) * run, run)
  step(0, 2 * mid.half, mid.y, (mid.from - run + mid.to) / 2, mid.to - mid.from + run)
  const side = { steps: 10, run: 0.32 }
  const down = (mid.y - GROUND) / side.steps
  for (const s of [-1, 1]) {
    for (let i = 0; i < side.steps - 1; i++) step(s * (mid.half + (i + 0.5) * side.run), side.run, mid.y - (i + 1) * down, (mid.from + mid.to) / 2, mid.to - mid.from)
    const foot = s * (mid.half + side.steps * side.run)
    for (const back of [mid.from + 0.05, mid.to - 0.05]) fencing(k, p, [s * mid.half, mid.y, back], [foot, GROUND, back])
    fencing(k, p, [s * 1.92, FLOOR, edge], [s * 1.92, mid.y, mid.from])
  }
  fencing(k, p, [-mid.half, mid.y, mid.to - 0.05], [mid.half, mid.y, mid.to - 0.05])
  const hand = (up: number): [Point, Point] => [[0, FLOOR + up, edge], [0, mid.y + up, mid.from]]
  p.box.rail.push(k.beam(...hand(0.95), 0.07), k.beam(...hand(0.55), 0.05))
  for (const t of [0, 0.5, 1]) p.box.rail.push(k.box(0, FLOOR + (mid.y - FLOOR) * t + 0.45, edge + (mid.from - edge) * t, 0.06, 1, 0.06))

  // the white ribbed canopy with its dark roof, the upper white fascia, and the posts of the shield
  p.mesh.roofTop.push(wallQuad(k, [-PORCH - 0.3, 23.9], [PORCH + 0.3, 23.9], 6.9, 7.45))
  p.box.steel.push(k.box(0, 7.49, 22.75, 2 * PORCH + 0.64, 0.09, 2.36))
  p.box.grey.push(k.box(0, 6.93, 22.7, 2 * PORCH + 0.5, 0.06, 2.2))
  p.mesh.roofTop.push(wallQuad(k, [-PORCH, 22.89], [PORCH, 22.89], 10.95, 11.45))
  for (const x of [-1.9, 1.9]) p.box.steel.push(k.box(x, 9.3, 23.55, 0.14, 3.6, 0.14), k.box(x, 9, 22.95, 0.1, 0.1, 1.2))
  for (const y of [8.2, 10.4]) p.box.steel.push(k.box(0, y, 23.58, 3.8, 0.1, 0.08))
}

export function buildStreet(k: Kit, p: Parts, { slot, half }: Stand) {
  const out = half + 0.3
  // the floor behind the entrances, and the dark underside of the rows over it
  p.box.grey.push(k.box(0, (BAND.low + FLOOR - 0.02) / 2, (16.02 + 23.15) / 2, 2 * half - 0.3, FLOOR - 0.02 - BAND.low, 7.13))
  const under = (back: number): [number, number] => [rake(back) - 0.8, back]
  const [a, b] = [under((stand.portal!.row + stand.portal!.rows) * stand.rowDepth), under(TOP_BACK + 0.1)]
  p.mesh.wall.push(k.quad([[-half + 0.04, ...a], [half - 0.04, ...a], [half - 0.04, ...b], [-half + 0.04, ...b]]))

  if (slot !== 'S') {
    band(k, p, -out, out)
    groundFloor(k, p, -half + 0.2, half - 0.2)
    return
  }
  for (const side of [-1, 1]) {
    const [x, y] = [side * PORCH, side * out]
    band(k, p, Math.min(x, y), Math.max(x, y))
    groundFloor(k, p, Math.min(x, side * (half - 0.2)), Math.max(x, side * (half - 0.2)))
  }
  porch(k, p)
}
