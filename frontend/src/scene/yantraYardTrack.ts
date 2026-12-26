import { KERB, yantra } from '../demo/yantra'
import type { Bag, P } from './ivayloYardKit'
import { clearOfBend } from './paintLines'
import { EDGE, range, RIM, up } from './yantraMainKit'

const LANE = 1.22
const LINE = 'mark|#e8e6e0'
const WHITE = 'flat|#e6e6e2'
const STEEL = 'flat|#9aa0a6'

export function buildTrack(bag: Bag) {
  bag.flat('track|#c2624a', EDGE, 0.004, yantra.dressing!.turf!.outline!)

  const line = (points: P[], width: number, y = 0.016, key = LINE) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      const [nx, nz] = [(-(b[1] - a[1]) / len) * width / 2, ((b[0] - a[0]) / len) * width / 2]
      bag.quad(key, [a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz])
    }
  }
  const bend = (side: number, r: number): P[] =>
    range(side > 0 ? -90 : 90, side > 0 ? 90 : 270, 3).map((d) => [side * KERB.x + r * Math.cos(d * Math.PI / 180), KERB.z + r * Math.sin(d * Math.PI / 180)])
  for (let k = 0; k <= 6; k++) {
    const r = KERB.r + k * LANE
    line([...bend(1, r), ...bend(-1, r), [KERB.x, KERB.z - r]], k ? 0.06 : 0.16)
  }
  // the straight before the stand runs on past both bends, eight lanes wide, drawn from where it leaves them so the lanes never cross
  const top = KERB.z - KERB.r
  for (let k = 0; k <= 8; k++) {
    const z = top - k * LANE
    if (k > 6) line([[-76, z], [68, z]], 0.06, 0.019)
    else {
      const x = KERB.x + clearOfBend(KERB.r + k * LANE, KERB.r + 6 * LANE)
      line([[-76, z], [-x, z]], 0.06, 0.019)
      if (x < 68) line([[x, z], [68, z]], 0.06, 0.019)
    }
  }
  for (const x of [-76, -70, 30, 68]) line([[x, top], [x, top - 8 * LANE]], 0.1, 0.022)
  for (let k = 0; k < 6; k++) line([[KERB.x - 1 - k * 2.6, -top + 2 * KERB.z + k * LANE], [KERB.x - 1 - k * 2.6, -top + 2 * KERB.z + (k + 1) * LANE]], 0.1, 0.022)
  // faint run-up lines in the half circle behind the south goal
  for (const z of [-24, -21.5, 20, 22.5]) line([[-74, z], [-57, z]], 0.04, 0.019, 'mark|#c99a8e')

  for (const [x0, x1] of [[-38, -34], [34, 42]]) bag.box(WHITE, [(x0 + x1) / 2, 0.06, -52], x1 - x0, 0.1, 1.3)

  bag.box('flat|#dcdcd6', [-65, 0.9, 12], 7, 1.6, 5)
  bag.box(WHITE, [-65, 1.85, 12], 7.3, 0.3, 5.3)

  // the discus and hammer cage: thin poles and two wires of net
  const ring = range(35, 325, 36).map((d): P => [66 + 4.2 * Math.cos(d * Math.PI / 180 + Math.PI), 18 + 4.2 * Math.sin(d * Math.PI / 180 + Math.PI)])
  ring.forEach((p, i) => {
    bag.beam(STEEL, up(p, 0), up(p, 4.6), 0.07)
    if (i) for (const y of [1.5, 3, 4.6]) bag.beam(STEEL, up(ring[i - 1], y), up(p, y), 0.025)
  })
  const circle = (x: number, z: number, r: number) => bag.flat('mark|#cbc7bb', range(0, 350, 20).map((d): P => [x + r * Math.cos(d * Math.PI / 180), z + r * Math.sin(d * Math.PI / 180)]), 0.014)
  circle(66, 18, 1.25)
  circle(58, -30, 1.45)

  // a low white rim and rail where there is no stand
  const rim: P[] = [EDGE[EDGE.length - RIM.length - 1], ...RIM, EDGE[0]]
  bag.wall(WHITE, rim, 0, 0.25)
  for (let i = 1; i < rim.length; i++) {
    const [a, b] = [rim[i - 1], rim[i]]
    bag.beam(WHITE, up(a, 1), up(b, 1), 0.07)
    for (const t of range(0, 1, 2.5 / Math.hypot(b[0] - a[0], b[1] - a[1]))) {
      const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      bag.beam(WHITE, up(p, 0), up(p, 1), 0.06)
    }
  }
}
