import { fence, type Bag, type V } from './spartakMainKit'

/** metres: the two camera towers behind the wings, their stairs coming down towards the building */
const TOWERS = [{ x: -33, to: 1 }, { x: 35.5, to: -1 }]
const Z = -57
const HALF = 1.2
const PLATFORM = 15.9
const ROOF = PLATFORM + 1.8
const DECK = 4.9
const FOOT = -0.6
const LEVELS = [DECK, 7.1, 10.1, 13.1, PLATFORM]
const STAIR = { run: 8.5, width: 1, step: 0.24 }
const FRAME = 8

function tower(bag: Bag, x: number, to: number) {
  const corners: [number, number][] = [[x - HALF, Z - HALF], [x + HALF, Z - HALF], [x + HALF, Z + HALF], [x - HALF, Z + HALF]]
  for (const [cx, cz] of corners) {
    bag.beam('blue', [cx, FOOT, cz], [cx, ROOF, cz], 0.14)
    bag.span('blue', cx - 0.2, cx + 0.2, DECK, DECK + 0.08, cz - 0.2, cz + 0.2)
  }
  // a ring at every level with alternating diagonal braces
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % 4]
    for (const y of LEVELS) bag.beam('blue', [ax, y, az], [bx, y, bz], 0.09)
    LEVELS.slice(1).forEach((y, k) => {
      const [lo, hi] = (k + i) % 2 ? [LEVELS[k], y] : [y, LEVELS[k]]
      bag.beam('blue', [ax, lo, az], [bx, hi, bz], 0.06)
    })
    bag.beam('blue', [ax, ROOF, az], [bx, ROOF, bz], 0.1)
  })
  const h = HALF + 0.15
  bag.span('blue', x - h, x + h, PLATFORM, PLATFORM + 0.1, Z - h, Z + h)
  const y = PLATFORM + 0.1
  const near = x + to * h
  const far = x - to * h
  // open where the stair arrives
  fence(bag, 'blue', [[near, y, Z + STAIR.width / 2], [near, y, Z + h], [far, y, Z + h], [far, y, Z - h], [near, y, Z - h], [near, y, Z - STAIR.width / 2]], 1.1, 0.2)
  // the thin roof frame with its mesh cover
  for (const k of [-0.4, 0.4]) bag.beam('blue', [x + k, ROOF, Z - h], [x + k, ROOF, Z + h], 0.06)
  bag.quad('mesh', [[x - h, ROOF + 0.05, Z + h], [x + h, ROOF + 0.05, Z + h], [x + h, ROOF + 0.05, Z - h], [x - h, ROOF + 0.05, Z - h]])
  stair(bag, x + to * h, to)
}

function stair(bag: Bag, from: number, to: number) {
  const end = from + to * STAIR.run
  const top = PLATFORM + 0.1
  const at = (t: number, dz = 0, up = 0): V => [from + (end - from) * t, top + (DECK - top) * t + up, Z + dz]
  const w = STAIR.width / 2
  for (const dz of [-w, w]) {
    bag.beam('blue', at(0, dz), at(1, dz), 0.07, 0.24)
    bag.beam('blue', at(0, dz, 1.05), at(1, dz, 1.05), 0.06)
    bag.beam('blue', at(0, dz, 0.55), at(1, dz, 0.55), 0.04)
    for (let i = 0; i <= 9; i++) bag.beam('blue', at(i / 9, dz), at(i / 9, dz, 1.05), 0.05)
  }
  const steps = Math.round((top - DECK) / STAIR.step)
  for (let i = 1; i < steps; i++) {
    const [x, y] = at(i / steps)
    bag.span('blue', x - 0.14, x + 0.14, y - 0.02, y + 0.02, Z - w, Z + w)
  }
  // extra legs under the stair, tied back to the tower by a lower frame
  const legs = [0.35, 0.69].map((t) => at(t))
  for (const [x, y] of legs) {
    for (const dz of [-w, w]) bag.beam('blue', [x, FOOT, Z + dz], [x, y - 0.1, Z + dz], 0.11)
    const brace = Math.min(FRAME, y - 0.1)
    bag.beam('blue', [x, brace, Z - w], [x, brace, Z + w], 0.08)
  }
  for (const dz of [-w, w]) {
    bag.beam('blue', [from, FRAME, Z + dz], [legs[1][0], FRAME, Z + dz], 0.09)
    bag.beam('blue', [from, DECK + 0.3, Z + dz], [legs[0][0], FRAME, Z + dz], 0.06)
  }
}

export function buildTowers(bag: Bag) {
  for (const { x, to } of TOWERS) tower(bag, x, to)
}
