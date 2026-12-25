import { KERB, TIERS } from '../demo/ogosta'
import { pathPoint, tierFront } from '../stadium/geometry'
import { stadium } from '../store'
import { type Bag, type P, steps } from './ivayloYardKit'
import { face } from './ogostaYardKit'
import { CLUB, type Sheet } from './ogostaYardTex'

const LANE = 1.22
const OUT = KERB.r + 6 * LANE
const RUBBER = 'track|#8f3a34'
const LINE = 'mark|#b79c99'
/** the wall round the ground, clockwise from the south-east; the gate stands in the gap */
export const GATE = [[95.64, -24.5], [95.56, -31.5]] as const
export const WALL: P[] =
  [[...GATE[1]], [95, -62], [95, -106], [-93, -106], [-93, -72], [-97, 20], [-85, 48], [-60, 53], [60, 53], [97, 48], [...GATE[0]]]

/** the track's edge `r` metres out from the kerb's centres, closed */
const oval = (r: number): P[] => {
  const bend = (side: number, from: number): P[] => steps(from, from + 180, 4).map((d) => [side * KERB.x + r * Math.cos(d * Math.PI / 180), KERB.z + r * Math.sin(d * Math.PI / 180)])
  return [...bend(1, -90), ...bend(-1, 90)]
}

function line(bag: Bag, points: P[], width: number, y: number, colour = LINE) {
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.01) continue
    const [nx, nz] = [-(b[1] - a[1]) / len * width / 2, (b[0] - a[0]) / len * width / 2]
    bag.quad(colour, [a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz])
  }
}

export function buildTrack(bag: Bag, boards: Sheet) {
  const lawn = stadium.dressing!.turf!.outline!
  bag.flat(RUBBER, oval(OUT), 0.004, lawn)
  // the straight in front of the stand opposite is wider and runs on past both bends
  const south = pathPoint(stadium.shape, 'S', 0.5, tierFront(TIERS.far)).z - 0.12
  const lane = KERB.z + OUT
  bag.flat(RUBBER, [[-70, lane], [70, lane], [70, south], [-70, south]], 0.008)
  for (const x of [-1, 1]) bag.flat(RUBBER, [[x * KERB.x, lane - 2.5], [x * 70, lane - 2.5], [x * 70, lane], [x * KERB.x, lane]], 0.008)
  for (let k = 1; k <= 6; k++) line(bag, [...oval(KERB.r + k * LANE - 0.06), [KERB.x, KERB.z - (KERB.r + k * LANE - 0.06)]], 0.07, 0.018)
  line(bag, [[-70, south - 0.1], [70, south - 0.1]], 0.05, 0.02)
  // the grey kerb
  const kerb = oval(KERB.r + 0.08)
  for (const [a, b] of kerb.map((p, i) => [p, kerb[(i + 1) % kerb.length]])) bag.beam('concrete|#c4c1b8', [a[0], 0.02, a[1]], [b[0], 0.02, b[1]], 0.18, 0.1)
  // the round concrete rim in the south bend and the north-east corner
  const rim = (side: number, from: number, to: number) => {
    const pts = steps(from, to, 4).map((d): P => [side * KERB.x + (OUT + 0.3) * Math.cos(d * Math.PI / 180), KERB.z + (OUT + 0.3) * Math.sin(d * Math.PI / 180)])
    for (let i = 1; i < pts.length; i++) bag.beam('concrete|#b5b1a7', [pts[i - 1][0], 0.12, pts[i - 1][1]], [pts[i][0], 0.12, pts[i][1]], 0.45, 0.3)
  }
  rim(-1, 90, 270)
  rim(1, 20, 90)

  // low walls of club boards behind both goals
  for (const [x, turn] of [[-58, 1], [59.5, -1]] as const) {
    face(bag, 'flat|#3a4458', [x - turn * 0.03, -16], [x - turn * 0.03, 33], 0, 1)
    for (let i = 0; i < 12; i++) {
      const [z0, z1] = [-16 + i * 49 / 12, -16 + (i + 1) * 49 / 12]
      const [key, draw] = CLUB[i % CLUB.length]
      boards.put(bag, `g${key}`, [x, 0.04, turn > 0 ? z1 - 0.03 : z0 + 0.03], [x, 0.04, turn > 0 ? z0 + 0.03 : z1 - 0.03], 0.96, draw)
    }
  }

  // grass to 25 m past the wall, with the asphalt yard round the hall and the south end
  bag.flat('land|#4f6238', [[-122, -131], [122, -131], [122, 78], [-122, 78]], -0.03, lawn)
  const corners: P[] = [[-122, -131], [122, -131], [122, 78], [-122, 78]]
  corners.forEach((c, i) => {
    const d = corners[(i + 1) % 4]
    const out = ([x, z]: P): [number, number, number] => [x + Math.sign(x) * 20, -0.62, z + Math.sign(z) * 20]
    bag.quad('land|#4f6238', [c[0], -0.03, c[1]], [d[0], -0.03, d[1]], out(d), out(c))
  })
  bag.flat('land|#54555a', [[-92, -105], [40, -105], [40, -62.8], [-64, -62.8], [-64, -30], [-91, -30], [-92, -72]], -0.015)
  bag.flat('land|#77736a', [[87, -40], [95, -40], [95, -16], [87, -16]], -0.012)
}
