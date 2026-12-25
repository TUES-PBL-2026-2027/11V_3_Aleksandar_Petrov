import { BoxGeometry, type BufferGeometry, Matrix4, PlaneGeometry, ShapeGeometry, Shape, Path as Hole } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { END_ENTRANCES, END_HALF, LONG_HALF, MAIN_CUTS, V_ENTRANCES, motiStand, oldStand } from '../demo/huvepharmaArena'
import { stadium } from '../store'
import { AREA } from './grass'
import { GATES, GATE_STEPS } from './layout'
import { type Kit, type Point, WORLD, beam, box, facing, quad } from './huvepharmaGroundsKit'
import { FENCE_DOORS } from './huvepharmaShared'
import { BANNER, E_WALK, E_WALK_WIDTH, FLOOR, SIGN_UV } from './huvepharmaGroundsTextures'

const { a, b } = stadium.shape

/** the floor from the mown grass outwards, as one flat shape with the grass plane cut out of it */
export function floorGeometry() {
  const { x0, x1, z0, z1 } = FLOOR
  // shape y is -z, so that laying it flat lands it on the plan
  const ring = (ax: number, az: number, bx: number, bz: number) => [[ax, -az], [bx, -az], [bx, -bz], [ax, -bz]] as const
  const trace = <T extends Hole>(path: T, points: ReturnType<typeof ring>) => {
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)))
    return path
  }
  const shape = trace(new Shape(), ring(x0, z0, x1, z1))
  shape.holes.push(trace(new Hole(), ring(-AREA.x / 2, -AREA.z / 2, AREA.x / 2, AREA.z / 2)))
  const g = new ShapeGeometry(shape)
  const pos = g.getAttribute('position')
  const uv = g.getAttribute('uv')
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / (x1 - x0), (pos.getY(i) + z1) / (z1 - z0))
  return g.rotateX(-Math.PI / 2).translate(0, -0.02, 0)
}

/** a balustrade from a to b: glass 2 m high between steel posts about every 2 m, with a rail on top */
function balustrade(kit: Kit, from: Point, to: Point, high = 2) {
  const n = Math.max(1, Math.round(Math.hypot(to[0] - from[0], to[2] - from[2]) / 2))
  const at = (k: number, up: number): Point => [from[0] + ((to[0] - from[0]) * k) / n, from[1] + ((to[1] - from[1]) * k) / n + up, from[2] + ((to[2] - from[2]) * k) / n]
  for (let k = 0; k <= n; k++) kit.galv.push(beam(WORLD, at(k, -0.1), at(k, high + 0.05), 0.08))
  for (let k = 0; k < n; k++) kit.glass.push(beam(WORLD, at(k + 0.04, high / 2 + 0.05), at(k + 0.96, high / 2 + 0.05), 0.02, high - 0.25))
  kit.galv.push(beam(WORLD, at(0, high), at(n, high), 0.07))
}

const WALKWAY = { half: 1.8, low: 0.2, high: 2.4, slab: 0.3 }

/** a ramp up to the back of G, on piers, with its gate at the outer end; returns the gate's lettering */
function walkway(kit: Kit, [sx, sz]: [number, number], [ex, ez]: [number, number]) {
  const { half, low, high, slab } = WALKWAY
  const length = Math.hypot(ex - sx, ez - sz)
  const [ux, uz] = [(ex - sx) / length, (ez - sz) / length]
  // t metres from the stand end, `side` metres to the right of the way out
  const at = (t: number, y: number, side = 0): Point => [sx + ux * t - uz * side, y, sz + uz * t + ux * side]
  const floor = (t: number) => high + ((low - high) * t) / length
  kit.concrete.push(beam(WORLD, at(0, high - slab / 2), at(length, low - slab / 2), half * 2, slab))
  for (const side of [-half + 0.06, half - 0.06]) {
    kit.white.push(beam(WORLD, at(0, high, side), at(length, low, side), 0.14, 0.18))
    balustrade(kit, at(0.1, high, side), at(length - 0.3, floor(length - 0.3), side))
  }
  for (let t = 0.6; t < length - 3; t += 4.2) {
    const top = floor(t) - slab
    kit.concrete.push(box(WORLD, [at(t, 0)[0], (top - 0.6) / 2, at(t, 0)[2]], [0.4, top + 0.6, half * 1.5], 0, Math.atan2(-uz, ux)))
  }

  // the gate: the frame's +z looks away from the stand
  const gate = new Matrix4().makeRotationY(Math.atan2(ux, uz)).setPosition(ex, low, ez)
  const [post, beamY] = [half + 0.25, 3.45]
  for (const side of [-1, 1]) {
    kit.white.push(box(gate, [side * post, (3.2 - 0.8) / 2, 0], [0.5, 4, 0.5]))
    kit.steel.push(box(gate, [side * (post + 0.27), 1.6, 0], [0.06, 3.2, 0.42]))
    kit.galv.push(box(gate, [side * 1.66, 1.15, 0], [0.12, 2.3, 0.12]))
  }
  kit.dark.push(box(gate, [0, beamY, 0], [half * 2 + 1.3, 0.55, 0.62]))
  kit.steel.push(box(gate, [0, 2.3, 0], [half * 2, 0.12, 0.12]))
  // bars between the turnstiles and the beam
  for (let x = -1.6; x <= 1.61; x += 0.2) kit.steel.push(box(gate, [x, 2.78, -0.08], [0.035, 0.9, 0.035]))
  // two full height turnstiles with a rail door between them
  for (const x of [-0.95, 0.95]) {
    kit.galv.push(box(gate, [x, 1.15, 0], [0.09, 2.3, 0.09]))
    for (let y = 0.25; y < 2.2; y += 0.24) for (const turn of [0.5, 2.6, 4.7]) {
      kit.galv.push(box(gate, [x + 0.29 * Math.sin(turn), y, 0.29 * Math.cos(turn)], [0.04, 0.04, 0.6], 0, turn))
    }
    for (const side of [-0.66, 0.66]) kit.steel.push(box(gate, [x + side, 1.15, 0], [0.06, 2.3, 0.06]))
  }
  for (let y = 0.2; y < 2.3; y += 0.3) kit.galv.push(box(gate, [0, y, 0], [0.5, 0.035, 0.035]))
  return [
    quad(gate, [0, beamY, 0.32], 3.7, 0.5, SIGN_UV.beam),
    quad(gate, [0, beamY, -0.32], 3.7, 0.5, SIGN_UV.beam, Math.PI),
    quad(gate, [0, 2.72, 0.02], 1.3, 0.43, SIGN_UV.sector),
  ]
}

/** the grass bank behind G, held by a low wall at its foot */
function banks(kit: Kit) {
  return mergeGeometries([[-30.8, -2.3], [2.3, 37.2], [-37.8, -35.2]].map(([from, to]) => {
    const g = new BoxGeometry(9, 1, to - from).translate(90, 0, (from + to) / 2)
    const pos = g.getAttribute('position')
    // the top falls from the stand to the wall
    for (let i = 0; i < pos.count; i++) pos.setY(i, pos.getY(i) < 0 ? -0.6 : pos.getX(i) < 90 ? 1.7 : 0.75)
    g.computeVertexNormals()
    kit.concrete.push(box(WORLD, [94.68, 0.15, (from + to) / 2], [0.35, 1.5, to - from]))
    kit.white.push(box(WORLD, [94.68, 0.94, (from + to) / 2], [0.45, 0.09, to - from]))
    return g
  }))
}

const FENCE = 2.4

/** mesh fences with a double gate across the four open corners; returns the mesh */
function fences(kit: Kit) {
  const [wx, ez, nz] = [a + motiStand.d0, END_HALF + 0.15, b + oldStand.d0]
  const runs: [from: [number, number], to: [number, number], gate: number][] = [
    // the ambulance and the players come in here
    [[-wx, -ez], [MAIN_CUTS[0] - 0.15, -nz], 4.4],
    [[MAIN_CUTS[MAIN_CUTS.length - 1] + 0.15, -nz], [a, -ez], 3],
    [[a, ez], [LONG_HALF + 0.15, b], 2.4],
    [[-LONG_HALF - 0.15, b], [-wx, ez], 3],
  ]
  const mesh: BufferGeometry[] = []
  for (const [[ax, az], [bx, bz], gate] of runs) {
    const length = Math.hypot(bx - ax, bz - az)
    const run = new Matrix4().makeRotationY(Math.atan2(az - bz, bx - ax)).setPosition((ax + bx) / 2, 0, (az + bz) / 2)
    const panel = (from: number, to: number, high: number) => {
      const g = new PlaneGeometry(to - from, high - 0.15)
      const uv = g.getAttribute('uv')
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (to - from), uv.getY(i) * (high - 0.15))
      mesh.push(g.translate((from + to) / 2, (high + 0.15) / 2, 0).applyMatrix4(run))
      for (const y of [0.15, high]) kit.galv.push(box(run, [(from + to) / 2, y, 0], [to - from, 0.06, 0.06]))
    }
    for (const side of [-1, 1]) {
      const [end, jamb] = [(side * length) / 2, (side * gate) / 2]
      const [from, to] = side < 0 ? [end, jamb] : [jamb, end]
      if (to - from > 0.2) panel(from, to, FENCE)
      for (const x of [end - side * 0.05, jamb]) kit.steel.push(box(run, [x, (FENCE + 0.15) / 2, 0], [0.11, FENCE + 0.15, 0.11]))
      // one leaf of the gate, braced
      const [l0, l1] = side < 0 ? [jamb + 0.08, -0.04] : [0.04, jamb - 0.08]
      panel(l0, l1, FENCE - 0.15)
      for (const x of [l0, l1]) kit.galv.push(box(run, [x, FENCE / 2, 0], [0.06, FENCE - 0.25, 0.06]))
      kit.galv.push(beam(run, [l0, 0.2, 0], [l1, FENCE - 0.2, 0], 0.05))
    }
  }
  return mergeGeometries(mesh)
}

/** the club banners hung on the front walls of G and V, broken at every stair and gate */
function banners() {
  const y = 1.15
  const strips = (frame: Matrix4, half: number, gaps: [at: number, width: number][]) => {
    let from = -half
    return [...gaps, [half, 0] as const].flatMap(([at, width]) => {
      const [x0, x1] = [from, at - width / 2]
      // whole repeats, so no word is cut in half
      const repeats = Math.max(1, Math.round((x1 - x0) / BANNER.length))
      from = at + width / 2
      return x1 - x0 < 1 ? [] : [quad(frame, [(x0 + x1) / 2, y, 0], Math.min(x1 - x0, repeats * BANNER.length * 1.08), BANNER.height, [0, 0, repeats, 1])]
    })
  }
  const gates = GATES.filter((g) => g.slot === 'S').map((g) => (0.5 - g.s) * 2 * a)
  const v = V_ENTRANCES.map((x): [number, number] => [x, gates.some((g) => Math.abs(g - x) < 2) ? GATE_STEPS + 0.9 : 2.4]).sort((p, q) => q[0] - p[0]).map(([x, w]): [number, number] => [-x, w])
  return mergeGeometries([
    // both run left to right as seen from the pitch
    ...strips(new Matrix4().makeRotationY(Math.PI).setPosition(0, 0, b - 0.12), LONG_HALF - 1.5, v),
    ...strips(new Matrix4().makeRotationY(-Math.PI / 2).setPosition(a - 0.12, 0, 0), END_HALF - 2, [...END_ENTRANCES.map((x): [number, number] => [x, 2.4]), ...FENCE_DOORS.at.map((x): [number, number] => [x, FENCE_DOORS.width + 0.3])].sort((p, q) => p[0] - q[0])),
  ])
}

/** the low kerb in front of G's boards, the steps and white walls of the S corner, and the walk out of the E corner */
function corners(kit: Kit) {
  kit.steel.push(box(WORLD, [57.45, 0.15, 0], [0.16, 0.36, 72]))

  // steps up beside V's end to a landing, with a white wall on the open side
  const [x, rise, going] = [-60.3, 0.18, 0.48]
  for (let k = 0; k < 9; k++) {
    kit.concrete.push(box(WORLD, [x, ((k + 1) * rise) / 2, 43 + k * going], [1.9, (k + 1) * rise, going]))
  }
  const [end, top] = [43 + 8.5 * going, 9 * rise]
  kit.concrete.push(box(WORLD, [x, top / 2, end + 1.2], [1.9, top, 2.4]))
  const wall = (from: Point, to: Point, high: number) => kit.white.push(beam(WORLD, [from[0], from[1] + high / 2, from[2]], [to[0], to[1] + high / 2, to[2]], 0.22, high))
  wall([x - 1.07, 0, 42.8], [x - 1.07, top, end], 0.9)
  wall([x - 1.07, top, end], [x - 1.07, top, end + 2.4], 0.9)
  wall([x - 1.07, 0, end + 2.5], [-66.5, 0, 58.5], 0.8)
  wall([-66.5, 0, 58.5], [-75, 0, 60.5], 0.8)

  E_WALK.slice(1).forEach(([bx, bz], i) => {
    const [ax, az] = E_WALK[i]
    const length = Math.hypot(bx - ax, bz - az)
    for (const side of [-1, 1]) {
      const [ox, oz] = [(-(bz - az) / length) * side * (E_WALK_WIDTH / 2), ((bx - ax) / length) * side * (E_WALK_WIDTH / 2)]
      kit.white.push(beam(WORLD, [ax + ox, 0.08, az + oz], [bx + ox, 0.08, bz + oz], 0.2, 0.18))
      // the first stretch is open, by the board and the gate
      if (i) balustrade(kit, [ax + ox, 0.15, az + oz], [bx + ox, 0.15, bz + oz], 1.1)
    }
  })
}

const FLAGPOLES: [number, number][] = [[63, 39.6], [64.2, 39.9], [65.4, 40.2]]

/** three poles with their flags hanging limp; returns the cloth */
function flags(kit: Kit) {
  return mergeGeometries(FLAGPOLES.map(([x, z], i) => {
    const f = facing(x, z)
    kit.galv.push(beam(f, [0, -0.05, 0], [0, 6.2, 0], 0.09))
    kit.galv.push(box(f, [0, 6.25, 0], [0.16, 0.16, 0.16]))
    const g = new PlaneGeometry(1.1, 2.1, 8, 4)
    const pos = g.getAttribute('position')
    const uv = g.getAttribute('uv')
    for (let k = 0; k < pos.count; k++) {
      const out = uv.getX(k)
      // hung away from the board; folds deepen away from the pole, and the free corner droops
      pos.setXYZ(k, -0.05 - out * 0.95, 5.05 + (uv.getY(k) - 0.5) * 2.1 - out * out * 0.55, 0.13 * Math.sin(out * Math.PI * 3) * out)
      uv.setX(k, (i + 1 - out) / 3)
    }
    g.computeVertexNormals()
    return g.applyMatrix4(f)
  }))
}

export function buildOuter(kit: Kit) {
  corners(kit)
  const gates = [walkway(kit, [83.1, -33], [97, -33]), walkway(kit, [83.1, 0], [97, 0]), walkway(kit, [80, 40], [97, 60])]
  return { signs: gates.flat(), banks: banks(kit), mesh: fences(kit), banners: banners(), flags: flags(kit) }
}
