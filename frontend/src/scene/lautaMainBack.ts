import { Vector2 } from 'three'
import { LONG_HALF, MAIN_CENTRE, ROOF, stand } from '../demo/lauta'
import { rng } from '../rng'
import { BOXES } from './lautaMainBoxes'
import { type MainBag, sheet } from './lautaMainKit'
import { BAND, columnAt, GROUND, rake, rowDepth, TOP_BACK, wallQuad } from './lautaParts'
import { bandFace } from './lautaStandsStreet'
import type { Kit } from './standKit'

const HALF = MAIN_CENTRE.half
const OUT = LONG_HALF + 0.3
/** the floor behind the entrances and the recessed glass front of the ground floor, as on the other stands */
const FLOOR = stand.h0 + stand.portal!.row * stand.rise
const SHOPS = 18.3

/** the floor behind the entrances and the underside of the rows over it */
function inside(k: Kit, { parts, shared }: MainBag) {
  shared('grey', 0, (BAND.low + FLOOR - 0.02) / 2, (16.02 + 23.15) / 2, 2 * LONG_HALF - 0.3, FLOOR - 0.02 - BAND.low, 7.13)
  const from = (stand.portal!.row + stand.portal!.rows) * rowDepth
  const under = (along0: number, along1: number, to: number) => parts.mesh.wall.push(k.quad(
    [[along0, rake(from) - 0.8, from], [along1, rake(from) - 0.8, from], [along1, rake(to) - 0.8, to], [along0, rake(to) - 0.8, to]],
  ))
  under(-HALF + 0.3, HALF - 0.3, 20 * rowDepth)
  under(-LONG_HALF + 0.04, -HALF - 0.3, TOP_BACK + 0.1)
  under(HALF + 0.3, LONG_HALF - 0.04, TOP_BACK + 0.1)
}

/** four storeys behind the middle, open wings under the plain band, and the main entrance */
export function buildBack(k: Kit, main: MainBag) {
  const { bag, box, shared, parts } = main
  const rand = rng(46)
  inside(k, main)

  const [low, high] = BAND.face
  parts.mesh.band.push(sheet(k, -OUT, OUT, [BAND.low, low], [BAND.high, high]))
  for (const x of [-OUT, OUT]) {
    parts.mesh.band.push(k.quad(
      [[x, BAND.low, columnAt('back', BAND.low) - 0.1], [x, BAND.low, low], [x, BAND.high, high], [x, BAND.high, columnAt('back', BAND.high) - 0.1]],
      [new Vector2(0, BAND.low), new Vector2(2, BAND.low), new Vector2(2, BAND.high), new Vector2(0, BAND.high)],
    ))
  }
  shared('steel', 0, BAND.low, low - 0.03, 2 * OUT, 0.1, 0.12)
  shared('steel', 0, BAND.high, high - 0.03, 2 * OUT, 0.1, 0.12)
  parts.mesh.wall.push(sheet(k, -HALF, HALF, [BAND.high, BOXES.rear], [BOXES.top, BOXES.rear]))
  shared('grey', 0, BAND.high, (BOXES.rear + high) / 2, 2 * HALF, 0.3, high - BOXES.rear)

  /** a window on a face that leans out, `back(y)` behind the parapet */
  const window = (along: number, y: number, w: number, h: number, back: (y: number) => number) => {
    const [a, b, y0, y1] = [along - w / 2, along + w / 2, y - h / 2, y + h / 2]
    const pane = sheet(k, a, b, [y0, back(y0) + 0.03], [y1, back(y1) + 0.03])
    if (rand() < 0.3) parts.mesh.lit.push(pane)
    else bag.dark.push(pane)
    for (const x of [a, along, b]) parts.box.steel.push(k.beam([x, y0, back(y0) + 0.06], [x, y1, back(y1) + 0.06], 0.07))
    for (const at of [y0, y1]) shared('steel', along, at, back(at) + 0.06, w + 0.07, 0.07, 0.07)
  }
  for (let bay = -5; bay <= 5; bay++) {
    for (const side of [-1.6, 1.6]) {
      const along = bay * ROOF.bay + side
      if (Math.abs(along) > HALF - 1.2) continue
      for (const y of [4.7, 7.3, 9.9]) if (bay !== 0 || y < 5) window(along, y, 2.2, 1.3, bandFace)
      for (const y of [12.9, 15.7]) window(along, y, 2.2, 1.3, () => BOXES.rear)
    }
  }

  // the recessed ground floor of the middle: glass between mullions, a shop here and there lit
  const panes = 22
  const width = (2 * HALF) / panes
  for (let i = 0; i <= panes; i++) shared('steel', -HALF + i * width, (BAND.low + GROUND) / 2, SHOPS, 0.12, BAND.low - GROUND, 0.14)
  for (let i = 0; i < panes; i++) {
    const a = -HALF + i * width
    const entrance = i >= 9 && i <= 12
    if (entrance || (i * 7) % 11 < 3) parts.mesh.lit.push(wallQuad(k, [a + 0.06, SHOPS], [a + width - 0.06, SHOPS], 0, BAND.low))
    else shared('window', a + width / 2, (BAND.low + GROUND) / 2, SHOPS - 0.02, width - 0.12, BAND.low - GROUND, 0.06)
  }
  shared('grey', 0, GROUND / 2, SHOPS, 2 * HALF, -GROUND, 0.2)

  // the main entrance: a canopy on two posts, and the crest on the band over it
  box('concrete', 0, 3.3, 24.7, 11, 0.3, 3)
  for (const side of [-1, 1]) shared('steel', side * 5.1, (3.15 + GROUND) / 2, 25.9, 0.18, 3.15 - GROUND, 0.18)
  // read from outside, so the picture runs towards the low end of the stand
  const [y0, y1] = [5.4, 10.6]
  bag.crest.push(k.quad(
    [[2.6, y0, bandFace(y0) + 0.08], [-2.6, y0, bandFace(y0) + 0.08], [-2.6, y1, bandFace(y1) + 0.08], [2.6, y1, bandFace(y1) + 0.08]],
    [new Vector2(0, 0), new Vector2(1, 0), new Vector2(1, 1), new Vector2(0, 1)],
  ))
}
