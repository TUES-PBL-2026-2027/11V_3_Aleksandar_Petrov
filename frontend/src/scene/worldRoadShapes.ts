import { once, type Road, type World } from './worldData'
import { densify, drape, lay, normals, ownGround, ribbon, smooth, type Point } from './worldDrape'

const CELL = 24
const DASH_WIDTH = 6.4
const EDGE_WIDTH = 7

/** is this spot on the asphalt of a street that runs another way than `dir` */
function crossings(streets: { road: Road; line: Point[] }[]) {
  const grid = new Map<string, [number, Point, Point, number][]>()
  streets.forEach(({ road, line }, id) => line.slice(1).forEach((b, i) => {
    const a = line[i]
    const half = road.width / 2
    for (let x = Math.floor((Math.min(a[0], b[0]) - half) / CELL); x <= Math.floor((Math.max(a[0], b[0]) + half) / CELL); x++)
      for (let z = Math.floor((Math.min(a[1], b[1]) - half) / CELL); z <= Math.floor((Math.max(a[1], b[1]) + half) / CELL); z++) {
        const key = `${x},${z}`
        if (!grid.has(key)) grid.set(key, [])
        grid.get(key)!.push([id, a, b, half])
      }
  }))
  return (id: number, [x, z]: Point, [dx, dz]: Point) => (grid.get(`${Math.floor(x / CELL)},${Math.floor(z / CELL)}`) ?? []).some(([other, a, b, half]) => {
    if (other === id) return false
    const [u, w] = [b[0] - a[0], b[1] - a[1]]
    const long = Math.hypot(u, w) || 1
    if (Math.abs(dx * w - dz * u) / long < 0.3) return false
    const t = Math.min(1, Math.max(0, ((x - a[0]) * u + (z - a[1]) * w) / (long * long)))
    return Math.hypot(x - a[0] - u * t, z - a[1] - w * t) < half + 1
  })
}

export const roadGeometry = once((world: World) => {
  const layers = { paths: drape(world, 0.04), pavement: drape(world, 0.06), kerb: drape(world, 0.08), asphalt: drape(world, 0.1), rails: drape(world, 0.11), lines: drape(world, 0.13) }
  const own = ownGround(world)

  const roads = world.roads.filter((r) => r.kind !== 'water').map((road) => ({ road, line: smooth(road.line) }))
  const streets = roads.filter(({ road }) => road.kind === 'street')
  const crossed = crossings(streets)

  /** paint on the road: it stops where another street crosses */
  const mark = (id: number, line: Point[], shift: number, dashed: boolean) => {
    const points = densify(line, 2)
    const side = normals(points)
    const spots = points.map(([x, z], i): Point => [x + side[i][0] * shift, z + side[i][1] * shift])
    const open = spots.map((p, i) => {
      const [a, b] = [spots[Math.max(0, i - 1)], spots[Math.min(spots.length - 1, i + 1)]]
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return !crossed(id, p, [(b[0] - a[0]) / d, (b[1] - a[1]) / d]) && !own.on(p[0], p[1])
    })
    let along = 0
    for (let i = 0; i + 1 < points.length; i++) {
      const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
      // the third number tells the shader whether it is dashed
      if (open[i] && open[i + 1]) ribbon([points[i], points[i + 1]], 0.3, (quad) => layers.lines.add(quad.map((v) => [v[0], v[1], v[2], v[3], dashed ? 1 : 0])), { shift, start: along })
      along += length
    }
  }

  roads.forEach(({ road, line }) => {
    const { kind, width, main } = road
    if (kind === 'rail') lay(own, layers.rails, line, width + 1.4)
    else if (kind === 'path') lay(own, layers.paths, line, width + 0.6)
    else if (kind === 'pavement') lay(own, layers.pavement, line, width, true)
    else {
      if (width > 4.5) {
        lay(own, layers.pavement, line, width + (main ? 5.5 : 3.6), true)
        lay(own, layers.kerb, line, width + 0.5, true)
      }
      lay(own, layers.asphalt, line, width, true)
    }
  })
  streets.forEach(({ road: { width, main }, line }, id) => {
    if (width <= DASH_WIDTH) return
    mark(id, line, 0, true)
    if (main && width >= EDGE_WIDTH) for (const side of [-1, 1]) mark(id, line, side * (width / 2 - 0.35), false)
  })

  return Object.fromEntries(Object.entries(layers).map(([name, layer]) => [name, layer.build()])) as Record<keyof typeof layers, ReturnType<ReturnType<typeof drape>['build']>>
})
