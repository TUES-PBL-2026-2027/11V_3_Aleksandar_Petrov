import { LAWN, WALL } from '../demo/bonchuk'
import { fence, range, up } from './hebarYardKit'
import type { Bag, P } from './ivayloYardKit'
import { sign, type Sign } from './bonchukYardTex'

const SITE = { west: -128, east: 125, north: -92, south: 84 }
const rect = (x0: number, z0: number, x1: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

/** the outline `m` metres outside the lawn, closed */
function oval(m: number) {
  const points = [LAWN.right, LAWN.left].flatMap((x, side) => range(-0.5, 0.5, 1 / 48).map((i): P => {
    const t = (i + side) * Math.PI
    return [x + (LAWN.r + m) * Math.cos(t), LAWN.z + (LAWN.r + m) * Math.sin(t)]
  }))
  return points
}

function band(bag: Bag, key: string, from: number, to: number, y: number) {
  const [a, b] = [oval(from), oval(to)]
  for (let i = 0; i < a.length; i++) {
    const j = (i + 1) % a.length
    bag.quad(key, up(a[i], y), up(a[j], y), up(b[j], y), up(b[i], y))
  }
}

function field(bag: Bag) {
  const { west: w, east: e, north: n, south: s } = SITE
  bag.flat('land|#776a46', rect(w, n, e, s), -0.04, oval(LAWN.track))
  const corners: P[] = [[w, n], [e, n], [e, s], [w, s]]
  const out: P[] = [[w - 20, n - 20], [e + 20, n - 20], [e + 20, s + 20], [w - 20, s + 20]]
  corners.forEach((c, i) => {
    const j = (i + 1) % 4
    bag.quad('land|#5d5a36', up(c, -0.04), up(corners[j], -0.04), up(out[j], -0.62), up(out[i], -0.62))
  })
  band(bag, 'track|#b0392f', 0, LAWN.track, -0.02)
  // six lanes and a pale kerb each side
  for (let i = 0; i <= 6; i++) band(bag, 'mark|#dcd8d0', (LAWN.track - 0.07) * (i / 6), (LAWN.track - 0.07) * (i / 6) + 0.07, -0.014)
  band(bag, 'mark|#c4bfb1', -0.16, 0, -0.012)
  band(bag, 'mark|#c4bfb1', LAWN.track, LAWN.track + 0.16, -0.012)
  // olive grass on the dry earth
  for (const [x, z, r] of [[-77, 28, 4], [-78, -30, 5], [78, 30, 5], [80, -28, 4], [-30, -46, 3], [52, -46, 3], [-108, 48, 9], [-101, -55, 11], [100, 55, 10], [88, -74, 8], [-40, 74, 6], [20, 75, 5], [-118, 14, 5], [60, -84, 6]]) {
    bag.flat('land|#66643a', range(0, 6.28, 0.3).slice(1).map((a): P => [x + r * (1 + 0.3 * Math.sin(a * 3)) * Math.cos(a), z + 0.5 * r * Math.sin(a)]), -0.03)
  }
  // the asphalt along the wall of the main side
  bag.flat('mark|#5f6163', rect(-46, WALL.main + 0.02, 46, WALL.main + 1.5), -0.022)
}

/** one row of boards along the far wall and two leaning ones behind each goal */
function boards(bag: Bag) {
  const keys: Sign[] = ['boardClub', 'boardTown', 'boardCrest', 'boardYear', 'boardCity']
  const z = 43.6
  const count = 14
  const width = 92 / count
  for (let i = 0; i < count; i++) {
    const x = 46 - i * width
    const [a, b] = [x - 0.03, x - width + 0.03]
    sign(bag, keys[i % keys.length], [a, 0.03, z], [b, 0.03, z], [b, 1.03, z], [a, 1.03, z], [0, 1], width - 0.06)
    bag.quad('flat|#59616c', [a, 0, z + 0.04], [b, 0, z + 0.04], [b, 1.04, z + 0.04], [a, 1.04, z + 0.04])
  }
  for (const side of [-1, 1]) for (const [mid, key] of [[-9, 'boardClub'], [9, 'boardTown']] as const) {
    const [x, lean] = [side * 58, side * 0.45]
    // left to right as the pitch sees it
    const [a, b] = [mid - side * 3, mid + side * 3]
    sign(bag, key, [x, 0.02, a], [x, 0.02, b], [x + lean, 0.87, b], [x + lean, 0.87, a], [0, 1], 6.2)
    const behind = side * 0.04
    bag.quad('flat|#20308f', [x + behind, 0, a], [x + behind, 0, b], [x + lean + behind, 0.87, b], [x + lean + behind, 0.87, a])
  }
}

/** the square on the street side, the earth road round to the +x gate and the fence round the site */
function outside(bag: Bag) {
  bag.flat('mark|#66686a', rect(-32, -90, 42, -72.5), -0.022)
  for (let x = -28; x <= 38; x += 2.8) bag.flat('mark|#c9cbc6', rect(x - 0.06, -89, x + 0.06, -84.5), -0.014)
  const road: P[] = [[42, -86], [62, -85], [80, -76], [94, -66], [104, -52], [111, -34], [114, -14], [110, -3], [101, -0.5]]
  const edge = (i: number, m: number): P => {
    const [a, b] = [road[Math.max(0, i - 1)], road[Math.min(road.length - 1, i + 1)]]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [road[i][0] - ((b[1] - a[1]) / len) * m, road[i][1] + ((b[0] - a[0]) / len) * m]
  }
  for (let i = 1; i < road.length; i++) bag.quad('track|#8d7a58', up(edge(i - 1, -2.2), -0.018), up(edge(i, -2.2), -0.018), up(edge(i, 2.2), -0.018), up(edge(i - 1, 2.2), -0.018))
  const { west: w, east: e, north: n, south: s } = SITE
  const ring: P[] = [[w + 1, n + 1], [e - 1, n + 1], [e - 1, s - 1], [w + 1, s - 1], [w + 1, n + 1]]
  fence(bag, ring.map((p) => up(p, -0.04)), 1.6, { key: 'flat|#9aa09c', bars: 0.8, post: 3 })
}

export function buildGround(bag: Bag) {
  field(bag)
  boards(bag)
  outside(bag)
}
