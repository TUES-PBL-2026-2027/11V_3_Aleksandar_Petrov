import { centreUpper, oldStand } from '../demo/huvepharmaArena'
import { IcosahedronGeometry } from 'three'
import { type Bag, wz } from './huvepharmaMainKit'

const { h0, rise, rowDepth, rows } = centreUpper
// the tier's depth is counted from the ring line, the main stand's front wall stands oldStand.d0 behind it
const d0 = centreUpper.d0 - oldStand.d0
/** where the upper rows end */
const BACK = d0 + rows * rowDepth
export const NAME_WALL = { half: 16.15, bottom: h0 + (rows - 1) * rise - 0.02, top: 8.9, face: BACK - 0.02 }
const DECK = NAME_WALL.top
export const BOX_WALL = 14.4
export const GLASS_BOX = { half: 3.6, bottom: DECK + 0.7, top: 12.45, front: 13 }
/** the teal stairs at both ends of the upper rows */
const END_STAIR = { from: 16.2, to: 17.6 }
const UP = { steps: 8, run: 0.28 }
const SIDES = [-1, 1]
const span = (side: number, a: number, b: number): [number, number] => (side < 0 ? [-b, -a] : [a, b])

/** teal half steps laid over the painted stairs, pink steps on up to the deck and a slanted grey parapet outside */
function endStairs(b: Bag) {
  for (const side of SIDES) {
    const x = span(side, END_STAIR.from, END_STAIR.to)
    for (let r = 0; r < rows; r++) {
      const [d, y] = [d0 + r * rowDepth, h0 + r * rise]
      b.box('teal', x, [y - rise / 2, y + 0.045], [d - 0.045, d + rowDepth / 2])
      b.box('teal', x, [y, y + rise / 2 + 0.045], [d + rowDepth / 2 - 0.045, d + rowDepth])
    }
    const low = h0 + (rows - 1) * rise + rise / 2
    for (let k = 0; k < UP.steps; k++) {
      const top = low + (DECK - low) * (k + 1) / UP.steps
      b.box('pink', x, [4.55, top], [BACK + k * UP.run, BACK + (k + 1) * UP.run])
    }
    b.box('pink', x, [4.55, DECK + 0.004], [BACK + UP.steps * UP.run, 12.52])
    const wall = span(side, END_STAIR.to + 0.02, END_STAIR.to + 0.3)
    // its top climbs to deck level and runs on under the landings of the outside stairs
    b.side('grey', [[d0 - 0.1, 4], [d0 - 0.1, 6.2], [11.1, 8.85], [13, 8.85], [13, 0], [8.15, 0], [8.15, 4]], wall)
    b.beam('silver', [side * 17.75, 6.9, d0 - 0.05], [side * 17.75, 9.55, 11.1], 0.06)
    for (const [back, y] of [[d0, 6.2], [9.15, 7.5], [11.1, 8.85]]) b.box('silver', [side * 17.75 - 0.025, side * 17.75 + 0.025], [y, y + 0.72], [back - 0.025, back + 0.025])
  }
}

/** the block under the deck, down to the ground, so nothing hangs in the air */
function core(b: Bag) {
  b.box('render', [-17.58, 17.58], [0, 4.6], [6.72, 16.5])
  b.box('render', [-16.18, 16.18], [4.6, DECK], [BACK + 0.32, 12.5])
  b.box('render', [-17.58, 17.58], [4.6, DECK], [12.5, 16.5])
  // the dark green band under the upper rows
  b.box('chair', [-16.18, 16.18], [4.72, h0 - 0.02], [d0 - 0.16, d0 - 0.08])
  b.box('grey', [-NAME_WALL.half, NAME_WALL.half], [NAME_WALL.bottom, NAME_WALL.top], [NAME_WALL.face, BACK + 0.34])
}

function chair(b: Bag, x: number, y: number, back: number) {
  b.box('chair', [x - 0.25, x + 0.25], [y + 0.4, y + 0.5], [back - 0.25, back + 0.18])
  b.box('chair', [x - 0.24, x + 0.24], [y + 0.5, y + 1.05], [back + 0.14, back + 0.24])
  b.box('black', [x - 0.04, x + 0.04], [y, y + 0.41], [back - 0.04, back + 0.04])
}

function armchair(b: Bag, x: number, y: number, back: number) {
  b.box('black', [x - 0.36, x + 0.36], [y + 0.1, y + 0.55], [back - 0.35, back + 0.25])
  b.box('black', [x - 0.34, x + 0.34], [y + 0.55, y + 1.25], [back + 0.1, back + 0.32])
  for (const side of SIDES) b.box('black', [x + side * 0.36 - 0.09, x + side * 0.36 + 0.09], [y, y + 0.75], [back - 0.37, back + 0.3])
}

/** press and vip deck: three shallow steps, green chairs left and right, black armchairs in the middle */
function deck(b: Bag) {
  const steps: [number, number, number][] = [[BACK + 0.34, 11.7, DECK], [11.7, 12.8, DECK + 0.35], [12.8, BOX_WALL, DECK + 0.7]]
  for (const [from, to, y] of steps) {
    b.box('dark', [-15.9, 15.9], [y - 0.3, y], [from, to])
    for (const side of SIDES) b.box('pink', span(side, 4.45, 5.4), [y, y + 0.015], [from, to])
  }
  for (const side of SIDES) {
    for (let k = 0; k < 16; k++) {
      chair(b, side * (5.75 + k * 0.6), DECK, 11.2)
      chair(b, side * (5.75 + k * 0.6), DECK + 0.35, 12.25)
    }
  }
  for (let k = 0; k < 6; k++) armchair(b, -3.5 + k * 1.4, DECK, 11.15)
}

/** the dark wall behind the deck, the glass box in its middle and the slanted end walls under the roof */
function boxes(b: Bag) {
  b.box('render', [-17, 17], [DECK, 12.9], [BOX_WALL, 16.5])
  b.box('dark', [-16.6, 16.6], [DECK, 12.9], [BOX_WALL - 0.04, BOX_WALL + 0.01])
  for (const side of SIDES) b.front('dark', ([[15.95, DECK], [16.3, DECK], [17.2, 12.9], [16.7, 12.9]] as const).map(([x, y]) => [side * x, y]), [11.5, BOX_WALL])

  const { half, bottom, top, front } = GLASS_BOX
  b.box('dark', [-half, half], [DECK + 0.35, bottom], [front, BOX_WALL - 0.05])
  b.box('glass', [-half, half], [bottom, top], [front, front + 0.02])
  for (const side of SIDES) b.box('glass', span(side, half - 0.02, half), [bottom, top], [front + 0.02, BOX_WALL - 0.05])
  b.box('steel', [-half - 0.05, half + 0.05], [top, top + 0.07], [front - 0.03, BOX_WALL - 0.05])
  for (const x of [-half, -half / 3, half / 3, half]) b.box('steel', [x - 0.03, x + 0.03], [bottom, top], [front - 0.02, front + 0.04])
  // plant silhouettes against the lit back wall
  for (const [x, y, r] of [[-2.6, 0.45, 0.45], [-2.3, 0.95, 0.3], [-0.6, 0.3, 0.32], [1.7, 0.4, 0.4], [2.2, 0.8, 0.34], [2.9, 0.35, 0.3]]) {
    b.add('chair', new IcosahedronGeometry(r, 1).scale(1, 1.2, 0.5).translate(x, bottom + y, wz(BOX_WALL - 0.3)))
  }
}

export function deckLevel(b: Bag) {
  endStairs(b)
  core(b)
  deck(b)
  boxes(b)
}
