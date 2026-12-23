import { band, type Row } from './band'
import { fence, type Bag, type V } from './spartakMainKit'

const ROOF = { x0: -14.6, x1: 15.7, back: -56.6, front: -47.2, low: 8.6, high: 9 }
/** the white pylons behind the roof, +x first */
const PYLONS = [15.4, 9.6, 3.8, -2, -7.8, -13.6]
const PYLON = { w: 0.6, d: 0.9, top: 12.7, tube: 12.3, rodTo: -52.7 }

/** the height of the sheet at depth z */
const roofY = (z: number) => ROOF.low + (ROOF.high - ROOF.low) * (z - ROOF.back) / (ROOF.front - ROOF.back)

export function buildRoof(bag: Bag) {
  const { x0, x1, back, front, low, high } = ROOF
  const sheet = (drop: number) => band(([[front, high], [back, low]] as const).map(([z, y]): Row => ({ paths: [[[x0, z], [x1, z]]], y: y - drop })))
  bag.add('roofTop', sheet(0))
  bag.add('roofUnder', sheet(0.05))
  // grey steel under the sheet: rafters front to back, purlins across
  for (let i = 0; i <= 10; i++) {
    const x = x0 + 0.15 + i * (x1 - x0 - 0.3) / 10
    bag.beam('beam', [x, low - 0.22, back + 0.3], [x, high - 0.22, front - 0.15], 0.14, 0.26)
  }
  for (let z = back + 1.6; z < front; z += 2.1) bag.span('beam', x0, x1, roofY(z) - 0.13, roofY(z) - 0.06, z - 0.05, z + 0.05)
  for (const x of [x0, x1]) bag.beam('teal', [x, low - 0.12, back], [x, high - 0.12, front], 0.08, 0.3)
  bag.span('teal', x0 - 0.04, x1 + 0.04, high - 0.47, high + 0.03, front - 0.06, front + 0.04)
  bag.card('fascia', [(x0 + x1) / 2, high - 0.22, front + 0.05], x1 - x0, 0.5)
  pylons(bag)
  crestBoard(bag)
  cameraCage(bag)
}

function pylons(bag: Bag) {
  const { w, d, top, tube, rodTo } = PYLON
  const z = ROOF.back
  for (const x of PYLONS) {
    bag.span('stucco', x - w / 2, x + w / 2, -0.2, top, z - d / 2, z + d / 2)
    bag.span('frame', x - w / 2 - 0.03, x + w / 2 + 0.03, top, top + 0.07, z - d / 2 - 0.03, z + d / 2 + 0.03)
    const head: V = [x, tube, z + d / 2]
    const foot: V = [x, roofY(rodTo) + 0.05, rodTo]
    bag.beam('frame', head, foot, 0.1)
    bag.span('beam', x - 0.14, x + 0.14, foot[1] - 0.08, foot[1] + 0.04, rodTo - 0.14, rodTo + 0.14)
  }
  bag.beam('rust', [PYLONS[5], tube, z], [PYLONS[0], tube, z], 0.15)
}

/** between the third and fourth pylon, the crest on both faces */
function crestBoard(bag: Bag) {
  const [x0, x1, y0, y1, z] = [PYLONS[3] + PYLON.w / 2, PYLONS[2] - PYLON.w / 2, ROOF.low + 0.35, PYLON.top - 0.1, ROOF.back]
  bag.span('frame', x0, x1, y0, y1, z - 0.07, z + 0.07)
  const [x, y] = [(x0 + x1) / 2, (y0 + y1) / 2]
  bag.card('crest', [x, y, z + 0.08], 2.7, y1 - y0 - 0.25)
  bag.card('crest', [x, y, z - 0.08], 2.7, y1 - y0 - 0.25, Math.PI)
}

/** the blue camera cage on the front edge */
function cameraCage(bag: Bag) {
  const [x0, x1, z0, z1] = [-0.4, 1.8, -49, -47.3]
  const floor = roofY(z0)
  const top = roofY(z1) + 2.4
  for (const x of [x0, x1]) for (const z of [z0, z1]) bag.beam('blue', [x, floor - 0.1, z], [x, top, z], 0.09)
  bag.span('blue', x0 - 0.15, x1 + 0.15, top, top + 0.09, z0 - 0.15, z1 + 0.15)
  bag.span('blue', x0, x1, roofY(z1) + 0.1, roofY(z1) + 0.18, z0, z1)
  const y = roofY(z1) + 0.15
  fence(bag, 'blue', [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], 1, 0.2)
}
