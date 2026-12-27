import { BufferAttribute, BufferGeometry, Color, ShapeUtils, Vector2 } from 'three'
import { chance, type Building, type BuildingKind, type World } from './worldData'

/** the pictures of scripts/blender/make_facades.py: 8 bays and 8 floors each, a bay this wide */
export const FACADES = { panel: 3, flats: 3.2, house: 3.4, office: 3, hall: 5 } as const
export type Facade = keyof typeof FACADES
export const facadeOf = (kind: BuildingKind): Facade => (kind === 'shed' ? 'hall' : kind === 'church' ? 'house' : kind)

const WALLS: Record<BuildingKind, string[]> = {
  panel: ['#bdb6a8', '#aeaaa0', '#c4b593', '#a6abad', '#cbb094', '#b3a48c', '#d8c08a', '#c2c5bd', '#c99a83', '#a9bda6'],
  flats: ['#cfc3a9', '#d8cbb2', '#c0a98c', '#b9b0a2', '#c98f6d', '#ddd3bd', '#bfae78', '#a89a8c'],
  house: ['#ddd2ba', '#e3dac8', '#cda67e', '#b8aca0', '#dcc592', '#a9694e', '#c7bfae', '#d4b4a0', '#efe6d2'],
  office: ['#bdb9b0', '#c9c1b0', '#a9aeb2', '#cdbb9b'],
  hall: ['#a3a9ac', '#8896a0', '#b8b2a8', '#9aa39a', '#b7a58f'],
  shed: ['#8d8880', '#a29a8c', '#9b8a78', '#7f858a'],
  church: ['#e0d8c6', '#cfc0a0'],
}
const TILES = ['#8f4a34', '#9a5238', '#7d4030', '#a35c41', '#86503f']
const PITCH = Math.tan(27 * Math.PI / 180)
const EAVE = 0.45
/** minimum depth walls sink below the lowest ground point */
const SUNK = 3
const BASE_SUNK = 4

class Mesher {
  position: number[] = []
  uv: number[] = []
  colour: number[] = []
  normal: number[] = []
  seed: number[] = []
  triangle(a: number[], b: number[], c: number[], uv: number[][], colour: Color, seed: number) {
    // nothing here faces the ground, so a face that would is only wound the wrong way
    if ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) < -1e-6) { [b, c] = [c, b]; uv = [uv[0], uv[2], uv[1]] }
    this.position.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2])
    this.uv.push(uv[0][0], uv[0][1], uv[1][0], uv[1][1], uv[2][0], uv[2][1])
    const [ux, uy, uz, vx, vy, vz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2], c[0] - a[0], c[1] - a[1], c[2] - a[2]]
    const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]
    const long = Math.hypot(nx, ny, nz) || 1
    for (let i = 0; i < 3; i++) { this.colour.push(colour.r, colour.g, colour.b); this.normal.push(nx / long, ny / long, nz / long); this.seed.push(seed) }
  }
  quad(a: number[], b: number[], c: number[], d: number[], uv: number[][], colour: Color, seed: number) {
    this.triangle(a, b, c, [uv[0], uv[1], uv[2]], colour, seed)
    this.triangle(a, c, d, [uv[0], uv[2], uv[3]], colour, seed)
  }
  build() {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.position), 3))
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uv), 2))
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(this.colour), 3))
    geometry.setAttribute('seed', new BufferAttribute(new Float32Array(this.seed), 1))
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(this.normal), 3))
    return geometry
  }
}

/** the rectangle round the footprint that lies along its longest wall: middle, long and short direction, half sizes */
export function frameOf(ring: [number, number][]) {
  let best = 0
  let turn = 0
  ring.forEach(([x, z], i) => {
    const [u, w] = ring[(i + 1) % ring.length]
    const length = Math.hypot(u - x, w - z)
    if (length > best) { best = length; turn = Math.atan2(w - z, u - x) }
  })
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const us = ring.map(([x, z]) => x * c + z * s)
  const vs = ring.map(([x, z]) => z * c - x * s)
  const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)]
  const [u, v, a, b] = [(u0 + u1) / 2, (v0 + v1) / 2, (u1 - u0) / 2, (v1 - v0) / 2]
  const at = (p: number, q: number): [number, number] => [(u + p) * c - (v + q) * s, (u + p) * s + (v + q) * c]
  return a >= b ? { at, a, b, turn } : { at: (p: number, q: number) => at(-q, p), a: b, b: a, turn: turn + Math.PI / 2 }
}

function roof(mesh: Mesher, b: Building, top: number, seed: number, close: boolean) {
  const satellite = new Color().setRGB(b.tone[0] / 255, b.tone[1] / 255, b.tone[2] / 255, 'srgb')
  const flat = satellite.lerp(new Color('#6e6b66'), 0.45)
  // the flag tells the shader what the surface is: 0 flat, 1 tiles
  if (b.roof === 'flat') {
    const contour = b.ring.map(([x, z]) => new Vector2(x, z))
    for (const [i, j, k] of ShapeUtils.triangulateShape(contour, [])) {
      const p = [i, j, k].map((n) => [contour[n].x, top, contour[n].y])
      mesh.triangle(p[0], p[1], p[2], p.map(([x, , z]) => [x, z]), flat, 0)
    }
    return
  }
  const { at, a, b: half } = frameOf(b.ring)
  const red = b.tone[0] > b.tone[2] * 1.18
  const tile = new Color(red || b.kind !== 'hall' ? TILES[Math.floor(chance(seed, 3) * TILES.length)] : '#77797b').lerp(satellite, 0.25)
  const rise = half * PITCH
  const [A, B] = [a + EAVE, half + EAVE]
  const low = top - EAVE * PITCH
  const ridge = b.roof === 'gabled' ? A : Math.max(0, a - half * 0.95)
  const v = (p: number, y: number, q: number) => { const [x, z] = at(p, q); return [x, y, z] }
  const [r0, r1] = [v(-ridge, top + rise, 0), v(ridge, top + rise, 0)]
  const [c0, c1, c2, c3] = [v(-A, low, -B), v(A, low, -B), v(A, low, B), v(-A, low, B)]
  const slope = Math.hypot(B, rise)
  mesh.quad(c2, c3, r0, r1, [[A, 0], [-A, 0], [-ridge, slope], [ridge, slope]].map(([p, q]) => [p, -q]), tile, 1)
  mesh.quad(c0, c1, r1, r0, [[-A, 0], [A, 0], [ridge, slope], [-ridge, slope]].map(([p, q]) => [p, -q]), tile, 1)
  if (b.roof === 'hipped') {
    mesh.triangle(c1, c2, r1, [[-B, 0], [B, 0], [0, -slope]], tile, 1)
    mesh.triangle(c3, c0, r0, [[-B, 0], [B, 0], [0, -slope]], tile, 1)
  }
  if (close && b.kind === 'house') {
    const [p, q] = [a * (chance(seed, 8) - 0.5), half * 0.35 * (chance(seed, 9) > 0.5 ? 1 : -1)]
    box(mesh, at, p, q, 0.35, 0.3, top + rise * 0.4, top + rise + 0.7, new Color('#8d6a5a'), 0)
  }
}

function box(mesh: Mesher, at: (p: number, q: number) => [number, number], p: number, q: number, w: number, d: number, y0: number, y1: number, colour: Color, seed: number) {
  const c = [[-w, -d], [w, -d], [w, d], [-w, d]].map(([i, j]) => at(p + i, q + j))
  const v = (i: number, y: number) => [c[i][0], y, c[i][1]]
  const plain = [[0, 0], [1, 0], [1, 1], [0, 1]]
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; mesh.quad(v(j, y0), v(i, y0), v(i, y1), v(j, y1), plain, colour, seed) }
  mesh.quad(v(3, y1), v(2, y1), v(1, y1), v(0, y1), plain, colour, seed)
}

/** walls per facade picture and all the roofs. the wall uv counts bays and floors, below zero a blank wall */
export function buildingGeometry(world: Pick<World, 'buildings' | 'ground'>) {
  const walls = Object.fromEntries(Object.keys(FACADES).map((k) => [k, new Mesher()])) as Record<Facade, Mesher>
  const roofs = new Mesher()
  world.buildings.forEach((b) => {
    const facade = facadeOf(b.kind)
    const [cx, cz] = b.ring[0]
    const seed = Math.floor(chance(cx, cz) * 997)
    let minG = Infinity
    let maxG = -Infinity
    let sx = 0
    let sz = 0
    b.ring.forEach(([x, z], i) => {
      sx += x
      sz += z
      const [u, w] = b.ring[(i + 1) % b.ring.length]
      const steps = Math.max(1, Math.ceil(Math.hypot(u - x, w - z) / 8))
      for (let s = 0; s < steps; s++) {
        const t = s / steps
        const g = world.ground(x + (u - x) * t, z + (w - z) * t)
        if (g < minG) minG = g
        if (g > maxG) maxG = g
      }
    })
    const midG = world.ground(sx / b.ring.length, sz / b.ring.length)
    if (midG < minG) minG = midG
    if (midG > maxG) maxG = midG
    const base = (minG + maxG) / 2
    const top = base + b.height
    const sink = Math.max(BASE_SUNK, base - minG + SUNK)
    const parapet = b.roof === 'flat' && b.levels > 2 ? 0.55 : b.roof === 'flat' ? 0.15 : 0
    // chimneys and lift rooms are too small to see from further away
    const close = Math.hypot(cx, cz) < 450
    const colour = new Color(b.wall ?? WALLS[b.kind][Math.floor(chance(cx, cz, 5) * WALLS[b.kind].length)])
    const sides = b.ring.map(([x, z], i) => { const [u, w] = b.ring[(i + 1) % b.ring.length]; return Math.hypot(u - x, w - z) })
    const frame = frameOf(b.ring)
    // a prefab block has its flats across, so its narrow ends are blank
    const slab = b.kind === 'panel' && frame.b < 8.5 && frame.a > frame.b * 1.5
    const mesh = walls[facade]
    let along = Math.floor(chance(cx, cz, 7) * 8)
    b.ring.forEach(([x, z], i) => {
      const [u, w] = b.ring[(i + 1) % b.ring.length]
      const width = sides[i]
      const bays = Math.round(width / FACADES[facade])
      const blank = bays < 1 || width < 2.4 || b.kind === 'shed' || (slab && Math.abs(Math.cos(Math.atan2(w - z, u - x) - frame.turn)) < 0.5) || (b.kind === 'house' && chance(cx, cz, i) < 0.16)
      const [y0, y1] = [base - sink, top + parapet]
      const v0 = -sink / b.height * b.levels
      const v1 = b.levels * (1 + parapet / b.height)
      const uv = blank ? [[-9, v0], [-9 - width, v0], [-9 - width, v1], [-9, v1]] : [[along, v0], [along + bays, v0], [along + bays, v1], [along, v1]]
      along += blank ? 0 : bays
      mesh.quad([u, y0, w], [x, y0, z], [x, y1, z], [u, y1, w], uv, colour, seed)
    })
    roof(roofs, b, top, seed, close)
    if (close && b.roof === 'flat' && b.levels >= 5 && b.kind !== 'hall') {
      const { at, a, b: half } = frame
      const n = Math.max(1, Math.round(a * 2 / 21))
      const grey = colour.clone().lerp(new Color('#a5a29c'), 0.6)
      for (let i = 0; i < n; i++) {
        const p = (i + 0.5) / n * 2 * a - a
        box(roofs, at, p, 0, 2.2, Math.min(2.6, half * 0.5), top - 0.1, top + 2.5, grey, 0)
        box(roofs, at, p + 4.4, half * 0.3, 0.4, 0.3, top - 0.1, top + 1.5, grey, 0)
      }
    }
  })
  return { walls: (Object.keys(walls) as Facade[]).filter((k) => walls[k].position.length).map((kind) => ({ kind, geometry: walls[kind].build() })), roofs: roofs.build() }
}
