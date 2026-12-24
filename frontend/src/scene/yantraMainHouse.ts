import type { Bag, V } from './ivayloYardKit'
import { picture } from './yantraMainStand'

const PLASTER = 'flat|#d9d7cf'
const TRIM = 'flat|#eeede8'
const ROOF = 'flat|#7d8085'
const GREEN = 'flat|#14452f'
const STEEL = 'flat|#8d9296'

/** a window of dark glass in a white frame on a wall facing -z (or -x / +x) */
function pane(bag: Bag, [x, y, z]: V, w: number, h: number, side: 'z' | 'x' = 'z') {
  const size = (a: number, b: number, c: number): [number, number, number] => (side === 'z' ? [a, b, c] : [c, b, a])
  bag.box(TRIM, [x, y, z], ...size(w + 0.14, h + 0.14, 0.06))
  bag.box('glass', [x, y, z], ...size(w, h, 0.1))
}

/** the white house with its tower, the glazed shed and the teams' canopy across the pitch from the stand */
export function buildHouse(bag: Bag) {
  const block = (colour: string, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number) =>
    bag.box(colour, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)

  block(PLASTER, -14.5, 14, 50.5, 58, 0, 6.3)
  block(TRIM, -14.45, 14.25, 50.3, 58.2, 6.3, 6.55)
  block(ROOF, -14.4, 14, 50.6, 57.9, 6.55, 6.62)
  for (let x = -13; x <= 13; x += 2.6) {
    pane(bag, [x, 4.6, 50.47], 1.4, 1.3)
    pane(bag, [x, 4.6, 58.03], 1.4, 1.3)
    if (Math.abs(x) > 9.5) pane(bag, [x, 1.6, 50.47], 1.3, 1.2)
  }
  // the players' door under the canopy
  block('glass', -0.8, 0.8, 50.44, 50.5, 0, 2.1)

  block(PLASTER, -19, -14.5, 50, 55, 0, 8.9)
  block(TRIM, -19.2, -14.3, 49.8, 55.2, 8.9, 9.15)
  for (const y of [2.4, 4.9, 7.4]) {
    for (const x of [-17.9, -16.75, -15.6]) pane(bag, [x, y, 49.97], 0.65, 0.9)
    for (const z of [51.3, 52.5, 53.7]) pane(bag, [-19.03, y, z], 0.65, 0.9, 'x')
  }
  // the outside stair up to the landing behind the tower
  for (let k = 0; k < 14; k++) block(STEEL, -23.6 + k * 0.33, -23.25 + k * 0.33, 55.2, 56.4, k * 0.23, k * 0.23 + 0.23)
  block(STEEL, -19, -17.2, 55.05, 56.5, 3.08, 3.22)
  for (const x of [-18.9, -17.3]) bag.beam(STEEL, [x, 0, 56.4], [x, 3.1, 56.4], 0.1)
  bag.beam(STEEL, [-23.6, 1, 56.4], [-19, 4.2, 56.4], 0.06)
  bag.beam(STEEL, [-19, 4.2, 56.4], [-17.2, 4.2, 56.4], 0.06)

  block(PLASTER, 14, 25, 51, 57, 0, 0.6)
  block('glass', 14.05, 24.9, 51.1, 56.9, 0.6, 2.9)
  block(ROOF, 14.02, 25.2, 50.8, 57.2, 2.9, 3.15)
  for (let x = 16; x < 25; x += 2.2) bag.box(STEEL, [x, 1.75, 51.05], 0.1, 2.3, 0.08)

  block(GREEN, -9, 10, 46.5, 50.45, 2.7, 2.85)
  for (const x of [-8.9, -3, 3, 9.9]) bag.beam(STEEL, [x, 0, 46.65], [x, 2.7, 46.65], 0.09)
  block(GREEN, -6.5, 7.5, 46.4, 46.5, 2.35, 2.9)
  picture(bag, 'canopy', [7.5, 46.38], [-6.5, 46.38], 2.35)
  for (const [key, x] of [['home', 4.8], ['away', -4.2]] as const) {
    block(GREEN, x - 3.4, x + 3.4, 49.2, 49.35, 0, 1.5)
    for (let i = 0; i < 9; i++) {
      block(GREEN, x - 3.2 + i * 0.72, x - 2.68 + i * 0.72, 48.5, 49, 0.4, 0.5)
      block(GREEN, x - 3.2 + i * 0.72, x - 2.68 + i * 0.72, 49.05, 49.15, 0.5, 1)
    }
    block(STEEL, x - 3.2, x + 3.2, 48.7, 48.8, 0, 0.4)
    picture(bag, key, [x + 1.6, 49.18], [x - 1.6, 49.18], 1.05)
  }
  picture(bag, 'sign', [5, 50.4], [-5, 50.4], 2.95)
  picture(bag, 'badge', [-7.2, 50.4], [-8.8, 50.4], 2.9)
}
