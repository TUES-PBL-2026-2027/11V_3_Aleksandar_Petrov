import { CurvePath, LineCurve3, Vector3 } from 'three'
import { CURVE, LAWN, RING } from '../demo/hebar'
import type { Bag, P } from './ivayloYardKit'
import { FRONT, LEFT } from './hebarYardBends'
import { arc, block, DARK, fence, GREEN, range, up, WHITE } from './hebarYardKit'
import { sign, type Sign } from './hebarYardTex'

const SITE = { west: -120, east: 113, north: -85, south: 75 }
const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** the site, flat, with the lawn left open, falling to the plain round it */
function site(bag: Bag) {
  const { west: w, east: e, north: n, south: s } = SITE
  bag.flat('land|#6b6045', rect(w, n, e, s), -0.03, rect(-LAWN.x, -LAWN.z, LAWN.x, LAWN.z))
  const corners: P[] = [[w, n], [e, n], [e, s], [w, s]]
  const out: P[] = [[w - 20, n - 20], [e + 20, n - 20], [e + 20, s + 20], [w - 20, s + 20]]
  corners.forEach((c, i) => {
    const j = (i + 1) % 4
    bag.quad('land|#625a38', up(c, -0.03), up(corners[j], -0.03), up(out[j], -0.62), up(out[i], -0.62))
  })
  // patches of olive grass on the dry earth
  for (const [x, z, r] of [[-104, 46, 9], [-99, -52, 11], [94, 52, 10], [88, -68, 8], [-40, 74, 6], [20, 72, 5], [-112, 6, 5], [52, -76, 7]]) {
    bag.flat('land|#68603e', range(0, 6.28, 0.3).slice(1).map((a): P => [x + r * (1 + 0.3 * Math.sin(a * 3)) * Math.cos(a), z + 0.45 * r * Math.sin(a)]), -0.018)
  }
}

/** the flat arc of the artificial turf behind a goal */
const dee = (side: number, far: number): P[] => range(-36, 36, 2).map((z) => [side * (LAWN.x + (far - LAWN.x) * (1 - Math.abs(z / 36) ** 2.4) ** 0.56), z])

/** a flat strip `from`..`to` metres outwards of a D's arc */
function rim(bag: Bag, key: string, side: number, far: number, from: number, to: number, y: number) {
  const points = dee(side, far)
  const push = ([x, z]: P, m: number): P => {
    const [dx, dz] = [x - side * LAWN.x, z]
    const len = Math.hypot(dx, dz) || 1
    return [x + dx / len * m, z + dz / len * m]
  }
  for (let i = 1; i < points.length; i++) {
    const [a, b] = [points[i - 1], points[i]]
    bag.quad(key, up(push(a, from), y), up(push(b, from), y), up(push(b, to), y), up(push(a, to), y))
  }
}

function field(bag: Bag) {
  // the brown-green ring inside the walls, one piece each side of the lawn
  const right = arc(CURVE.ends[0], CURVE.ends[1], FRONT - 0.3)
  bag.flat('track|#6b6840', [[LAWN.x, -RING], ...right, [LAWN.x, 41.3]], -0.02)
  bag.flat('track|#6b6840', [[-LAWN.x, 41.3], [-62.9, 41.3], ...LEFT.map((r) => r.p).reverse(), [-LAWN.x, -RING]], -0.02)
  for (const [side, far] of [[1, 79.5], [-1, 80.5]]) {
    bag.flat('mark|#2c8f63', dee(side, far), -0.012)
    rim(bag, 'mark|#bdb9a8', side, far, 0, 0.35, -0.01)
    rim(bag, 'mark|#a08c68', side, far, 2.6, 4.4, -0.012)
  }
  bag.flat('mark|#2c8f63', rect(-24, LAWN.z, 26, 41), -0.008)
  bag.flat('mark|#3b7a3c', rect(-LAWN.x, -RING, LAWN.x, -LAWN.z), -0.006)
}

/** one row of boards, standing on the ground, read from the pitch */
function boards(bag: Bag) {
  const keys: Sign[] = ['club', 'town', 'year', 'city', 'ground', 'crest']
  let n = 0
  const run = (from: P, to: P, count: number) => {
    const [dx, dz] = [(to[0] - from[0]) / count, (to[1] - from[1]) / count]
    const len = Math.hypot(dx, dz)
    // away from the pitch
    const [ox, oz] = [-dz / len * 0.04, dx / len * 0.04]
    const sgn = ox * from[0] + oz * from[1] > 0 ? 1 : -1
    for (let i = 0; i < count; i++) {
      const p: P = [from[0] + dx * i + dx * 0.004, from[1] + dz * i + dz * 0.004]
      const q: P = [from[0] + dx * (i + 0.996), from[1] + dz * (i + 0.996)]
      sign(bag, keys[n++ % keys.length], up(p, 0.02), up(q, 0.02), up(q, 1.02), up(p, 1.02))
      const [u, v]: P[] = [[p[0] + ox * sgn, p[1] + oz * sgn], [q[0] + ox * sgn, q[1] + oz * sgn]]
      bag.quad('flat|#55655e', up(u, 0), up(v, 0), up(v, 1.02), up(u, 1.02))
      for (const s of [u, v]) bag.beam(DARK, up(s, 0), up(s, 1.04), 0.06)
    }
  }
  run([57, 39.6], [-57, 39.6], 16)
  run([58.5, -33], [58.5, 33], 9)
  run([-58.5, 33], [-58.5, -33], 9)
}

/** the grey lane round the oval, the parking strip and the red walk in front of the club building */
function paving(bag: Bag) {
  const middle: P[] = [[-60, 68], [60, 68], [86, 60], [101, 40], [106, 0], [101, -40], [88, -62], [62, -75], [-62, -75], [-92, -58], [-108, -32], [-113, 0], [-108, 32], [-90, 56], [-60, 68]]
  const path = new CurvePath<Vector3>()
  for (let i = 1; i < middle.length; i++) path.add(new LineCurve3(new Vector3(middle[i - 1][0], 0, middle[i - 1][1]), new Vector3(middle[i][0], 0, middle[i][1])))
  const points = path.getSpacedPoints(300)
  const edge = (i: number, d: number): P => {
    const [a, b] = [points[(i + points.length - 2) % (points.length - 1)], points[(i + 1) % (points.length - 1)]]
    const len = Math.hypot(b.x - a.x, b.z - a.z)
    return [points[i].x - (b.z - a.z) / len * d, points[i].z + (b.x - a.x) / len * d]
  }
  for (let i = 1; i < points.length; i++) bag.quad('track|#77797b', up(edge(i - 1, -2), -0.022), up(edge(i, -2), -0.022), up(edge(i, 2), -0.022), up(edge(i - 1, 2), -0.022))
  bag.flat('mark|#7b7d7f', rect(-20, -82, 28, -69), -0.018)
  for (let x = -20; x <= 28; x += 2.5) for (const [z0, z1] of [[-82, -77.5], [-73.5, -69]]) bag.flat('mark|#d4d6d2', rect(x - 0.06, z0, x + 0.06, z1), -0.014)
  bag.flat('mark|#94564a', rect(-60, -69, 30, -66), -0.016)
  for (let x = -59; x < 30; x += 1.5) bag.flat('mark|#7d463d', rect(x, -69, x + 0.06, -66), -0.012)
}

/** the fence round the site and the green gate of the entrance beside the main stand */
function enclosure(bag: Bag) {
  const { west: w, east: e, north: n, south: s } = SITE
  const ring: P[] = [[w + 1, n + 1], [e - 1, n + 1], [e - 1, s - 1], [w + 1, s - 1], [w + 1, n + 1]]
  fence(bag, ring.map((p) => up(p, -0.03)), 1.8, { key: 'flat|#a9aea9', bars: 0.6, post: 3 })
  const [x, z] = [62, -52]
  for (const [a, b] of [[47, x - 4], [x + 4, 72]]) fence(bag, [[a, 0, z], [b, 0, z]], 1.9, { key: 'flat|#a9aea9', bars: 0.3, post: 3 })
  for (const k of [-1, 1]) {
    block(bag, WHITE, x + k * 4.25 - 0.25, x + k * 4.25 + 0.25, -0.03, 4.3, z - 0.25, z + 0.25)
    // the two leaves of the gate
    fence(bag, [[x + k * 4, 0.05, z], [x + k * 0.05, 0.05, z]], 2.2, { key: GREEN, bars: 0.2, post: 1.95, thick: 0.1 })
  }
  block(bag, GREEN, x - 4.1, x + 4.1, 3.28, 4.22, z - 0.08, z + 0.08)
  for (const k of [-1, 1]) {
    const [a, b, f] = [x - k * 4, x + k * 4, z + k * 0.1]
    sign(bag, 'gate', [a, 3.3, f], [b, 3.3, f], [b, 4.2, f], [a, 4.2, f])
  }
}

export function buildGround(bag: Bag) {
  site(bag)
  field(bag)
  boards(bag)
  paving(bag)
  enclosure(bag)
}
