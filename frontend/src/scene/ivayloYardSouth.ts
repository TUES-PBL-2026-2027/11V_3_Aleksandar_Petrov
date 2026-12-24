import { BOARD, TIERS } from '../demo/ivaylo'
import { tierBack, tierTop } from '../stadium/geometry'
import { A, type Bag, CZ, DARK, EAVES, LILAC, type P, PILASTER, polar, PURPLE, RING, steps, type V, WHITE } from './ivayloYardKit'
import { PASSAGES } from './ivayloYardStands'

const FRONT = 55.2
const BACK = 76
const RIDGE = 62.4
const EAVE = 9.3
export const BUILDINGS = [[-76, -46.5], [-40, -10.5], [-4, 25.5], [31.5, 62]] as const
const WALL = `flat|${LILAC}`

/** a window of dark glass in a white frame, on a wall that faces along z (`face` -1 or 1) */
function window(bag: Bag, x: number, y: number, z: number, w: number, h: number, face: number, panes = 3) {
  bag.box(`flat|${WHITE}`, [x, y, z + face * 0.03], w, h, 0.06)
  const pane = (w - 0.1) / panes
  for (let i = 0; i < panes; i++) bag.box('glass', [x - w / 2 + 0.05 + pane * (i + 0.5), y, z + face * 0.07], pane - 0.1, h - 0.18, 0.03)
}

export function buildSouth(bag: Bag) {
  for (const [x0, x1] of BUILDINGS) {
    const [mid, w] = [(x0 + x1) / 2, x1 - x0]
    bag.box(WALL, [mid, EAVE / 2, (FRONT + BACK) / 2], w, EAVE, BACK - FRONT)
    // the low ribbed gable roof
    const rise = 1.4
    for (const [z, to] of [[FRONT - 0.2, RIDGE], [BACK + 0.3, RIDGE]]) {
      bag.quad('flat|#dcdce0', [x0, EAVE + 0.04, z], [x1, EAVE + 0.04, z], [x1, EAVE + rise, to], [x0, EAVE + rise, to])
      for (let x = x0 + 0.1; x <= x1; x += 1.3) bag.beam('flat|#c6c6ce', [x, EAVE + 0.09, z], [x, EAVE + rise + 0.05, to], 0.07)
    }
    bag.beam(`flat|${WHITE}`, [x0, EAVE + rise + 0.06, RIDGE], [x1, EAVE + rise + 0.06, RIDGE], 0.3, 0.14)
    for (const x of [x0, x1]) bag.quad(WALL, [x, EAVE, FRONT], [x, EAVE, BACK], [x, EAVE + rise, RIDGE], [x, EAVE + rise, RIDGE])

    const bay = w / 5
    for (let i = 0; i <= 5; i++) bag.box(`flat|${PILASTER}`, [x0 + Math.min(w - 0.35, Math.max(0.35, bay * i)), 6.15, FRONT - 0.2], 0.65, 3.2, 0.42)
    for (let i = 0; i < 5; i++) {
      const x = x0 + bay * (i + 0.5)
      window(bag, x, 6.55, FRONT, 4, 1.4, -1)
      for (const y of [2.6, 6]) window(bag, x, y, BACK, 2.6, 1.4, 1, 2)
    }
  }
  // the eaves band runs across the gaps as well
  const [from, to] = [BUILDINGS[0][0], BUILDINGS[3][1]]
  bag.box(`flat|${EAVES}`, [(from + to) / 2, EAVE - 0.8, FRONT - 0.15], to - from + 0.1, 1.64, 0.62)

  PASSAGES.forEach(([x0, x1], i) => {
    const [left, right] = [BUILDINGS[i][1], BUILDINGS[i + 1][0]]
    bag.box('flat|#b9a3bd', [(left + right) / 2, 7.9, (FRONT + 2 + BACK) / 2], right - left, 0.3, BACK - FRONT - 2)
    // the barred gate at the end
    const floor = TIERS.far.h0 + TIERS.far.rise
    for (let x = x0 + 0.1; x < x1; x += 0.22) bag.box(`flat|${PURPLE}`, [x, floor + 1.45, FRONT + 0.3], 0.05, 2.9, 0.05)
    for (const y of [floor + 0.3, floor + 2.7]) bag.box(`flat|${PURPLE}`, [(x0 + x1) / 2, y, FRONT + 0.3], x1 - x0, 0.09, 0.08)
    for (const x of [x0 + 0.08, (x0 + x1) / 2, x1 - 0.08]) bag.box(`flat|${PURPLE}`, [x, 4.6, FRONT + 0.38], 0.14, 6.2, 0.14)
    // what holds the terrace ends up, under the building line
    for (const x of [x0, x1]) bag.box(WALL, [x, floor / 2, FRONT + 0.2], 0.3, floor, 0.4)
  })

  // posts and cabinet of the video board
  const { x, y, z, width, height } = BOARD
  for (const side of [-1, 1]) bag.box(`flat|${PURPLE}`, [x + side * (width / 2 + 0.2), 3.9, z + 0.1], 0.22, 7.8, 0.22)
  bag.box(`flat|${DARK}`, [x, y, z + 0.14], width + 0.16, height + 0.16, 0.24)

  // decks level with the top row, between the curved terraces and the straight buildings
  const top = tierTop(TIERS.far)
  const back = RING + tierBack(TIERS.far)
  const deck = (points: P[]) => {
    bag.flat('concrete|#b9b5aa', points, top)
    bag.wall(WALL, [...points, points[0]], 0, top - 0.01)
  }
  deck([...steps(124.5, 97).map((d) => polar(d, back)), [-46.7, FRONT], [polar(124.5, back)[0], FRONT]])
  deck([...steps(69.6, 90).map((d) => polar(d, back)), [A, FRONT], [61, FRONT]])
  for (const [a, b] of [[-39.9, -11.1], [-3.6, 24.7], [31, A]]) {
    const edge = CZ + back - 0.05
    const p = (u: number, v: number): V => [u, top, v]
    bag.quad('concrete|#b9b5aa', p(a, edge), p(b, edge), p(b, FRONT), p(a, FRONT))
  }
}
