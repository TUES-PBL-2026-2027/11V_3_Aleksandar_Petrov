import { bridgeBuilder, spans, wetness, type Span } from './worldBridges'
import { once, type World } from './worldData'
import { drape, lay, normals, ownGround, ribbon, type Point, type Vertex } from './worldDrape'
import { refine, ways, type Way } from './worldWays'

const CELL = 24
const DASH_WIDTH = 6.4
const EDGE_WIDTH = 7

/** is this spot on the asphalt of a street that runs another way than `dir` */
function crossings(streets: Way[]) {
  const grid = new Map<string, [number, Point, Point, number][]>()
  streets.forEach(({ line, width }, id) => line.slice(1).forEach((b, i) => {
    const a = line[i]
    const half = width[i] / 2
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

  const bridges = bridgeBuilder(world.ground)
  const wet = wetness(world)
  const roads = ways(world.roads.filter((r) => r.kind !== 'water')).map((way) => {
    const over = spans(way, wet, world.ground)
    // short pieces next to the stadium, for a sharp edge there, and on bridges
    const fine = refine(way, (a, b, from, to) => own.near([a, b]) || over.some((s) => to > s.from - 2 && from < s.to + 2))
    return { ...fine, over }
  })
  const streets = roads.filter((way) => way.kind === 'street')
  const crossed = crossings(streets)

  /** adds a piece to the layer: on the land, or up on the deck where the way crosses water */
  const put = (layer: ReturnType<typeof drape>, over: Span[]) => (poly: Vertex[]) => {
    const s = poly.reduce((sum, v) => sum + v[3], 0) / poly.length
    const span = over.find((o) => s > o.from && s < o.to)
    if (span) layer.raise(poly, (v) => span.height(v[3]))
    else own.clear(layer)(poly)
  }

  /** paint on the road: it stops where another street crosses, and where `shift` has nothing to say */
  const mark = (id: number, { line, along, over }: (typeof streets)[number], shift: (i: number) => number | null, dashed: boolean) => {
    const side = normals(line)
    const spots = line.map(([x, z], i): Point | null => {
      const off = shift(i)
      return off === null ? null : [x + side[i][0] * off, z + side[i][1] * off]
    })
    const open = spots.map((p, i) => {
      if (!p) return false
      const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]]
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      return !crossed(id, p, [(b[0] - a[0]) / d, (b[1] - a[1]) / d]) && !own.on(p[0], p[1])
    })
    for (let i = 0; i + 1 < spots.length; i++) {
      if (!open[i] || !open[i + 1]) continue
      // the last number tells the shader whether it is dashed
      ribbon([spots[i]!, spots[i + 1]!], 0.3, (quad) => put(layers.lines, over)(quad.map((v) => [v[0], v[1], v[2], v[3], dashed ? 1 : 0])), { start: along[i] })
    }
  }

  roads.forEach((way) => {
    const { kind, line, along, width, main, over } = way
    // a road this narrow has no pavement of its own
    const sidewalk = width.map((w, i) => (w > 4.5 ? w + (main[i] ? 5.5 : 3.6) : w))
    const add = (layer: ReturnType<typeof drape>, wide: number[], round = false) => lay(own, put(layer, over), line, along, wide, round)
    if (kind === 'rail') add(layers.rails, width.map((w) => w + 1.4))
    else if (kind === 'path') add(layers.paths, width.map((w) => w + 0.6))
    else if (kind === 'pavement') add(layers.pavement, width, true)
    else {
      add(layers.pavement, sidewalk, true)
      add(layers.kerb, width.map((w) => (w > 4.5 ? w + 0.5 : w)), true)
      add(layers.asphalt, width, true)
    }
    const deck = (i: number) => (kind === 'street' ? sidewalk[i] + 0.4 : kind === 'rail' ? width[i] + 2 : width[i] + 1)
    for (const span of over) bridges.add(way, span, deck)
  })
  streets.forEach((way, id) => {
    const { width, main } = way
    mark(id, way, (i) => (width[i] > DASH_WIDTH ? 0 : null), true)
    for (const side of [-1, 1]) mark(id, way, (i) => (main[i] && width[i] >= EDGE_WIDTH ? side * (width[i] / 2 - 0.35) : null), false)
  })

  const flat = Object.fromEntries(Object.entries(layers).map(([name, layer]) => [name, layer.build()])) as Record<keyof typeof layers, ReturnType<ReturnType<typeof drape>['build']>>
  return { ...flat, bridges: bridges.build() }
})
