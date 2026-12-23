import { type BufferGeometry, CatmullRomCurve3, ClampToEdgeWrapping, Path as ShapePath, Shape, ShapeGeometry, Vector3 } from 'three'
import { rng } from '../rng'
import { stadium } from '../store'
import { type Path, whole } from './band'
import { paint } from './canvasTextures'
import { type Bag, paths } from './spartakFarKit'

type P = [x: number, z: number]

const Y = { earth: 0.01, sand: 0.018, track: 0.02, line: 0.028 }
const LAWN = stadium.dressing?.turf ?? { x: 55, z: 36 }
const SAND = { x0: 57.3, x1: 69, z0: -20, z1: 20 }
const SMALL = { x0: -69, x1: -54.5, z0: -20, z1: 19.2 }
// the two sides of the running track, traced point by point off the satellite, clockwise from halfway on the main side
const TRACK: [outer: P, inner: P][] = [
  [[21.2, -43], [21.2, -37]], [[46.2, -43], [46.2, -37]], [[50.4, -42.6], [51.7, -37]], [[54.6, -41.5], [55.8, -35.3]],
  [[59.6, -39.5], [59.6, -33.2]], [[64.2, -36.2], [63.3, -30.3]], [[68.3, -32], [65.8, -26]], [[72, -26], [68.8, -22]],
  [[74.6, -21], [71.25, -17.8]], [[76.25, -16], [72.2, -14.5]], [[77.1, -12], [72.7, -12]], [[78.3, -5.8], [73.3, -7.8]],
  [[78.6, -1], [73.5, 0]], [[78.2, 9.4], [73.2, 7]], [[75.9, 18.5], [71.8, 14]], [[72.7, 24.4], [69.5, 20.3]],
  [[70.5, 29.8], [66.4, 26.2]], [[66.8, 34.4], [63.2, 30.7]], [[62.7, 38], [58.6, 34.4]], [[58.6, 39.8], [55, 36.2]],
  [[54, 42.7], [48.6, 37.2]], [[-56, 42.7], [-54.5, 37.2]], [[-61.4, 40.7], [-59.5, 36.2]], [[-65.9, 38.5], [-64, 33.9]],
  [[-70.5, 34.4], [-68.6, 29.4]], [[-74.5, 29.8], [-72.3, 24.4]], [[-78.2, 24.4], [-75.5, 18.5]], [[-80.9, 18.5], [-76.8, 14]],
  [[-82.5, 9.4], [-77.5, 9.4]], [[-83, 0], [-78.5, 0]], [[-82.5, -5.7], [-78.1, -7.8]], [[-81.25, -12.8], [-76.7, -16]],
  [[-79.2, -19], [-73.75, -23.6]], [[-76.5, -25.7], [-70.8, -28.6]], [[-72.9, -31.6], [-66.7, -32.8]], [[-68.3, -36.2], [-62.5, -34.8]],
  [[-63.3, -39.5], [-56, -36.5]], [[-52, -42.6], [-50, -37]], [[-17, -43], [-17, -37]], [[-16.9, -43.8], [-16.9, -37]],
  [[21.1, -43.8], [21.1, -37]],
]
/** the traced points joined by curves where they are close, so the bends are not polygons */
const RING = TRACK.flatMap((pair, k): [P, P][] => {
  const around = [-1, 0, 1, 2].map((i) => TRACK[(k + i + TRACK.length) % TRACK.length])
  const span = Math.hypot(around[2][0][0] - pair[0][0], around[2][0][1] - pair[0][1])
  if (span > 9 || span < 1) return [pair]
  const curves = [0, 1].map((side) => new CatmullRomCurve3(around.map((p) => new Vector3(p[side][0], 0, p[side][1])), false, 'centripetal'))
  return [0, 1, 2, 3].map((i) => {
    const [o, inner] = curves.map((c) => c.getPoint((1 + i / 4) / 3))
    return [[o.x, o.z], [inner.x, inner.z]]
  })
})
/** the sprint straight on the canopy side is twice as wide and ends square */
const WIDE = { x0: -56, x1: 54, z: 47.8 }

const flat = (outline: P[], y: number, holes: P[][] = []) => {
  const shape = new Shape()
  const trace = (into: ShapePath, points: P[]) => points.forEach(([x, z], i) => (i ? into.lineTo(x, -z) : into.moveTo(x, -z)))
  trace(shape, outline)
  for (const hole of holes) {
    const path = new ShapePath()
    trace(path, hole)
    shape.holes.push(path)
  }
  return new ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y, 0)
}
const rect = (x0: number, x1: number, z0: number, z1: number): P[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]

export function buildGround(bag: Bag) {
  const edge = paths(whole(['N', 'NE', 'E', 'SE', 'S', 'SW', 'NW']), 0.35).flatMap((p: Path) => p.map(([x, z]): P => [x, z]))
  bag.add('earth', earthUV(flat(edge, Y.earth, [rect(-LAWN.x, LAWN.x, -LAWN.z, LAWN.z)])))

  // a quad from each pair of points to the next, so no triangulation can cut across the ring
  RING.forEach(([o, i], k) => {
    const [p, q] = RING[(k + 1) % RING.length]
    bag.add('track', flat([o, p, q, i], Y.track))
  })
  bag.add('track', flat(rect(WIDE.x0, WIDE.x1, 42.7, WIDE.z), Y.track))

  const line = (a: P, b: P, width = 0.07, name = 'lane') =>
    bag.beam(name, new Vector3(a[0], Y.line, a[1]), new Vector3(b[0], Y.line, b[1]), width, 0.004)
  for (const t of [0.25, 0.5, 0.75]) {
    // the lines run straight past the officials' platform, where only the red widens
    const lane = RING.map(([o, i]): P => [i[0] + (o[0] - i[0]) * t, i[1] + (Math.max(o[1], -43) - i[1]) * t])
    lane.forEach((p, k) => line(p, lane[(k + 1) % lane.length]))
  }
  for (const z of [44, 45.3, 46.6]) line([WIDE.x0 + 1, z], [WIDE.x1 - 1, z])
  const outline = (points: P[], width?: number, name?: string) => points.forEach((p, k) => line(p, points[(k + 1) % points.length], width, name))
  // the white boxes of the jumping pits before the main building
  for (const box of [rect(-34, -23.5, -42.6, -38), rect(-30, -26.5, -42.6, -40.6), rect(-8.5, -2, -42, -38.6)]) outline(box, 0.1, 'marking')

  bag.add('sand', flat(rect(SAND.x0, SAND.x1, SAND.z0, SAND.z1), Y.sand))
  bag.add('turf', flat(rect(SMALL.x0, SMALL.x1, SMALL.z0, SMALL.z1), Y.sand))
  outline(rect(SMALL.x0 + 0.4, SMALL.x1 - 0.4, SMALL.z0 + 0.4, SMALL.z1 - 0.4), 0.1, 'marking')

  // one goal stands on the small pitch, one lies on its face across the near end
  const tube = (a: [number, number, number], b: [number, number, number]) => bag.beam('white', a, b, 0.1)
  const [gx, gz] = [-67.8, 12]
  for (const z of [gz - 3, gz + 3]) {
    tube([gx, 0, z], [gx, 2, z])
    tube([gx, 2, z], [gx - 0.7, 1.9, z])
    tube([gx - 0.7, 1.9, z], [gx - 1.6, 0.05, z])
  }
  tube([gx, 2, gz - 3], [gx, 2, gz + 3])
  tube([gx - 1.6, 0.05, gz - 3], [gx - 1.6, 0.05, gz + 3])
  for (const x of [-68.8, -61.5]) tube([x, 0.08, -20.6], [x, 0.08, -18])
  tube([-68.8, 0.08, -20.6], [-61.5, 0.08, -20.6])
}

const EARTH = { x: 104, z: 66 }

export function earthUV(g: BufferGeometry) {
  const uv = g.getAttribute('uv')
  const pos = g.getAttribute('position')
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) / EARTH.x + 1) / 2, (1 - pos.getZ(i) / EARTH.z) / 2)
  return g
}

/** dry earth, grass patches and grit in one map fitted to the whole bowl */
export function earthTexture() {
  const [w, h] = [4096, 2560]
  const rand = rng(1918)
  const map = paint(w, h, (g) => {
    g.fillStyle = '#9b8c76'
    g.fillRect(0, 0, w, h)
    const tones = ['rgba(185,168,139,0.42)', 'rgba(116,103,87,0.36)', 'rgba(87,106,65,0.43)']
    for (let i = 0; i < 980; i++) {
      const [x, y, r] = [rand() * w, rand() * h, 22 + rand() ** 2 * 170]
      const blot = g.createRadialGradient(x, y, 0, x, y, r)
      blot.addColorStop(0, tones[i % tones.length])
      blot.addColorStop(1, 'rgba(0,0,0,0)')
      g.fillStyle = blot
      g.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 1700; i++) {
      const [x, y] = [rand() * w, rand() * h]
      for (let n = 0; n < 20; n++) {
        g.fillStyle = rand() < 0.5 ? '#61673b' : '#7b8051'
        g.fillRect(x + (rand() - 0.5) * 55, y + (rand() - 0.5) * 35, 1.6, 2 + rand() * 4)
      }
    }
    for (let i = 0; i < 56000; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(55,48,38,0.36)' : 'rgba(210,198,170,0.4)'
      g.fillRect(rand() * w, rand() * h, 1.5, 1.5)
    }
  })
  map.wrapS = map.wrapT = ClampToEdgeWrapping
  return map
}
