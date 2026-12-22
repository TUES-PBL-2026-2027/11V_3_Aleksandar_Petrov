import { BOX_WALL, NAME_WALL } from './huvepharmaMainDeck'
import type { Bag } from './huvepharmaMainKit'

export const ROOF_SLAB = { half: 17.2, inset: 0.5, underside: 12.9, top: 13.9, front: NAME_WALL.face - 1, back: 18.3 }
const FRAME = { x: 14.5, half: 1.6, height: 2.5 }

export function roof(b: Bag) {
  const { half, inset, underside, top, front, back } = ROOF_SLAB
  // the fascia's ends lean in towards the bottom
  b.front('fascia', [[-half + inset, underside], [half - inset, underside], [half, top], [-half, top]], [front, back])
  b.box('dark', [-half + inset + 0.1, half - inset - 0.1], [underside - 0.02, underside + 0.01], [front + 0.1, BOX_WALL])
  b.box('render', [-half + 0.15, half - 0.15], [top - 0.01, top + 0.02], [front + 0.15, back - 0.15])
  for (const side of [-1, 1]) {
    for (const x of [2.2, 6.6, 11, 15.4]) b.beam('black', [side * x, 12.3, BOX_WALL], [side * x, underside - 0.06, front + 0.7], 0.14, 0.2)
    // floodlight and camera boxes under both front corners
    const corner = side * (half - inset - 0.2)
    b.box('black', [corner - 0.22, corner + 0.22], [underside - 0.36, underside + 0.02], [front + 0.02, front + 0.45])
    b.lamp(corner, underside - 0.18, front - 0.01, 0.12)

    const at = side * FRAME.x
    const bar = top + FRAME.height
    const depth = front + 1.2
    for (const x of [at - FRAME.half, at, at + FRAME.half]) b.box('steel', [x - 0.05, x + 0.05], [top, bar], [depth - 0.05, depth + 0.05])
    for (const y of [top + FRAME.height / 2, bar]) b.box('steel', [at - FRAME.half - 0.3, at + FRAME.half + 0.3], [y - 0.05, y + 0.05], [depth - 0.055, depth + 0.055])
    for (const d of [-1, 1]) b.beam('steel', [at + d * FRAME.half, top, depth], [at, top + FRAME.height / 2, depth], 0.05)
    for (let k = 0; k < 6; k++) {
      const x = at + (k - 2.5) * 0.68
      b.box('dark', [x - 0.27, x + 0.27], [bar + 0.05, bar + 0.57], [depth - 0.05, depth + 0.2])
      b.lamp(x, bar + 0.31, depth - 0.08, 0.22)
    }
  }
  // the small camera under the middle of the fascia
  b.box('white', [-0.12, 0.12], [underside - 0.25, underside + 0.05], [front - 0.04, front + 0.18])
}
