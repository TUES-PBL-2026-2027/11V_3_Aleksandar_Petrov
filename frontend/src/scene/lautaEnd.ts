import { type Parts, GROUND, TOP_BACK, columnAt, fencing, rake, rowDepth, rows, wallQuad } from './lautaBase'
import type { Kit } from './standKit'

/** the dark beam down an end: how far its flat top stands over the rake and its teeth under it */
const BEAM = { over: 0.4, under: 0.95, wide: 0.22 }
const BALCONY = { from: 10, to: 18.6, low: 2.9, high: 4.1, out: 2.2 }
const DOOR = { from: 11.2, to: 15 }

/** the stepped dark beam and railing closing an end of a stand, the slabs, walls and balcony under it */
export function buildEnd(k: Kit, p: Parts, along: number, side: 1 | -1) {
  const x = (out: number) => along + side * out
  /** a side-view shape lying between `a` and `b` metres out of the end */
  const slab = (list: 'column' | 'wall' | 'beam', outline: [number, number][], a: number, b: number) =>
    p.mesh[list].push(k.prism(outline, Math.min(x(a), x(b)), b - a))
  const box = (list: keyof Parts['box'], out: [number, number], y: [number, number], back: [number, number]) =>
    p.box[list].push(k.box(x((out[0] + out[1]) / 2), (y[0] + y[1]) / 2, (back[0] + back[1]) / 2, out[1] - out[0], y[1] - y[0], back[1] - back[0]))

  const top = (back: number) => rake(back) + BEAM.over
  const teeth = Array.from({ length: rows - 1 }, (_, i) => rows - 1 - i).flatMap((r): [number, number][] => [
    [r * rowDepth, rake((r + 1) * rowDepth) - BEAM.under],
    [r * rowDepth, rake(r * rowDepth) - BEAM.under],
  ])
  const back = TOP_BACK + 0.2
  slab('beam', [[-0.1, top(-0.1)], [back, top(back)], [back, rake(TOP_BACK) - BEAM.under], [TOP_BACK, rake(TOP_BACK) - BEAM.under], ...teeth, [-0.1, rake(rowDepth) - BEAM.under]], 0.03, 0.03 + BEAM.wide)

  // handrail along the top of the beam
  const rail = (at: number, up: number): [number, number, number] => [x(0.14), top(at) + up, at]
  p.box.rail.push(k.beam(rail(1.2, 1), rail(TOP_BACK, 1), 0.07))
  p.box.rail.push(k.beam(rail(1.2, 0.5), rail(TOP_BACK, 0.5), 0.04))
  for (let at = 1.2; at < TOP_BACK; at += 1.9) p.box.rail.push(k.beam(rail(at, -0.05), rail(at, 1), 0.06))

  // the light concrete face from the ground up to the beam, as far back as the column
  slab('column', [[0.2, GROUND], [columnAt('front', GROUND) + 0.1, GROUND], [columnAt('front', 13) + 0.1, 13], [TOP_BACK - 0.1, 13], [0.2, 0.3]], -0.14, 0.02)

  // the triangular opening with a slab across it
  slab('wall', [[13.7, 7.4], [columnAt('front', 7.4), 7.4], [columnAt('front', 11.7), 11.7]], 0.03, 0.05)
  box('grey', [0.02, 0.2], [9.1, 9.45], [16.5, columnAt('front', 9.4) + 0.1])
  box('grey', [0.02, 0.24], [6.95, 7.4], [12.9, columnAt('front', 7.2) + 0.1])

  // dark walls under the low end of the beam, with a door
  slab('wall', [[2.6, GROUND], [9.8, GROUND], [9.8, 3.1], [6.6, 3.1], [2.6, 0.75]], 0.02, 0.05)
  box('window', [0.04, 0.08], [GROUND, 1.55], [5.3, 6.5])
  slab('wall', [[10.2, GROUND], [columnAt('front', GROUND), GROUND], [columnAt('front', 2.9), 2.9], [10.2, 2.9]], 0.02, 0.05)
  slab('wall', [[10.4, 4.15], [columnAt('front', 4.15), 4.15], [columnAt('front', 6.9), 6.9], [10.4, 6.9]], 0.02, 0.05)
  for (const at of [13, 16.4]) box('window', [0.05, 0.08], [5.3, 6.2], [at, at + 0.9])
  box('window', [0.05, 0.09], [BALCONY.low, 5.3], [11, 12.3])

  // the white ribbed balcony with a green floor
  const { from, to, low, high, out } = BALCONY
  box('grey', [0.02, out - 0.02], [low, low + 0.18], [from + 0.02, to - 0.02])
  box('green', [0.06, out - 0.1], [low + 0.18, low + 0.2], [from + 0.1, to - 0.1])
  p.mesh.roofTop.push(wallQuad(k, [x(out), from], [x(out), to], low - 0.02, high))
  box('white', [out - 0.09, out + 0.03], [high, high + 0.08], [from - 0.04, to + 0.04])
  for (const at of [from, to]) {
    p.mesh.roofTop.push(wallQuad(k, [x(0.04), at], [x(out), at], low - 0.02, high))
    box('white', [0.04, out - 0.09], [high, high + 0.076], [at - 0.05, at + 0.05])
  }

  // the entrance under it: red floor and a few steps up into the stand
  box('red', [0.05, out], [GROUND, GROUND + 0.04], [DOOR.from, DOOR.to])
  box('window', [0.05, 0.07], [GROUND, 2.6], [DOOR.from, DOOR.to])
  for (let i = 0; i < 6; i++) box('grey', [0.07, 1.8 - i * 0.28], [GROUND + i * 0.17, GROUND + (i + 1) * 0.17], [DOOR.from + 0.5, DOOR.to - 0.5])
  fencing(k, p, [x(1.75), GROUND, DOOR.from + 0.45], [x(0.15), GROUND + 1.02, DOOR.from + 0.45], 0.9)
}
