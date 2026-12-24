import { Vector3 } from 'three'
import { LOWER_STAIRS } from '../demo/ivaylo'
import { C, type Outline, type Piles, at, box, card, lower, prism, rail, terrace } from './ivayloMainKit'
import { UV } from './ivayloMainTex'

const [, , LEFT, RIGHT] = LOWER_STAIRS
const MID = (LEFT + RIGHT) / 2
const WALL = -2.6
const DARK = '#0e1016'

/** the way out under the battlements: side walls, a dark passage, the lintel with its windows and the folding tent */
export function buildTunnel({ solid, glass, signs }: Piles) {
  const side: Outline = [[WALL, -0.05], ...terrace(lower), [10.36, -0.05]]
  prism(solid, LEFT - 0.02, LEFT + 0.2, side, C.wall)
  prism(solid, RIGHT - 0.2, RIGHT + 0.02, side, C.wall)

  const [a, b] = [MID - 3.05, MID + 3.05]
  box(solid, LEFT + 0.2, a, WALL, WALL + 0.25, -0.05, 2.1, C.wall)
  box(solid, b, RIGHT - 0.2, WALL, WALL + 0.25, -0.05, 2.1, C.wall)
  box(glass, a, b, 4, 4.2, -0.05, 2.5, DARK)
  box(glass, a - 0.1, a, WALL, 4, -0.05, 2.5, DARK)
  box(glass, b, b + 0.1, WALL, 4, -0.05, 2.5, DARK)
  box(glass, a, b, WALL, 4, -0.03, 0.02, DARK)
  box(solid, a - 0.1, b + 0.1, WALL, 6, 2.5, 2.66, C.concrete)

  // white barred windows under the battlements
  box(solid, LEFT + 1.2, RIGHT - 1.2, 5.75, 6, 2.66, 3.92, C.purple)
  for (let x = LEFT + 1.7; x < RIGHT - 2.4; x += 1.62) {
    box(glass, x, x + 1.45, 5.7, 5.76, 2.8, 3.78, C.glass)
    for (let k = 0; k <= 5; k++) box(solid, x + k * 0.29 - 0.02, x + k * 0.29 + 0.02, 5.66, 5.7, 2.8, 3.78, C.white)
    box(solid, x, x + 1.45, 5.66, 5.7, 3.27, 3.32, C.white)
  }
  // small stairs and rails beside them
  for (const x of [LEFT + 0.2, RIGHT - 1.2]) {
    for (let i = 0; i < 7; i++) box(solid, x, x + 1, WALL + 0.3 + i * 1.18, 5.95, 2.1 + i * 0.26 - 0.04, 2.1 + (i + 1) * 0.26, C.pale)
    rail(solid, [at(x + 0.5, WALL + 0.08, 2.1), at(x + 0.5, WALL + 0.08, 2.1)], 1, C.purple)
  }
  for (const [x0, x1] of [[LEFT + 0.2, a], [b, RIGHT - 0.2]]) rail(solid, [x0, (x0 + x1) / 2, x1].map((x) => at(x, WALL + 0.06, 2.1)), 1, C.purple)
  card(signs, MID, WALL - 0.02, 2.66, 3.57, 6.27, UV.town)
  box(solid, MID - 3.2, MID + 3.2, WALL, WALL + 0.1, 2.6, 3.62, C.purple)

  // the tent: an arched purple skin, dark inside
  const arch = (w: number, eave: number, top: number) => [
    [-w, 0], ...Array.from({ length: 13 }, (_, i) => {
      const t = Math.PI * (1 - i / 12)
      return [w * Math.cos(t), eave + (top - eave) * Math.sin(t) ** 0.6]
    }), [w, 0],
  ]
  const outer = arch(2.5, 2, 2.62)
  const inner = arch(2.15, 1.75, 2.1)
  const [near, far] = [-3.3, WALL]
  const p = ([x, y]: number[], d: number) => at(MID + x, d, y)
  for (let i = 1; i < outer.length; i++) {
    solid.quad(p(outer[i - 1], near), p(outer[i], near), p(outer[i], far), p(outer[i - 1], far), C.purple)
    glass.quad(p(inner[i - 1], near), p(inner[i], near), p(inner[i], far), p(inner[i - 1], far), '#241b40')
    solid.quad(p(outer[i - 1], near), p(outer[i], near), p(inner[i], near), p(inner[i - 1], near), C.deep)
    solid.beam(new Vector3().copy(p(outer[i - 1], near - 0.02)), p(outer[i], near - 0.02), 0.08, 0.08, '#8a74cc')
  }
  card(signs, MID, near - 0.04, 2.1, 2.52, 3.25, UV.tent)
}
