import { ShapeUtils, Vector2 } from 'three'
import { COVER, once, type World } from './worldData'
import { densify, drape, inside, lay, normals, ownGround, ribbon, smooth, type Point } from './worldDrape'

/** the land cover only says "water" per 23 m square, good enough for the sea, the Danube and the reservoirs: this many of them in one piece */
const OPEN_CELLS = 300
/** metres over which a river goes from its mapped width to the plain line */
const TAPER = 260

/** which squares of the land cover are open water */
function openWater(cover: Uint8Array) {
  const n = COVER.size
  const open = new Uint8Array(n * n)
  const seen = new Uint8Array(n * n)
  cover.forEach((kind, start) => {
    if (kind !== 6 || seen[start]) return
    const piece = [start]
    seen[start] = 1
    for (let k = 0; k < piece.length; k++) {
      const a = piece[k]
      for (const b of [a % n ? a - 1 : -1, a % n < n - 1 ? a + 1 : -1, a - n, a + n]) {
        if (b >= 0 && b < n * n && cover[b] === 6 && !seen[b]) {
          seen[b] = 1
          piece.push(b)
        }
      }
    }
    if (piece.length >= OPEN_CELLS) for (const i of piece) open[i] = 255
  })
  return open
}

/** a river's line where the mapped water ends: as wide as the water was there, narrowing slowly */
function widths(rings: Point[][], lines: { line: Point[]; width: number }[]) {
  const wet = (x: number, z: number) => rings.some((ring) => inside(ring, x, z))
  const ends: { at: Point; wide: number; width: number }[] = []
  const drawn = lines.map(({ line, width }) => {
    const points = densify(line, 8)
    const side = normals(points)
    const water = points.map(([x, z]) => wet(x, z))
    points.forEach((p, i) => {
      // the last points in the water before it stops
      if (!water[i] || (water[i - 1] !== false && water[i + 1] !== false)) return
      const k = Math.min(points.length - 1, Math.max(0, i + (water[i + 1] === false ? -1 : 1)))
      const at = water[k] ? points[k] : p
      const [nx, nz] = side[water[k] ? k : i]
      const long = Math.hypot(nx, nz)
      let wide = 0
      for (const way of [1, -1]) for (let d = 1; d < 100 && wet(at[0] + way * nx / long * d, at[1] + way * nz / long * d); d++) wide++
      // a chord this long runs along another river that this one flows into
      if (wide > width && wide < 90) ends.push({ at: p, wide, width })
    })
    return { points, water, width }
  })
  return drawn.map(({ points, water, width }) => ({
    points,
    widths: points.map(([x, z], i) => water[i] ? width : Math.max(width, ...ends.filter((e) => e.width === width).map((e) => {
      const t = Math.min(1, Math.hypot(x - e.at[0], z - e.at[1]) / TAPER)
      return e.wide + (width - e.wide) * t * t * (3 - 2 * t)
    }))),
  }))
}

/** the rivers and streams of the map, with the width to draw them */
export const waterLines = once((world: World) => widths(
  world.areas.filter((a) => a.kind === 'water').map((a) => a.ring),
  world.roads.filter((r) => r.kind === 'water').map((r) => ({ line: smooth(r.line, 20), width: r.width })),
))

export const waterGeometry = once((world: World) => {
  const own = ownGround(world)
  const water = drape(world, 0.09)
  const banks = drape(world, 0.03)
  const rings = world.areas.filter((a) => a.kind === 'water').map((a) => a.ring)

  for (const ring of rings) {
    const outline = ring.map(([x, z]) => new Vector2(x, z))
    for (const face of ShapeUtils.triangulateShape(outline, [])) own.clear(water)(face.map((i) => [ring[i][0], ring[i][1], 0, 0, 0]))
    ribbon([...ring, ring[0]], 2.5, own.clear(banks))
  }
  for (const { points, widths: wide } of waterLines(world)) {
    // the water's shader has no use for metres along it
    const along = points.map(() => 0)
    lay(own, own.clear(water), points, along, wide, true)
    lay(own, own.clear(banks), points, along, wide.map((w) => w + Math.min(4, 1 + w / 4)), true)
  }

  const open = openWater(world.cover)
  const n = COVER.size
  const step = 2 * COVER.reach / n
  // the land cover ends a little before the ground does, so its last squares reach out to the edge
  const edge = world.axis[world.axis.length - 1]
  const line = (i: number) => i === 0 ? -edge : i === n ? edge : i * step - COVER.reach
  const at = (i: number, j: number) => i >= 0 && j >= 0 && i < n && j < n && open[j * n + i] > 0
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      // one square further than the water, the shore is cut out of it in the shader
      if (![-1, 0, 1].some((u) => [-1, 0, 1].some((v) => at(i + u, j + v)))) continue
      const [x0, z0, x1, z1] = [i, j, i + 1, j + 1].map(line)
      own.clear(water)([[x0, z0, 0, 0, 1], [x1, z0, 0, 0, 1], [x1, z1, 0, 0, 1], [x0, z1, 0, 0, 1]])
    }
  }
  return { water: water.build(), banks: banks.build(), open }
})
