import { BufferGeometry, Color, Float32BufferAttribute } from 'three'
import { MASTS } from '../demo/pirin'
import { rowHeight, tierTop } from '../stadium/geometry'
import { FAR, HOUSE, MAIN, NEAR, PIVOT, range } from './pirinYardKit'

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t))
  return c * c * (3 - 2 * c)
}
const lerp = (stops: [number, number][], x: number) => {
  const i = stops.findIndex(([u]) => u > x)
  if (i <= 0) return stops[i ? stops.length - 1 : 0][1]
  const [[x0, y0], [x1, y1]] = [stops[i - 1], stops[i]]
  return y0 + (y1 - y0) * smooth((x - x0) / (x1 - x0))
}
/** the road's height behind the main stand, and how far the hill climbs over it */
const base = (x: number) => lerp([[-132, -0.65], [-100, 3], [-47, MAIN.road], [110, MAIN.road], [145, -0.65]], x)
const climb = (x: number) => lerp([[-132, 0], [-100, 1.5], [-47, 7], [0, 10], [45, 15], [105, 15], [145, 0]], x)

export function hillHeight(x: number, z: number) {
  if (z <= MAIN.back) {
    const crest = base(x) + climb(x) * smooth((MAIN.back - z) / 42) + Math.sin(x * 0.07) * Math.sin(z * 0.09) * 1.6 * smooth((MAIN.back - z) / 20)
    return crest + (-0.65 - crest) * smooth((-118 - z) / 62)
  }
  let h = base(x) * smooth(x < 0 ? (-50 - z) / 18 : (-12 - z) / 34) - 0.15
  // the mast behind the bend stands on a level spot
  const [mx, mz] = MASTS.feet[1]
  h += (13 - h) * smooth((8 - Math.hypot(x - mx, z - mz)) / 4)
  // never up through the steps, the walk or the house
  const [dx, dz] = [x - PIVOT.x, z - PIVOT.z]
  const [r, deg] = [Math.hypot(dx, dz) - 34.6, Math.atan2(dz, dx) * 180 / Math.PI]
  if (x > MAIN.to - 0.1 && deg > NEAR.from - 12 && deg < -13 && dz < 0) {
    const part = deg < HOUSE.to ? NEAR : FAR
    if (r < part.front + 2.2) return -0.15
    if (r < part.back + 0.5) return Math.min(h, rowHeight(part.t, Math.max(0, Math.floor((r - part.t.d0) / part.t.rowDepth) - 2)) - 0.8)
    if (deg < HOUSE.to && r < part.back + HOUSE.depth + 1) return Math.min(h, 5.5)
    if (r < part.back + 2.5) return Math.min(h, tierTop(part.t))
  }
  return h
}

const GREENS = ['#34452a', '#4d5a30', '#66683a'].map((c) => new Color(c))
const SAND = new Color('#8a7355')
const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const noise = (x: number, z: number) => {
  const [i, j] = [Math.floor(x), Math.floor(z)]
  const [u, v] = [smooth(x - i), smooth(z - j)]
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}

/** dark and olive grass in patches, bare earth along the road, a path slanting up and here and there on the slope */
function tone(x: number, z: number, out: Color) {
  const n = noise(x / 13, z / 11) * 0.65 + noise(x / 4, z / 4) * 0.35
  out.copy(GREENS[0]).lerp(GREENS[1], smooth((n - 0.3) * 4)).lerp(GREENS[2], smooth((n - 0.55) * 5))
  const road = smooth((4 - Math.abs(z + 69)) / 2)
  const path = smooth((3 - Math.abs(z + 76 - (x - 80) * 0.32 + Math.sin(x * 0.1) * 3)) / 2) * smooth((x - 40) / 20)
  const bare = smooth((noise(x / 9 + 7, z / 7) - 0.68) * 6)
  return out.lerp(SAND, Math.max(road, path, bare) * 0.85)
}

/** the hill as one smooth sheet: the main stand's ground is left out and its edges are closed down to the ground */
export function hillGeometry() {
  const xs = [...range(-140, MAIN.from, 2.2), ...range(MAIN.from, MAIN.to, 2.2).slice(1), ...range(MAIN.to, 146, 2).slice(1)]
  const zs = [...range(-182, MAIN.back, 2.4), ...range(MAIN.back, -16, 2).slice(1)]
  const pos: number[] = []
  const colour: number[] = []
  const index: number[] = []
  const c = new Color()
  const vertex = (x: number, y: number, z: number) => {
    pos.push(x, y, z)
    tone(x, z, c)
    colour.push(c.r, c.g, c.b)
    return pos.length / 3 - 1
  }
  const grid = zs.map((z) => xs.map((x) => vertex(x, hillHeight(x, z), z)))
  const main = (x: number, z: number) => x >= MAIN.from && x < MAIN.to && z >= MAIN.back
  for (let j = 1; j < zs.length; j++) {
    for (let i = 1; i < xs.length; i++) {
      if (main(xs[i - 1], zs[j - 1])) continue
      const [a, b, d, e] = [grid[j - 1][i - 1], grid[j - 1][i], grid[j][i], grid[j][i - 1]]
      // where it lies flat under the site's own ground there is nothing to draw
      if (zs[j] > -60 && [a, b, d, e].every((v) => pos[v * 3 + 1] < -0.1)) continue
      index.push(a, e, b, b, e, d)
    }
  }
  const skirt = (line: [number, number][]) => {
    for (let i = 1; i < line.length; i++) {
      const [[x0, z0], [x1, z1]] = [line[i - 1], line[i]]
      const from = colour.length
      const [a, b, d, e] = [vertex(x0, -0.05, z0), vertex(x1, -0.05, z1), vertex(x1, hillHeight(x1, z1), z1), vertex(x0, hillHeight(x0, z0), z0)]
      // a steep face, in the shade of the slope over it
      for (let k = from; k < colour.length; k++) colour[k] *= 0.5
      index.push(a, b, d, a, d, e)
    }
  }
  skirt(xs.filter((x) => x >= MAIN.from && x <= MAIN.to).map((x) => [x, MAIN.back]))
  for (const edge of [MAIN.from, MAIN.to]) skirt(zs.filter((z) => z >= MAIN.back).map((z) => [edge, z]))
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new Float32BufferAttribute(colour, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}
