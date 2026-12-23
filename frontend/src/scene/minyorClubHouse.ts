import { BASE } from './minyorClubGround'
import type { ClubBag, V } from './minyorClubKit'
import { uvOf } from './minyorClubTex'

/**
 * the clubhouse in its own frame: x goes back from the pitch-side eave line, z runs along it from the -z corner.
 * turned 12.7 degrees so the eave runs from (97.2, -17.2) to (103.5, 10.7)
 */
export const HOUSE = { at: [97.2, 0, -17.2] as V, turn: 12.7 * Math.PI / 180 }
const LENGTH = 34
const FRONT = 1.5
const BACK = 19
const ROOF = 10.4
const WEST = -Math.PI / 2

export function buildHouse(bag: ClubBag) {
  /** a box given by its two ends along x, y and z */
  const block = (name: string, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) =>
    bag.box(name, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], x1 - x0, y1 - y0, z1 - z0)
  const banner = (name: Parameters<typeof uvOf>[0], x: number, y: number, z0: number, z1: number, h: number) =>
    bag.card('banner', [x, y, (z0 + z1) / 2], z1 - z0, h, WEST, uvOf(name))

  // two floors behind the banners, the balcony floor set back above them, then the flat roof
  block('white', FRONT, BACK, BASE, 7, 0, LENGTH)
  block('white', 3.8, BACK, 7, ROOF - 0.3, 0.02, LENGTH - 0.02)
  block('roof', 4.5, BACK + 0.3, ROOF - 0.3, ROOF + 0.1, -0.2, LENGTH + 0.2)
  for (let z = 6; z < LENGTH; z += 7) block('black', 4.8, BACK, ROOF + 0.1, ROOF + 0.16, z, z + 0.25)
  block('roof', BACK - 0.3, BACK + 0.3, ROOF + 0.1, ROOF + 0.4, -0.2, LENGTH + 0.2)

  // the corrugated eave roof with its ribs and pale fascia
  bag.quad('eave', [0, 10, 0], [0, 10, LENGTH], [4.5, ROOF + 0.12, LENGTH], [4.5, ROOF + 0.12, 0])
  bag.quad('soffit', [0, 9.9, LENGTH], [0, 9.9, 0], [4.5, 10, 0], [4.5, 10, LENGTH])
  for (let z = 0.4; z < LENGTH; z += 0.8) bag.beam('eave', [0.05, 10.04, z], [4.45, ROOF + 0.15, z], 0.12, 0.06)
  block('fascia', -0.12, 0, 9.75, 10.08, -0.15, LENGTH + 0.15)
  for (const z of [-0.06, LENGTH + 0.06]) bag.beam('fascia', [0, 9.95, z], [4.5, ROOF, z], 0.12, 0.3)

  // balcony: slab edge, rail, thin yellow posts, windows behind
  block('fascia', FRONT - 0.15, 3.8, 7, 7.15, 0, LENGTH)
  block('steel', FRONT, FRONT + 0.05, 8.15, 8.22, 0, LENGTH)
  for (let z = 0.3; z < LENGTH; z += 0.45) block('steel', FRONT, FRONT + 0.04, 7.15, 8.15, z, z + 0.04)
  for (let z = 0.1; z < LENGTH; z += 3.36) block('yellow', FRONT + 0.1, FRONT + 0.22, 7.15, 10, z, z + 0.12)
  for (let z = 0.8, i = 0; z < LENGTH - 2; z += 2.3, i++) {
    block(i % 5 === 2 ? 'lit' : 'glass', 3.74, 3.8, 7.3, 9.4, z, z + 1.7)
    block('white', 3.71, 3.74, 7.3, 9.4, z + 0.82, z + 0.88)
  }

  // banners, top to bottom
  block('black', FRONT - 0.04, FRONT, 6.2, 7, 0, LENGTH)
  banner('name', FRONT - 0.06, 6.6, 4, 26, 0.8)
  banner('history', FRONT - 0.03, 4.6, 0.2, 13.2, 3.2)
  banner('sponsor', FRONT - 0.03, 4.6, 13.3, 26.3, 3.2)
  banner('crest', FRONT - 0.03, 4.6, 26.4, 30.4, 3.2)
  banner('stripes', FRONT - 0.03, 4.6, 30.5, LENGTH - 0.1, 3.2)

  // low annex with a canopy along the front, then the white one at the +z end
  block('white', -5.8, FRONT, BASE, 2.7, -7, 27)
  block('roof', -6.6, FRONT - 0.05, 2.7, 2.95, -7.3, 27)
  for (let z = -6, i = 0; z < 25; z += 3.2, i++) {
    if (i % 3 === 1) block('door', -5.86, -5.8, 0, 2.2, z, z + 1.1)
    else block(i % 2 ? 'glass' : 'lit', -5.86, -5.8, 1, 2, z, z + 1.6)
  }
  for (const z of [-6.8, 2, 12, 21.6, 26.6]) block('steel', -6.5, -6.4, 0, 2.7, z, z + 0.1)
  block('white', -6.2, FRONT, BASE, 4, 27.05, 36)
  block('fascia', -6.4, FRONT - 0.05, 4, 4.2, 27.05, 36.2)
  for (let z = 28; z < 34; z += 3.4) block(z > 30 && z < 32 ? 'door' : 'glass', -6.26, -6.2, z > 30 && z < 32 ? 0 : 1.6, 2.8, z, z + 1.3)

  // small windows on the back and both ends
  for (const y of [1.6, 4.8, 8]) {
    for (let z = 2, i = 0; z < LENGTH - 2; z += 3.6, i++) block((i + y) % 7 < 1 ? 'lit' : 'glass', BACK, BACK + 0.06, y - 0.6, y + 0.6, z, z + 1.2)
    for (let x = 6; x < BACK - 2; x += 3.8) {
      if (y > 3) block('glass', x, x + 1.1, y - 0.6, y + 0.6, -0.06, 0.02)
      block('glass', x, x + 1.1, y - 0.6, y + 0.6, LENGTH - 0.02, LENGTH + 0.06)
    }
  }
  block('door', BACK, BACK + 0.08, 0, 2.3, 15.2, 16.8)

  // outside stair up the -z end wall, to a door on the first floor
  for (let i = 0; i < 16; i++) block('concrete', 14 - (i + 1) * 0.55, 14 - i * 0.55, BASE, (i + 1) * 0.2, -1.6, 0)
  block('concrete', 2.6, 5.2, BASE, 3.2, -1.6, 0)
  block('door', 3.2, 4.4, 3.2, 5.3, -0.06, 0)
  bag.beam('yellow', [14, 1.1, -1.55], [5.2, 4.3, -1.55], 0.07)
  bag.beam('yellow', [5.2, 4.3, -1.55], [2.6, 4.3, -1.55], 0.07)
  for (let k = 0; k <= 4; k++) bag.beam('yellow', [14 - 2.2 * k, 0.8 * k, -1.55], [14 - 2.2 * k, 0.8 * k + 1.1, -1.55], 0.07)
}
