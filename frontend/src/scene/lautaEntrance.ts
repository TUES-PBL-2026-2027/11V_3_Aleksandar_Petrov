import { stand } from '../demo/lauta'
import { type Parts, fencing, rake, rise, rowDepth } from './lautaBase'
import type { Kit } from './standKit'

const portal = stand.portal!
/** the flat floor of the entrance and the rows that run over it */
const FLOOR = { y: stand.h0 + portal.row * rise, front: portal.row * rowDepth }
const OVER = { back: (portal.row + portal.rows) * rowDepth, y: stand.h0 + (portal.row + portal.rows) * rise }
/** the concourse behind: the back wall, how far it reaches to each side of the slot, and its ceiling */
const HALL = { back: 16, wide: 2.4, ceiling: 6.75 }

/** an entrance slot: side walls, floor, lintel, railings, the concourse behind it. `open` leaves out the back wall */
export function buildEntrance(k: Kit, p: Parts, along: number, open = false) {
  const { half } = portal
  const lintel = OVER.back - 0.04

  p.box.grey.push(k.box(along, FLOOR.y - 0.62, (FLOOR.front + lintel) / 2 + 0.01, 2 * half - 0.01, 1.24, lintel - FLOOR.front))
  const hall = half + HALL.wide
  p.box.grey.push(k.box(along, FLOOR.y - 0.08, (lintel + HALL.back) / 2, 2 * hall, 0.16, HALL.back - lintel))

  // grey walls beside the slot that follow the rake, a thin handrail on each
  const [a, b] = [FLOOR.front + 0.02, OVER.back + 0.2]
  for (const side of [-1, 1]) {
    const x = along + side * (half - 0.11)
    p.mesh.column.push(k.prism([[a, FLOOR.y - 0.02], [a, rake(a) + 0.85], [b, rake(b) + 0.2], [b, FLOOR.y - 0.02]], x - 0.1, 0.2))
    p.box.rail.push(k.beam([x, rake(a) + 0.95, a], [x, rake(lintel) + 0.45, lintel], 0.07))
    // gate panels across the landing on both sides of the opening
    fencing(k, p, [along + side * (half + 0.03), FLOOR.y, a + 0.12], [along + side * (half + 1.93), FLOOR.y, a + 0.12])
    p.box.dark.push(k.box(along + side * hall, (FLOOR.y + HALL.ceiling) / 2, (b + HALL.back) / 2, 0.16, HALL.ceiling - FLOOR.y, HALL.back - b))
    p.box.grey.push(k.box(along + side * 2.6, (FLOOR.y + HALL.ceiling) / 2, 13.4, 0.4, HALL.ceiling - FLOOR.y, 0.4))
  }

  // the lintel under the rows above, and the light railing over it
  p.box.grey.push(k.box(along, OVER.y - 0.53, OVER.back + 0.08, 2 * half - 0.02, 1.02, 0.22))
  for (const up of [0.55, 1.05]) p.box.rail.push(k.box(along, OVER.y + up, OVER.back + 0.06, 2 * half, 0.05, 0.05))
  for (const x of [-half + 0.05, -half / 3, half / 3, half - 0.05]) p.box.rail.push(k.box(along + x, OVER.y + 0.52, OVER.back + 0.06, 0.05, 1.06, 0.05))

  p.box.dark.push(k.box(along, HALL.ceiling + 0.08, (OVER.back + 0.3 + HALL.back) / 2, 2 * hall + 0.16, 0.14, HALL.back - OVER.back - 0.3))
  p.mesh.lit.push(k.card([along, HALL.ceiling - 0.02, 13.4], 1.6, 0.08))
  if (open) return
  p.box.dark.push(k.box(along, (FLOOR.y + HALL.ceiling) / 2, HALL.back + 0.08, 2 * hall + 0.16, HALL.ceiling - FLOOR.y + 0.2, 0.14))
  p.box.grey.push(k.box(along + 1.15, FLOOR.y + 1.1, HALL.back - 0.01, 0.95, 2.2, 0.06))
  p.mesh.lit.push(k.card([along + 1.15, FLOOR.y + 1.06, HALL.back - 0.06], 0.75, 2.08, 0, [0, 0.25]))
}
