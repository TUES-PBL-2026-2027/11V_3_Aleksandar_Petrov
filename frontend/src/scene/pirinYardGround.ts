import { CircleGeometry, Quaternion, SphereGeometry, Vector3 } from 'three'
import { STRIP, TURF_END } from '../demo/pirin'
import type { Bag, P } from './ivayloYardKit'
import { arc, at, block, DARK, FAR, fence, MAIN, NEAR, off, range, rect, RIM, STEEL, up, WHITE, YELLOW } from './pirinYardKit'

const LINE = 'mark|#d9ddd6'
const PATH = 'track|#35806a'
const PAVED = 'mark|#a9a69d'
const EDGE = { west: -118, east: 110, south: 60 }

/** the flat site, falling away gently all round */
function site(bag: Bag) {
  const land = 'land|#6f6b59'
  const grass = 'land|#4a5432'
  bag.flat(land, rect(EDGE.west, STRIP, EDGE.east, EDGE.south), -0.04)
  bag.flat(land, rect(EDGE.west, MAIN.back, MAIN.from, STRIP), -0.04)
  bag.flat(land, rect(MAIN.to, MAIN.back, EDGE.east, STRIP), -0.04)
  const [w, e, s, n] = [EDGE.west, EDGE.east, EDGE.south, MAIN.back]
  bag.quad(grass, [w, -0.04, s], [e, -0.04, s], [e + 22, -0.62, s + 30], [w - 22, -0.62, s + 30])
  bag.quad(grass, [e, -0.04, s], [e, -0.04, n], [e + 22, -0.62, n], [e + 22, -0.62, s + 30])
  bag.quad(grass, [w, -0.04, n], [w, -0.04, s], [w - 22, -0.62, s + 30], [w - 22, -0.62, n])
  const rail: P[] = [[EDGE.west, -52], [EDGE.west, EDGE.south], [EDGE.east, EDGE.south], [EDGE.east, -20]]
  fence(bag, rail.map((p) => up(p, -0.04)), 1.8, { key: STEEL, gap: 0.6, post: 3 })
}

function turf(bag: Bag) {
  const rim = RIM.map((r) => r.p).filter(([x, z]) => x >= TURF_END && z >= STRIP)
  bag.flat('land|#2b6f45', [[TURF_END, STRIP], [TURF_END, 38.55], ...rim], 0.002)
  bag.flat(LINE, rect(55, STRIP, 55.4, 38.5), 0.01)
  for (const [from, to] of [[[55.5, -7.5], [82.5, -14.13]], [[55.5, 9], [82.3, 13.7]]] as const) {
    const [dx, dz] = [to[0] - from[0], to[1] - from[1]]
    const [nx, nz] = [-dz / Math.hypot(dx, dz), dx / Math.hypot(dx, dz)]
    const strip = (key: string, a: number, b: number, y: number) =>
      bag.quad(key, [from[0] + nx * a, y, from[1] + nz * a], [to[0] + nx * a, y, to[1] + nz * a], [to[0] + nx * b, y, to[1] + nz * b], [from[0] + nx * b, y, from[1] + nz * b])
    strip(PATH, -1.7, 1.7, 0.006)
    for (const k of [-1, 1]) strip(LINE, k * 1.7, k * 2.4, 0.012)
  }
  // the white eye with curved edges and the mountain ridge in it, traced off the satellite
  const bend = (a: P, c: P, b: P) => range(0, 1, 0.08).map((t): P => [0, 1].map((i) => (1 - t) ** 2 * a[i] + 2 * t * (1 - t) * c[i] + t * t * b[i]) as P)
  const eye = [...bend([60, -6.1], [76, -11], [83.3, 0]), ...bend([83.3, 0], [76, 11.5], [60, 6.4]).slice(1)]
  bag.flat('mark|#e4e6e0', eye, 0.012)
  // the lighter grass between the eye and the wall
  const lens = [...bend([70, -8.4], [83, -11], [83.7, 0]), ...bend([83.7, 0], [83, 11], [70, 9.2]).slice(1)]
  bag.flat('mark|#3d9455', [...lens, ...eye.filter(([x]) => x >= 70).reverse()], 0.009)
  bag.flat('mark|#22705c', [[66, -3], ...bend([73.5, -8], [79, -5.5], [82.5, 0]), ...bend([82.5, 0], [79, 5], [74, 7.6]).slice(1), [66, 3.8], [69, 0.8]], 0.02)
  // the stone football on its round base
  const ring = range(0, 360, 30).slice(1).map((a): P => [59.5 + 1.5 * Math.cos(a * Math.PI / 180), 1.5 * Math.sin(a * Math.PI / 180)])
  bag.flat(WHITE, ring, 0.3)
  bag.wall(WHITE, [...ring, ring[0]], 0, 0.3)
  bag.add(WHITE, new SphereGeometry(0.6, 16, 12).translate(59.5, 0.9, 0))
  for (const [x, y, z] of [[-1, 0.2, 0], [-0.4, 0.3, 0.87], [-0.4, 0.3, -0.87], [0, 1, 0], [0.7, 0.2, 0.7], [0.7, 0.2, -0.7]]) {
    const to = new Vector3(x, y, z).normalize()
    bag.add(DARK, new CircleGeometry(0.17, 5).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), to)).translate(59.5 + to.x * 0.605, 0.9 + to.y * 0.605, to.z * 0.605))
  }
  // the spare goal
  const [c, s] = [Math.cos(0.55), Math.sin(0.55)]
  const p = (along: number, y: number, back: number): [number, number, number] => [63 + along * c - back * s, y, -28 + along * s + back * c]
  for (const x of [-3.66, 3.66]) {
    bag.beam(WHITE, p(x, 0, 0), p(x, 2.44, 0), 0.12)
    bag.beam(WHITE, p(x, 2.44, 0), p(x, 2.3, -0.8), 0.07)
    bag.beam(WHITE, p(x, 2.3, -0.8), p(x, 0, -1.6), 0.07)
    bag.beam(WHITE, p(x, 0.05, 0), p(x, 0.05, -1.6), 0.07)
  }
  bag.beam(WHITE, p(-3.72, 2.44, 0), p(3.72, 2.44, 0), 0.12)
  bag.beam(WHITE, p(-3.66, 0.05, -1.6), p(3.66, 0.05, -1.6), 0.07)
}

/** the gravel and paving outside the field wall */
function surrounds(bag: Bag) {
  for (let i = 1; i < RIM.length; i++) {
    const [a, b] = [RIM[i - 1], RIM[i]]
    const [x, z] = b.p
    const strip = (key: string, p: P, q: P) => bag.quad(key, up(a.p, -0.015), up(b.p, -0.015), up(q, -0.015), up(p, -0.015))
    if (z > 33 && x > -63 && x < 66) strip('mark|#8f887a', [a.p[0], 56], [b.p[0], 56])
    else if (x < 0 && z > -20) {
      strip('mark|#8f877a', off(a, 6), off(b, 6))
      if (i % 4 === 0) for (const d of [1.6, 3.6, 5]) {
        const [px, pz] = off(b, d)
        bag.flat('mark|#c3bfb3', rect(px - 0.55, pz - 0.55, px + 0.55, pz + 0.55), -0.005)
      }
    } else if (x > 0 && z > -14) strip(PAVED, off(a, 5), off(b, 5))
  }
  // the walk round the bend
  const wall = RIM.map((r) => r.p).filter(([x, z]) => x > 60 && z <= -14).reverse()
  const front: P[] = [...arc(NEAR.from, NEAR.to, NEAR.front), ...arc(FAR.from, FAR.to, FAR.front), at(-16, FAR.front)]
  bag.flat('mark|#aeaca4', [...wall.reverse(), [MAIN.to, -37.5], [MAIN.to, -40.6], ...front, [85, -14]], -0.01)
  // the yellow gate across it
  const gate: P[] = [[64, -39.6], [64, -34.6]]
  fence(bag, gate.map((p) => up(p, 0)), 2.2, { gap: 0.2, post: 2.5 })
}

/** the paved yard at the left end, its kiosk and the two old flights of steps */
function leftYard(bag: Bag) {
  bag.flat(PAVED, [[-84, -18], [-80, -22.6], [-72, -30.6], [-67.4, -34], [-67.4, -42], [-84, -42]], -0.008)
  block(bag, WHITE, -77.4, -74.6, 0, 2.3, -40.2, -37.8)
  block(bag, DARK, -77.7, -74.3, 2.3, 2.45, -40.5, -37.5)
  block(bag, 'glass', -74.62, -74.52, 1, 1.9, -39.8, -38.2)
  for (const [z0, z1] of [[-42, -33], [-31, -23]]) {
    for (let k = 0; k < 4; k++) {
      const x = -86 - k * 6
      block(bag, 'flat|#9c998e', x - 6, x, -0.04, 0.5 * (k + 1), z0, z1)
      block(bag, WHITE, x - 0.14, x + 0.04, 0.5 * (k + 1) - 0.1, 0.5 * (k + 1) + 0.03, z0, z1 + 0.02)
    }
  }
}

export function buildGround(bag: Bag) {
  site(bag)
  turf(bag)
  surrounds(bag)
  leftYard(bag)
  bag.box(YELLOW, [64, 2.25, -37.1], 0.14, 0.14, 5)
}
