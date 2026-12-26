import { hristoBotevVratsa, KERB } from '../demo/hristoBotevVratsa'
import { A, type Bag, FRONT, type P, polar, WHITE } from './hristoBotevVratsaYardKit'
import { signUv } from './hristoBotevVratsaYardTex'
import { clearOfBend } from './paintLines'

const LANE = 1.22
const OUTER = KERB.r + KERB.lanes * LANE
const RUBBER = 'track|#bd4c34'
const LINE = `mark|${WHITE}`
/** where the wide straight in front of the building starts and ends along x */
const SPRINT = { from: -52, to: 50 }

/** evenly spread values from one number to another, about 3 apart */
const spread = (from: number, to: number) => {
  const n = Math.ceil(Math.abs(to - from) / 3)
  return Array.from({ length: n + 1 }, (_, i) => from + (to - from) * i / n)
}
const arc = (cx: number, r: number, from: number, to: number) => spread(from, to).map((deg): P => [cx + r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)])
const wall = (from: number, to: number) => spread(from, to).map((deg) => polar(deg, FRONT - 0.03))

export function buildTrack(bag: Bag) {
  const lawn = hristoBotevVratsa.dressing!.turf!.outline!
  const inside: P[] = [...wall(-90, 90), ...wall(90, 270)]
  // red: the oval of the outer lane, carried out to the front wall along the main side
  const red: P[] = [...wall(248, 270), ...wall(-90, -68), ...arc(KERB.x, OUTER, -58, 90), ...arc(-KERB.x, OUTER, 90, 238)]
  bag.flat(RUBBER, red, 0.004, lawn)
  // brown earth and thin grass outside the lanes everywhere else
  bag.flat('land|#6d5a41', inside, -0.008, red)

  bag.flat('mark|#4f6130', [...wall(62, 118), ...spread(118, 62).map((deg) => polar(deg, FRONT - 3))], -0.004)

  const line = (points: P[], width: number, y = 0.016) => {
    for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1], points[i]]
      const len = Math.hypot(b[0] - a[0], b[1] - a[1])
      if (len < 0.01) continue
      const [nx, nz] = [(-(b[1] - a[1]) / len) * width / 2, ((b[0] - a[0]) / len) * width / 2]
      bag.quad(LINE, [a[0] - nx, y, a[1] - nz], [b[0] - nx, y, b[1] - nz], [b[0] + nx, y, b[1] + nz], [a[0] + nx, y, a[1] + nz])
    }
  }
  for (let k = 0; k <= KERB.lanes; k++) {
    const r = KERB.r + k * LANE
    line([...arc(KERB.x, r, -90, 90), ...arc(-KERB.x, r, 90, 270), [KERB.x, -r]], k ? 0.06 : 0.22)
  }
  // the sprint is eight lanes wide and runs on past both bends, drawn from where it leaves them so the lanes never cross
  for (let k = 0; k <= 8; k++) {
    const r = KERB.r + k * LANE
    if (k > KERB.lanes) line([[SPRINT.from, -r], [SPRINT.to, -r]], 0.06, 0.019)
    else {
      const x = KERB.x + clearOfBend(r, OUTER)
      if (-x > SPRINT.from) line([[SPRINT.from, -r], [-x, -r]], 0.06, 0.019)
      if (x < SPRINT.to) line([[x, -r], [SPRINT.to, -r]], 0.06, 0.019)
    }
  }
  for (const x of [SPRINT.from + 3, 34, SPRINT.to - 1]) line([[x, -KERB.r], [x, -KERB.r - 8 * LANE]], 0.08, 0.022)
  // lane numbers, read by a runner at the start who faces +x
  for (let n = 1; n <= 8; n++) {
    const z = -KERB.r - (9 - n - 0.5) * LANE
    const [x0, x1] = [SPRINT.from + 0.8, SPRINT.from + 2.1]
    bag.quad('sign', [x0, 0.024, z - 0.39], [x0, 0.024, z + 0.39], [x1, 0.024, z + 0.39], [x1, 0.024, z - 0.39], signUv(`n${n}` as 'n1'))
  }

  // long jump pits with pale sand by the wall on the main side
  for (const [x0, x1] of [[-40, -30], [32, 42]]) {
    bag.flat('mark|#d2b98a', [[x0, -50.6], [x1, -50.6], [x1, -48.3], [x0, -48.3]], 0.03)
    line([[x0 - 0.1, -50.7], [x1 + 0.1, -50.7], [x1 + 0.1, -48.2], [x0 - 0.1, -48.2], [x0 - 0.1, -50.7]], 0.15, 0.033)
  }

  // run-up lines inside the bend behind the left goal
  const L = -A - 24
  for (const z of [-9, -5]) line([[-72.5, z], [L, z]], 0.07)
  for (const k of [0, 1.3]) {
    line([[-69 + k, 24], [-57.5 + k, 6]], 0.07)
    line([[-68 + k, -26], [-57.5 + k, -12]], 0.07)
  }
  line(arc(-L - 120, 9, 130, 230), 0.07)
}
