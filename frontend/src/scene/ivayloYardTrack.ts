import { Shape } from 'three'
import { ivaylo, KERB, SPRINT } from '../demo/ivaylo'
import { A, type Bag, CZ, type P, polar, R, steps, WHITE } from './ivayloYardKit'
import { clearOfBend } from './paintLines'

const LANE = 1.22
const RUBBER = 'track|#94453a'
const LINE = `mark|${WHITE}`

const arc = (from: number, to: number) => steps(from, to).map((d) => polar(d, R))
/** where the straight step at the end of the sprint meets the bend */
export const CORNER = -Math.acos((SPRINT.end - A) / R) * 180 / Math.PI
/** the front wall clockwise: the part behind the main stand is the other builder's, the rest is the yard's */
export const MAIN_LINE: P[] = [...arc(242, 270), [SPRINT.end, SPRINT.wall]]
export const YARD_LINE: P[] = [[SPRINT.end, SPRINT.wall], ...arc(CORNER, 90), ...arc(90, 242)]
export const INSIDE: P[] = [...MAIN_LINE, ...YARD_LINE.slice(1)]

/** digits as the strokes of the stencil on the track, in a 1 by 2 box */
const DIGITS = ['', '0.3,1.6 .6,2 .6,0', '0,1.6 .2,2 .8,2 1,1.6 1,1.2 0,0 1,0', '0,2 1,2 .4,1.2 1,.8 1,.3 .7,0 0,0', '.8,0 .8,2 0,.6 1,.6',
  '1,2 0,2 0,1.1 .8,1.1 1,.8 1,.3 .7,0 0,0', '.9,2 .3,1.7 0,1 0,.3 .3,0 .7,0 1,.3 1,.8 .7,1.1 0,1', '0,2 1,2 .3,0', '.3,1.05 0,1.4 0,1.7 .3,2 .7,2 1,1.7 1,1.4 .7,1.05 .3,1.05 0,.7 0,.3 .3,0 .7,0 1,.3 1,.7 .7,1.05', '1,1 .3,.9 0,1.2 0,1.7 .3,2 .7,2 1,1.7 1,1 .7,.3 .1,0']

export function buildTrack(bag: Bag) {
  const lawn = ivaylo.dressing!.turf!.outline!
  bag.flat(RUBBER, INSIDE, 0.004, lawn)

  const line = (points: P[], width: number, y = 0.016) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (len < 0.01) continue
      const [nx, nz] = [(-(b[1] - a[1]) / len) * width / 2, ((b[0] - a[0]) / len) * width / 2]
      bag.quad(LINE, [a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz])
    }
  }
  const bend = (side: number, r: number, from: number, to: number): P[] =>
    steps(from, to).map((d) => [side * KERB.x + r * Math.cos(d * Math.PI / 180), KERB.z + r * Math.sin(d * Math.PI / 180)])
  for (let k = 0; k <= 8; k++) {
    const r = KERB.r + k * LANE
    line([...bend(1, r, -90, 90), ...bend(-1, r, 90, 270), [KERB.x, KERB.z - r]], k ? 0.06 : 0.22)
  }
  // the sprint straight runs on past the bend, nine lanes wide, drawn from where it leaves the bend so the lanes never cross
  for (let k = 0; k <= 9; k++) {
    const r = KERB.r + k * LANE
    const from = KERB.x + clearOfBend(r, KERB.r + 8 * LANE)
    if (from < SPRINT.end - 0.3) line([[from, KERB.z - r], [SPRINT.end - 0.3, KERB.z - r]], 0.06, 0.019)
  }
  const top = KERB.z - KERB.r
  for (const x of [-30, 12, 68.2]) line([[x, top], [x, top - 9 * LANE]], 0.08, 0.022)
  for (let n = 1; n <= 9; n++) {
    const z = top - (n - 0.5) * LANE
    const strokes = DIGITS[n].split(' ').map((p) => p.split(',').map(Number))
    // read by a runner at the start, who faces west
    line(strokes.map(([u, v]): P => [70.8 - v * 0.7, z - (u - 0.5) * 0.6]), 0.13, 0.022)
  }

  // the west end inside the kerb: sand, the high jump mat and a long white plank
  bag.flat('mark|#c3a57c', [[-66, -19], [-66, -23], [-62, -29], [-56, -32], [-56, -18], [-61, -20]], 0.012)
  bag.box('flat|#c0342c', [-69.5, 0.4, -14.5], 6.6, 0.7, 8.4)
  bag.box('flat|#a82a26', [-65.6, 0.15, -14.5], 1.2, 0.3, 6)
  for (const z of [-19.6, -9.4]) {
    bag.beam(`flat|${WHITE}`, [-68, 0, z], [-68, 5, z], 0.12)
    bag.box('flat|#c0342c', [-68, 0.35, z], 0.4, 0.7, 0.4)
  }
  bag.box(`flat|${WHITE}`, [-58.7, 0.05, 11], 4.4, 0.08, 5.6)
}

export const eastZ = (deg: number) => CZ + R * Math.sin(deg * Math.PI / 180)
/** a flat shape from a traced outline */
export const shapeOf = (points: number[][]) => {
  const s = new Shape()
  points.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)))
  return s
}
