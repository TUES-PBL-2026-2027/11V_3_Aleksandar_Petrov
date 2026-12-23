import { BOX, mainTerrace, MAIN_STAIRS, ticha } from '../demo/ticha'
import { tierFront } from '../stadium/geometry'
import { type Bag, BACK, main, railing, type V, WALK } from './tichaMainKit'
import { COLUMNS } from './tichaMainRoof'

const TOWERS = [37, -36.9]
const TOWER = { z: -56.5, half: 1.1, deck: 9.6, roof: 12.6 }
/** half a stair and the stairs the back railings run between */
const STAIR_HALF = 0.9

/** behind the top row: white panels under the roof, the commentary cabin, and the railings beside the roof */
function behind(bag: Bag) {
  const z = COLUMNS[0] - 0.22
  // the bays between columns, open ones left as gaps the way the photos show them
  const WIDE = 55 / 9
  for (let i = 0; i < 9; i++) {
    const x = -27.5 + (i + 0.5) * WIDE
    if (x > 0 && x < 6) continue
    bag.box('white', [x, WALK + 0.55, z], WIDE - (i % 3 === 1 ? 2 : 0.25), 1.1, 0.12)
    bag.box('white', [x, WALK + 1.13, z], WIDE - (i % 3 === 1 ? 1.9 : 0.15), 0.07, 0.2)
  }
  // the cabin: a white box with a row of windows towards the pitch
  const cabin = { from: 1, to: 5.2, front: -54.75, deep: 2.1, high: 2.6 }
  const mid = (cabin.from + cabin.to) / 2
  const wide = cabin.to - cabin.from
  bag.box('white', [mid, WALK + cabin.high / 2, cabin.front - cabin.deep / 2], wide, cabin.high, cabin.deep)
  bag.box('white', [mid, WALK + cabin.high + 0.05, cabin.front - cabin.deep / 2], wide + 0.3, 0.1, cabin.deep + 0.3)
  for (let k = 0; k < 4; k++) {
    const x = cabin.from + (k + 0.5) * (wide / 4)
    bag.box('window', [x, WALK + 1.75, cabin.front + 0.02], wide / 4 - 0.16, 1, 0.03)
    bag.box('white', [x, WALK + 1.75, cabin.front + 0.045], 0.05, 1, 0.02)
  }
  for (const [from, to] of [[MAIN_STAIRS[0], MAIN_STAIRS[1]], [MAIN_STAIRS[4], MAIN_STAIRS[5]]]) {
    const line = -(ticha.shape.r0 + BACK + 0.07)
    railing(bag, 'white', [[from + STAIR_HALF, WALK, line], [to - STAIR_HALF, WALK, line]])
  }
}

/** the officials' box: a white parapet in front and side walls stepping up to the top row */
function officials(bag: Bag) {
  // counted from the front wall of the stand: the front of row 7 and the back of the top row
  const front = mainTerrace.d0 + (BOX.firstRow - 1) * mainTerrace.rowDepth - tierFront(mainTerrace)
  const back = BACK - tierFront(mainTerrace)
  const floor = mainTerrace.h0 + (BOX.firstRow - 2) * mainTerrace.rise
  const top = floor + 0.95
  const climb = (mainTerrace.rise / mainTerrace.rowDepth) * (back - front)
  const inner = BOX.half - BOX.wall
  bag.add('white', main.prism([[front - 0.01, floor - 0.05], [front - 0.01, top], [front + BOX.wall, top], [front + BOX.wall, floor - 0.05]], -BOX.half, 2 * BOX.half))
  for (const along of [-BOX.half - 0.005, inner + 0.005]) {
    bag.add('white', main.prism([[front + BOX.wall, floor - 0.05], [front + BOX.wall, top + 0.08], [back, top + climb], [back, floor + climb - 0.1]], along, BOX.wall))
  }
}

/** the green scaffold towers with a white cabin on top */
function towers(bag: Bag) {
  const { z, half, deck, roof } = TOWER
  for (const x of TOWERS) {
    const corner = (i: number, j: number, y: number): V => [x + i * half, y, z + j * half]
    const sides: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    for (const [i, j] of sides) {
      bag.beam('green', corner(i, j, WALK), corner(i, j, deck + 1.05), 0.12)
      bag.beam('white', corner(i, j, deck + 1.05), corner(i, j, roof - 0.1), 0.08)
    }
    sides.forEach(([i, j], k) => {
      const [p, q] = sides[(k + 1) % 4]
      for (const y of [(WALK + deck) / 2, deck]) bag.beam('green', corner(i, j, y), corner(p, q, y), 0.08)
      bag.beam('green', corner(i, j, WALK), corner(p, q, (WALK + deck) / 2), 0.045)
      bag.beam('green', corner(p, q, (WALK + deck) / 2), corner(i, j, deck), 0.045)
      // the green guard round the deck, then the open window frame over it
      for (const y of [deck + 0.55, deck + 1.05]) bag.beam('green', corner(i, j, y), corner(p, q, y), 0.06)
      for (let n = 1; n < 12; n++) {
        const at = (y: number): V => [x + half * (i + ((p - i) * n) / 12), y, z + half * (j + ((q - j) * n) / 12)]
        bag.beam('green', at(deck), at(deck + 1.05), 0.03)
      }
      for (const y of [deck + 1.15, roof - 0.35]) bag.beam('white', corner(i, j, y), corner(p, q, y), 0.08, 0.14)
      bag.beam('white', [x + (half * (i + p)) / 2, deck + 1.05, z + (half * (j + q)) / 2], [x + (half * (i + p)) / 2, roof - 0.1, z + (half * (j + q)) / 2], 0.05)
    })
    bag.box('green', [x, deck - 0.05, z], 2 * half + 0.1, 0.1, 2 * half + 0.1)
    bag.box('white', [x, roof - 0.06, z], 2 * half + 0.5, 0.14, 2 * half + 0.5)
    // the steep stair up the front, rising away from the pitch
    const foot = z + half + 0.35
    const head = z - half + 0.2
    const xs = [x - half + 0.12, x - 0.1]
    for (const sx of xs) {
      bag.beam('green', [sx, WALK, foot], [sx, deck, head], 0.06, 0.16)
      bag.beam('green', [sx, WALK + 0.9, foot], [sx, deck + 0.9, head], 0.04)
    }
    for (let n = 1; n < 20; n++) bag.box('green', [(xs[0] + xs[1]) / 2, WALK + ((deck - WALK) * n) / 20, foot + ((head - foot) * n) / 20], xs[1] - xs[0], 0.04, 0.24)
  }
}

/** the small white shelter for the officials in front of the wall, two seats each side */
function shelter(bag: Bag) {
  const x = -1.3
  const z = -42.5
  const [w, d, h] = [2.2, 1.2, 1.85]
  bag.box('concrete', [x, 0.03, z + 0.1], w + 0.4, 0.06, d + 0.5)
  bag.box('white', [x, h, z], w + 0.15, 0.09, d + 0.2)
  bag.box('white', [x, h / 2, z - d / 2], w, h, 0.07)
  for (const side of [-1, 0, 1]) {
    bag.box('white', [x + (side * (w - 0.07)) / 2, h / 2, z - d * 0.2], 0.07, h, d * 0.55)
    bag.beam('white', [x + (side * (w - 0.07)) / 2, 0, z + d / 2], [x + (side * (w - 0.07)) / 2, h, z + d / 2], 0.06)
  }
  for (const sx of [-0.78, -0.3, 0.3, 0.78]) {
    bag.box('window', [x + sx, 0.48, z - 0.2], 0.4, 0.08, 0.4)
    bag.box('window', [x + sx, 0.76, z - 0.42], 0.4, 0.46, 0.07)
    bag.box('white', [x + sx, 0.22, z - 0.2], 0.08, 0.44, 0.08)
  }
}

export function buildBack(bag: Bag) {
  behind(bag)
  officials(bag)
  towers(bag)
  shelter(bag)
}
