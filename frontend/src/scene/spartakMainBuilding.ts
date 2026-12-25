import { MAIN } from '../demo/spartakVarna'
import { fence, type Bag } from './spartakMainKit'

/** metres: the ground floor box, the set back upper floor and the lift tower behind them */
export const GROUND = { x0: -14.6, x1: 16, back: -68.6, front: -56.5, top: 6.1 }
export const UPPER = { x0: -14.5, x1: 15.1, back: -62.4, front: -55.9, floor: 4.6, roof: 8.65, top: 9 }
const LIFT = { x0: 1.9, x1: 4.5, back: -69.5, front: -66.5, top: 9.3 }
const PARK = 2
const FOOT = -0.2
/** teal wall under the glazing, glass, teal beam */
const GLASS = { from: 3.56, sill: 5.6, head: 8.1, beam: 8.55 }

/** width / height of the placards' picture */
const PLACARD = 400 / 110

function groundFloor(bag: Bag) {
  const { x0, x1, back, front, top } = GROUND
  // lower under the lounge, whose floor is below the roof of this block
  const [inner, under] = [UPPER.back + 1.6, 4.85]
  bag.span('stucco', x0, x1, FOOT, top, back, inner)
  bag.span('stucco', x0, x1, FOOT, under, inner, front)
  for (const [a, b] of [[x0, UPPER.x0], [UPPER.x1, x1]]) bag.span('stucco', a, b, under, top, inner, front)
  bag.span('pale', x0 - 0.03, x1 + 0.03, FOOT, PARK + 0.7, back - 0.03, front - 0.3)
  bag.span('dark', x0 + 0.2, x1 - 0.2, top, top + 0.03, back + 0.2, UPPER.back)
  for (const [a, b, c, d] of [[x0, x1, back, back + 0.15], [x0, x0 + 0.15, back, front], [x1 - 0.15, x1, back, front]]) bag.span('stucco', a, b, top, top + 0.22, c, d)
  // three dark placards on the wing beside the lift, scaled from the rear photo
  for (const [x, w] of [[5.8, 2.7], [9.6, 1.8], [13.1, 2.9]]) {
    bag.card('rearSigns', [x, 4.25, back - 0.08], w, w / PLACARD, Math.PI)
  }
  for (const x of [5.8, 9.6, 13.1]) {
    bag.span('frame', x - 0.8, x + 0.8, 3.75, 4.85, back - 0.05, back)
    for (const side of [-1, 1]) bag.span('window', x + side * 0.39 - 0.33, x + side * 0.39 + 0.33, 3.85, 4.75, back - 0.07, back - 0.05)
  }
}

/** the glazed lobby on the -x half next to the lift, under a wide pale blue canopy */
function entrance(bag: Bag) {
  const [x0, x1, z] = [-6.2, 1.45, GROUND.back]
  bag.span('window', x0, x1, PARK, 5.2, z - 0.05, z)
  for (let i = 0; i <= 7; i++) bag.span('frame', x0 + i * (x1 - x0) / 7 - 0.045, x0 + i * (x1 - x0) / 7 + 0.045, PARK, 5.2, z - 0.09, z - 0.05)
  for (const y of [PARK + 0.05, PARK + 0.75, 4.25, 5.17]) bag.span('frame', x0, x1, y - 0.04, y + 0.04, z - 0.1, z - 0.05)
  bag.span('pale', x1, LIFT.x0, FOOT, 5.2, z - 0.12, z)
  bag.span('pale', -9, LIFT.x0, 5.2, 6.05, z - 1, z)
  bag.span('frame', -9, LIFT.x0, 6.05, 6.11, z - 1.05, z)
  // the crest on the two door leaves
  const step = (x1 - x0) / 7
  for (const k of [3, 4]) bag.card('crest', [x0 + (k + 0.5) * step, 3.5, z - 0.12], 0.75, 0.85, Math.PI)
}

function liftTower(bag: Bag) {
  const { x0, x1, back, front, top } = LIFT
  bag.span('stucco', x0, x1, PARK, top, back, front)
  bag.span('frame', x0 - 0.04, x1 + 0.04, top, top + 0.08, back - 0.04, front + 0.04)
  // joints between the cladding panels
  for (let y = PARK + 1.45; y < top; y += 1.45) bag.span('beam', x0 - 0.008, x1 + 0.008, y, y + 0.025, back - 0.008, front + 0.008)
  bag.span('frame', 2.55, 3.75, 2.7, 4.85, back - 0.05, back)
  bag.span('pale', 2.65, 3.65, 2.7, 4.75, back - 0.07, back - 0.05)
  // the curved canopy over the door
  const arc: [z: number, y: number][] = [[back, 5.35], [back - 0.35, 5.32], [back - 0.65, 5.2], [back - 0.9, 4.98]]
  arc.slice(1).forEach(([z, y], i) => bag.quad('frame', [[x0 + 0.1, y, z], [x0 + 0.1, arc[i][1], arc[i][0]], [x1 - 0.1, arc[i][1], arc[i][0]], [x1 - 0.1, y, z]]))
  for (const x of [x0 + 0.15, x1 - 0.15]) bag.beam('frame', [x, 4.75, back], [x, 5.1, back - 0.75], 0.05)
  // the landing, its steps towards -x and the ramp towards +x
  const [z0, z1] = [back - 1.6, back]
  bag.span('pale', x0, 5.4, FOOT, 2.7, z0, z1)
  for (let i = 0; i < 4; i++) bag.span('paving', x0 - 0.32 * (i + 1), x0 - 0.32 * i, FOOT, 2.7 - 0.175 * (i + 1), z0, z1)
  bag.quad('pale', [[11.4, PARK, z0], [5.4, PARK, z0], [5.4, 2.7, z0], [11.4, PARK + 0.02, z0]])
  bag.quad('paving', [[11.4, PARK + 0.02, z0], [5.4, 2.7, z0], [5.4, 2.7, z1], [11.4, PARK + 0.02, z1]])
  fence(bag, 'frame', [[11.4, PARK, z0], [5.4, 2.7, z0], [x0, 2.7, z0], [x0 - 1.28, PARK, z0]], 1, 0)
  fence(bag, 'frame', [[x0 - 1.28, PARK, z1 - 0.1], [x0, 2.7, z1 - 0.1]], 1, 0)
  fence(bag, 'frame', [[11.4, PARK, z1 - 0.1], [5.4, 2.7, z1 - 0.1]], 1, 0)
}

/** the open gallery at the back, the flat roof with its plant and the two end walls */
function upperFloor(bag: Bag) {
  const { x0, x1, back, front, floor, roof, top } = UPPER
  const deck = GROUND.top
  bag.span('stucco', x0, x1, floor, roof - 0.17, back + 1.6, -59.3)
  for (let x = x0 + 2.6; x < x1 - 1; x += 3.8) {
    bag.span('window', x - 0.55, x + 0.55, deck, roof - 0.65, back + 1.56, back + 1.6)
    bag.span('frame', x - 0.62, x + 0.62, roof - 0.65, roof - 0.57, back + 1.54, back + 1.6)
  }
  bag.span('stucco', x0, x1, deck, 7.4, back, back + 0.18)
  bag.span('pale', x0 - 0.04, x1 + 0.04, 7.4, 7.5, back - 0.04, back + 0.22)
  for (let i = 0; i <= 7; i++) {
    const x = x0 + 0.2 + i * (x1 - x0 - 0.4) / 7
    bag.span('pale', x - 0.2, x + 0.2, deck, roof - 0.05, back - 0.02, back + 0.38)
  }
  bag.span('pale', x0 - 0.05, x1 + 0.05, roof - 0.1, top, back - 0.1, back + 0.3)
  bag.span('dark', x0 + 0.31, x1 - 0.31, roof - 0.15, roof, back + 0.3, front - 0.22)
  for (const x of [x0, x1 - 0.3]) {
    bag.span('stucco', x, x + 0.3, floor - 1.2, roof, back + 0.3, front)
    bag.span('pale', x - 0.02, x + 0.32, roof, top, back + 0.3, front - 0.02)
  }
  // the blue corner of each end wall, towards the pitch
  for (const x of [x0 - 0.02, x1 - 0.06]) bag.span('pale', x, x + 0.08, GLASS.from, roof, front - 0.75, front - 0.15)
  for (const x of [11.2, 8.6, -1.5, -6, -12]) {
    bag.span('frame', x - 0.45, x + 0.45, roof + 0.1, roof + 0.75, back + 1.2, back + 1.6)
    bag.span('beam', x - 0.3, x + 0.3, roof + 0.2, roof + 0.65, back + 1.18, back + 1.2)
    bag.span('beam', x - 0.35, x + 0.35, roof, roof + 0.1, back + 1.2, back + 1.6)
  }
  // a ladder from the gallery floor to the flat roof
  for (const x of [12.3, 12.75]) bag.beam('frame', [x, deck, back - 0.16], [x, top + 0.9, back - 0.16], 0.05)
  for (let y = deck + 0.3; y < top + 0.9; y += 0.3) bag.span('frame', 12.3, 12.75, y, y + 0.03, back - 0.18, back - 0.14)
}

/** the glazed lounge over the officials' terrace, a real dim room behind the glass */
function lounge(bag: Bag) {
  const { x0, x1, front } = UPPER
  const { from, sill, head, beam } = GLASS
  const [a, b] = [x0 + 0.3, x1 - 0.3]
  // the walkway behind the last step
  bag.span('paving', MAIN.vipLeft, MAIN.vipRight, from - 0.3, from, front, -55.05)
  bag.span('teal', x0, x1, from, sill, front - 0.15, front)
  bag.span('teal', x0, x1, head, beam, front - 0.2, front + 0.05)
  bag.span('stucco', x0, x1, beam, UPPER.roof, front - 0.2, front - 0.05)
  bag.span('inside', a, b, sill - 0.7, sill - 0.6, -59.3, front - 0.15)
  bag.span('inside', a, b, sill - 1, head, -59.32, -59.24)
  bag.span('inside', a, b, head, head + 0.12, -59.3, front - 0.2)
  for (let x = a + 1.4; x < b - 0.5; x += 2.45) {
    for (const z of [-58.3, -56.9]) bag.span('lamp', x - 0.3, x + 0.3, head - 0.025, head, z - 0.3, z + 0.3)
  }
  // desks, screens and inner columns show the room has depth
  for (let x = a + 2; x < b - 2; x += 3.7) {
    bag.span('dark', x - 0.9, x + 0.9, sill - 0.55, sill + 0.15, -58.9, -58.3)
    bag.span('window', x - 0.4, x + 0.4, sill + 0.3, sill + 0.85, -59.22, -59.18)
    bag.span('inside', x + 1.6, x + 1.95, sill - 0.6, head, -58.2, -57.85)
  }
  const middle = (MAIN.tunnel[0] + MAIN.tunnel[1]) / 2
  bag.span('glass', a, b, sill, head, front - 0.02, front)
  for (let x = a; x <= b + 0.01; x += (b - a) / 8) {
    if (Math.abs(x - middle) > 1.4) bag.span('frame', x - 0.06, x + 0.06, sill, head, front - 0.08, front + 0.01)
  }
  bag.span('frame', a, b, sill, sill + 0.07, front - 0.08, front + 0.01)
  for (let i = 0; i <= 4; i++) bag.span('frame', middle - 1.23 + i * 0.6, middle - 1.17 + i * 0.6, sill, head, front - 0.06, front + 0.04)
  for (const y of [sill + 0.05, head - 0.6, head - 0.05]) bag.span('frame', middle - 1.23, middle + 1.23, y - 0.035, y + 0.035, front - 0.05, front + 0.045)
}

export function buildBuilding(bag: Bag) {
  groundFloor(bag)
  entrance(bag)
  liftTower(bag)
  upperFloor(bag)
  lounge(bag)
}
