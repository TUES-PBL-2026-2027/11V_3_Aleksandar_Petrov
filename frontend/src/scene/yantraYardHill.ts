import { MASTS } from '../demo/yantra'
import { rng } from '../rng'
import type { Bag, P, V } from './ivayloYardKit'
import { at, backOf, EDGE, range, type Seg, SEGS, topOf, up } from './yantraMainKit'

/** foot to crest, close enough that the slope reads as one meadow */
const GRASS = ['land|#4f5a39', 'land|#4e5938', 'land|#4d5838']
const PATH = 'concrete|#8f8c84'
const RETAIN = { from: -29, to: 24, height: 2 }

interface Station { seg: Seg; v: number; B: number; Y: number }
/** both sides of every change of rows, so the slope steps where the stand does */
const stations: Station[] = SEGS.flatMap((seg) => {
  const list = range(seg.from, seg.to, seg.slot === 'N' ? 4 : 3)
  if (seg.slot === 'N') list.push(...[RETAIN.from, RETAIN.to].flatMap((x) => (x > seg.from && x < seg.to ? [x - 0.01, x] : [])))
  return list.sort((a, b) => a - b).map((v) => ({ seg, v, B: backOf(seg) + 0.06, Y: topOf(seg) }))
})

/** how much of the hill is left at this x: it comes down to the flat ground towards both ends */
const fade = (x: number) => Math.min(1, Math.max(0, (96 - Math.abs(x)) / 30))
const retained = ({ seg, v }: Station) => seg.slot === 'N' && v >= RETAIN.from && v < RETAIN.to

/** the slope behind a station: path edge, foot of the grass, up to the crest and down behind it */
function section(s: Station): V[] {
  const rand = rng(Math.round((s.v + 400) * 13))
  const wall = retained(s) ? RETAIN.height : 0
  const point = (d: number, y: (f: number) => number): V => {
    const p = at(s.seg.slot, s.v, s.B + d)
    return up(p, y(fade(p[0])))
  }
  const rise = (frac: number) => (f: number) => (s.Y + wall + frac * (12 - wall)) * f + (rand() - 0.5) * 0.35 * f - 0.03 * (1 - f)
  return [point(2.5, () => s.Y + wall), point(7, rise(0.18)), point(13, rise(0.45)), point(21, rise(0.75)), point(31, rise(1)), point(40, rise(0.55)), point(52, () => -0.03)]
}

function slope(bag: Bag) {
  const sections = stations.map(section)
  for (let i = 1; i < stations.length; i++) {
    const [a, b] = [stations[i - 1], stations[i]]
    const [p, q] = [sections[i - 1], sections[i]]
    for (let k = 1; k < p.length; k++) bag.quad(GRASS[(k - 1) >> 1], p[k - 1], q[k - 1], q[k], p[k])
    const way = a.seg.gap && b.seg.gap
    const path = (s: Station, d: number, y: number) => up(at(s.seg.slot, s.v, s.B + d), y)
    // the low edge wall closes the whole back of the stand, then the path and its thin railing
    if (!way) {
      bag.quad('concrete|#a09d94', path(a, 0, 0), path(b, 0, 0), path(b, 0, b.Y + 0.6), path(a, 0, a.Y + 0.6))
      bag.beam('concrete|#b5b2a8', path(a, 0, a.Y + 0.6), path(b, 0, b.Y + 0.6), 0.24, 0.1)
    }
    bag.quad(PATH, path(a, 0, a.Y), path(b, 0, b.Y), path(b, 2.5, b.Y), path(a, 2.5, a.Y))
    if (!way) {
      bag.beam('flat|#aab0b4', path(a, 0.15, a.Y + 1.05), path(b, 0.15, b.Y + 1.05), 0.05)
      bag.beam('flat|#aab0b4', path(a, 0.15, a.Y), path(a, 0.15, a.Y + 1.05), 0.05)
    }
    const [ra, rb] = [retained(a), retained(b)]
    if (ra || rb) bag.quad('flat|#8d8f8f', path(a, 2.5, a.Y), path(b, 2.5, b.Y), path(b, 2.5, b.Y + (rb ? RETAIN.height : 0)), path(a, 2.5, a.Y + (ra ? RETAIN.height : 0)))
  }
  // both ends of the hill are closed down to the ground
  for (const i of [0, stations.length - 1]) {
    const s = stations[i]
    const line: V[] = [up(at(s.seg.slot, s.v, s.B), s.Y), ...sections[i]]
    for (let k = 1; k < line.length; k++) {
      const [a, b] = [line[k - 1], line[k]]
      bag.quad(GRASS[0], [a[0], -0.05, a[2]], [b[0], -0.05, b[2]], b, a)
    }
  }
  // the two masts on the hill stand on fenced white bases at the path's height or a little over
  for (const [x, z] of MASTS.feet.filter(([, z]) => z < 0)) {
    bag.box('concrete|#d2d0c8', [x, 6, z], 4, 12, 4)
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      bag.beam('flat|#e6e6e2', [x + dx * 2 - dz * 2, 13, z + dz * 2 - dx * 2], [x + dx * 2 + dz * 2, 13, z + dz * 2 + dx * 2], 0.07)
      for (const t of [-2, -0.7, 0.7, 2]) bag.beam('flat|#e6e6e2', [x + dx * 2 + dz * t, 12, z + dz * 2 + dx * t], [x + dx * 2 + dz * t, 13, z + dz * 2 + dx * t], 0.06)
    }
  }
}

export function buildHill(bag: Bag) {
  slope(bag)
  // the flat ground all round, closing against the track
  const site: P[] = [[-130, -128], [130, -128], [130, 122], [-130, 122]]
  bag.flat('land|#515640', site, -0.04, EDGE)
}
