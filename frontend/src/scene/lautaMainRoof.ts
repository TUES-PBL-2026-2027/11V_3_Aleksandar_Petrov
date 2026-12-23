import { LONG_ENTRANCES, LONG_HALF, MAIN_CENTRE, ROOF } from '../demo/lauta'
import { type MainBag, sheet } from './lautaMainKit'
import { axes, buildColumn, buildEnd, buildEntrance, buildLamp, buildRoof } from './lautaParts'
import type { Kit } from './standKit'

// a hair wider than the joint, so its ends never share a plane with the wing roofs
const HALF = MAIN_CENTRE.half + 0.12
/** the raised middle roof: further forward than the wings, with a deep ribbed front edge */
const MID = { front: 3, low: 18, under: 18.25, high: 20.8, rear: 18.95 }
// lamps along the middle edge, six of them closer together over halfway
const MID_LAMPS = [...[1.2, 2.5, 3.8], ...Array.from({ length: 13 }, (_, i) => 5.9 + i * 2.35)].flatMap((x) => [-x, x])
const WING_LAMPS = Array.from({ length: 7 }, (_, i) => 39.3 + i * 2.85)

function middleRoof(k: Kit, { bag, parts, shared }: MainBag) {
  const { front, low, under, high, rear } = MID
  const { back } = ROOF
  parts.mesh.roofTop.push(
    sheet(k, -HALF, HALF, [low, front], [high, front]),
    sheet(k, -HALF, HALF, [low, back], [rear, back]),
    k.quad([[-HALF, high, front], [HALF, high, front], [HALF, rear, back], [-HALF, rear, back]]),
  )
  parts.mesh.roofUnder.push(k.quad([[-HALF, under, front + 0.04], [HALF, under, front + 0.04], [HALF, under, back - 0.04], [-HALF, under, back - 0.04]]))
  shared('white', 0, high, front, 2 * HALF + 0.1, 0.07, 0.1)
  shared('white', 0, low, front, 2 * HALF + 0.1, 0.07, 0.1)
  // the slanted closed ends, with the edge beam under each
  for (const along of [-HALF, HALF - 0.12]) parts.mesh.roofTop.push(k.prism([[front + 0.01, low], [back - 0.01, low], [back - 0.01, rear], [front + 0.01, high]], along, 0.12))
  for (const side of [-1, 1]) parts.box.white.push(k.beam([side * HALF, low, front], [side * HALF, low, 17], 0.22, 0.2))
  for (const along of [...axes(18).filter((a) => Math.abs(a) < HALF - 1), -HALF + 0.3, HALF - 0.3]) {
    parts.box.steel.push(k.beam([along, under - 0.22, front + 0.15], [along, under - 0.22, 23], 0.22, 0.45))
  }
  for (let at = front + 2; at < 23; at += 2.6) shared('steel', 0, under - 0.08, at, 2 * HALF - 0.4, 0.14, 0.1)
  // the closing strip between the boxes and the underside
  bag.black.push(k.quad([[-HALF + 0.2, low - 0.05, 17.2], [HALF - 0.2, low - 0.05, 17.2], [HALF - 0.2, under, 17.2], [-HALF + 0.2, under, 17.2]]))

  const lamp = high + 0.5
  for (const along of MID_LAMPS) {
    shared('lampBody', along, high + 0.18, front + 0.17, 0.1, 0.36, 0.1)
    buildLamp(k, parts, along, lamp, front + 0.03)
  }
}

/** the whole roof, and what the main stand shares with the other three */
export function buildShared(k: Kit, main: MainBag) {
  middleRoof(k, main)
  for (const side of [-1, 1]) {
    const columns = axes(18).filter((a) => a * side > MAIN_CENTRE.half)
    const [from, to] = [MAIN_CENTRE.half * side, 58.2 * side].sort((a, b) => a - b)
    buildRoof(k, main.parts, { from, to, columns, lamps: WING_LAMPS.map((x) => x * side) })
  }
  for (const along of axes(18)) buildColumn(k, main.parts, along)
  for (const along of LONG_ENTRANCES) buildEntrance(k, main.parts, along)
  for (const side of [1, -1] as const) buildEnd(k, main.parts, side * LONG_HALF, side)
}
