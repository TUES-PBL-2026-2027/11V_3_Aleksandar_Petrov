import { BANNER } from './bistritsaFarTex'
import { BoxGeometry, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { BEND, CURVE, WALLS, curveTier, mainTier, terraceTier } from '../demo/bistritsa'
import { beamMatrix, boxMatrix } from './band'

export type V = [x: number, y: number, z: number]

export const NAMES = [
  'red', 'darkRed', 'white', 'concrete', 'greenFence', 'darkGreen', 'yellow',
  'steel', 'darkSteel', 'blackSteel', 'grass', 'earth', 'mint', 'tunnelArch',
  'meshGreen', 'meshDark', 'beacon', 'beaconBase',
] as const
export type Name = (typeof NAMES)[number]

// material palette: rough 0.6–0.95, barely metallic, gentle night floodlight bounce via emissive
export const FLAT_MATS: [Name, string, number, number?][] = [
  ['red', '#b81e2c', 0.14, 0.78],
  ['darkRed', '#7a1820', 0.1, 0.84],
  ['white', '#e4e7e2', 0.14, 0.86],
  ['greenFence', '#1c3e2e', 0.08, 0.78],
  ['darkGreen', '#183326', 0.06, 0.8],
  ['yellow', '#d8a622', 0.16, 0.8],
  ['steel', '#8a9198', 0.14, 0.66],
  ['darkSteel', '#3a4046', 0.08, 0.72],
  ['blackSteel', '#1a1d21', 0.04, 0.74],
  ['grass', '#3c6830', 0.09, 0.94],
  ['earth', '#4d4a3f', 0.06, 0.95],
  ['mint', '#b8d0bc', 0.12, 0.86],
  ['beaconBase', '#d4841c', 0.25, 0.6],
]

export const MESH_MATS: [Name, string, number][] = [
  ['meshGreen', '#1f4a36', 0.12],
  ['meshDark', '#384048', 0.12],
]

// curve geometry derived from bistritsa.ts
export const CURVE_FRONT_D = curveTier.d0
export const CURVE_BACK_D = curveTier.d0 + curveTier.rows * curveTier.rowDepth
export const CURVE_WALL_D = CURVE_BACK_D + 0.35
export const CURVE_TOP_Y = curveTier.h0 + (curveTier.rows - 1) * curveTier.rise
export const CURVE_REAR_Y = CURVE_TOP_Y + 0.9
export const MAIN_WALL_Z = WALLS.main
export const NNW_WALL_X = WALLS.nnw
export const ENE_WALL_Z = WALLS.ene
export const TERRACE_FRONT_Z = terraceTier.d0 - MAIN_WALL_Z
export const TERRACE_BACK_Z = TERRACE_FRONT_Z + terraceTier.rows * terraceTier.rowDepth
export const SSE_WALL_X = WALLS.sse
export const CURVE_START_X = CURVE.start
export const MAIN_TOP_Y = mainTier.h0 + (mainTier.rows - 1) * mainTier.rise

/** sample along the straight + 90 deg bend of Сектор Г at ring offset `offset` behind the front wall */
export function curveSample(offset: number, arcSegs = 20): [x: number, z: number, nx: number, nz: number][] {
  const pts: [number, number, number, number][] = []
  const r = BEND.r + offset
  const straightZ = MAIN_WALL_Z - offset
  for (const x of [CURVE_START_X, BEND.x - 0.01]) {
    pts.push([x, straightZ, 0, -1])
  }
  for (let i = 0; i <= arcSegs; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / arcSegs)
    const nx = Math.cos(a)
    const nz = Math.sin(a)
    pts.push([BEND.x + r * nx, BEND.z + r * nz, nx, nz])
  }
  return pts
}

const UP = new Vector3(0, 1, 0)

function tubeGeo(a: V, b: V, radius: number, segs = 8) {
  const g = new CylinderGeometry(radius, radius, 1, segs).rotateX(Math.PI / 2)
  g.applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), 1, 1))
  return g
}

export function farBag() {
  const pieces = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Record<Name, BufferGeometry[]>
  const banners: BufferGeometry[] = []
  const add = (name: Name, g: BufferGeometry) => { pieces[name].push(g) }
  const addBanner = (g: BufferGeometry) => { banners.push(g) }
  return {
    pieces,
    banners,
    add,
    addBanner,
    box(name: Name, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) {
      add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
    },
    boxMat(name: Name, m: Matrix4) {
      add(name, new BoxGeometry().applyMatrix4(m))
    },
    beam(name: Name, a: V, b: V, width: number, height = width) {
      add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), width, height)))
    },
    tube(name: Name, a: V, b: V, radius: number, segs = 8) {
      add(name, tubeGeo(a, b, radius, segs))
    },
    quad(name: Name, pts: [V, V, V, V], u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
      const g = quadGeo(pts, u0, u1, v0, v1)
      add(name, g)
    },
    bannerQuad(pts: [V, V, V, V], u0: number, u1: number, v0 = 0, v1 = 1) {
      addBanner(quadGeo(pts, u0, u1, v0, v1))
    },
    /** vertical banner strip along a polyline of (x, z) points from y0 to y1 */
    bannerWall(pts: [number, number][], y0: number, y1: number) {
      const tileWidth = (y1 - y0) * BANNER.w / BANNER.h
      let u = 0
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1]
        const [bx, bz] = pts[i]
        const len = Math.hypot(bx - ax, bz - az)
        if (len < 0.02) continue
        const u1 = u + len / tileWidth
        addBanner(quadGeo([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], u, u1, 0, 1))
        u = u1
      }
    },
    /** solid vertical wall strip along a polyline of (x, z) points */
    wall(name: Name, pts: [number, number][], y0: number, y1: number, uvTile = 4) {
      let u = 0
      for (let i = 1; i < pts.length; i++) {
        const [ax, az] = pts[i - 1]
        const [bx, bz] = pts[i]
        const len = Math.hypot(bx - ax, bz - az)
        if (len < 0.02) continue
        const u1 = u + len / uvTile
        add(name, quadGeo([[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], u, u1, 0, (y1 - y0) / uvTile))
        u = u1
      }
    },
  }
}
export type Bag = ReturnType<typeof farBag>

export function quadGeo([a, b, c, d]: [V, V, V, V], u0 = 0, u1 = 1, v0 = 0, v1 = 1) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute([...a, ...b, ...c, ...a, ...c, ...d], 3))
  g.setAttribute('uv', new Float32BufferAttribute([u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1], 2))
  g.computeVertexNormals()
  return g
}

export function uprightCard(pos: V, normal: V, width: number, height: number) {
  const n = new Vector3(...normal).normalize()
  const right = new Vector3().crossVectors(UP, n).normalize()
  const c = new Vector3(...pos)
  const hw = right.multiplyScalar(width / 2)
  const hh = UP.clone().multiplyScalar(height / 2)
  const p0 = c.clone().sub(hw).sub(hh).toArray() as V
  const p1 = c.clone().add(hw).sub(hh).toArray() as V
  const p2 = c.clone().add(hw).add(hh).toArray() as V
  const p3 = c.clone().sub(hw).add(hh).toArray() as V
  return quadGeo([p0, p1, p2, p3], 0, 1, 0, 1)
}

/** tubular railing along a polyline of floor points */
export function railing(bag: Bag, name: Name, line: V[], height = 1.0, postEvery = 2.0, midRail = true) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const len = Math.hypot(b[0] - a[0], b[2] - a[2])
    if (len < 0.05) continue
    const at = (t: number, up: number): V => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t + up,
      a[2] + (b[2] - a[2]) * t,
    ]
    bag.beam(name, at(0, height), at(1, height), 0.055)
    if (midRail) bag.beam(name, at(0, height * 0.52), at(1, height * 0.52), 0.038)
    const posts = Math.max(1, Math.round(len / postEvery))
    for (let k = 0; k <= posts; k++) {
      bag.beam(name, at(k / posts, 0), at(k / posts, height), 0.06)
    }
  }
}

/** low fence with thin dark-green posts, top/bottom rails and optional mesh panel */
export function meshFence(bag: Bag, pts: [number, number][], y0: number, y1: number, meshName: Name = 'meshGreen', postEvery = 2.6) {
  let acc = 0
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1]
    const [bx, bz] = pts[i]
    const len = Math.hypot(bx - ax, bz - az)
    if (len < 0.05) continue
    bag.beam('greenFence', [ax, y1, az], [bx, y1, bz], 0.065)
    bag.beam('greenFence', [ax, y0 + 0.06, az], [bx, y0 + 0.06, bz], 0.05)
    bag.beam('greenFence', [ax, (y0 + y1) / 2, az], [bx, (y0 + y1) / 2, bz], 0.04)
    bag.quad(meshName, [[ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az]], 0, len, 0, y1 - y0)
    const posts = Math.max(1, Math.round(len / postEvery))
    for (let k = 0; k <= posts; k++) {
      if (i > 1 && k === 0 && acc > 0.1) continue
      const t = k / posts
      const x = ax + (bx - ax) * t
      const z = az + (bz - az) * t
      bag.beam('greenFence', [x, y0, z], [x, y1 + 0.04, z], 0.065)
    }
    acc += len
  }
}
