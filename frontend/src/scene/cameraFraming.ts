import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Block, Stadium } from '../stadium/types'

export const FOV = 40
// frame limits in screen units; the top keeps clear of the header bar, the bottom of the corner legend
const FIT = { x: 0.9, top: 0.7, bottom: -0.72 }

export type Shot = { pos: Vector3; target: Vector3; fov?: number }

const probe = new PerspectiveCamera(FOV)
const v = new Vector3()
const UP = new Vector3(0, 1, 0)

/** how far back from `target` along `dir` every point is in frame; `look` turns the camera to another point than the target */
function fitDistance(pts: Vector3[], target: Vector3, dir: Vector3, aspect: number, fov: number, width: number, bottom = FIT.bottom, look: (pos: Vector3) => Vector3 = () => target) {
  probe.fov = fov
  probe.aspect = aspect
  probe.updateProjectionMatrix()
  const fits = (d: number) => {
    probe.position.copy(target).addScaledVector(dir, d)
    probe.lookAt(look(probe.position))
    probe.updateMatrixWorld()
    return pts.every((p) => {
      v.copy(p).project(probe)
      return v.z < 1 && Math.abs(v.x) <= width && v.y <= FIT.top && v.y >= bottom
    })
  }
  let lo = 5
  let hi = 600
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) hi = mid
    else lo = mid
  }
  return hi
}

/** places the camera in front of the blocks, tilted down by `elev`, as close as it can while every seat stays in frame */
export function frameBlocks(blocks: Block[], elev: number, aspect: number, fov = FOV, width = FIT.x, yaw = 0): Shot {
  const pts: Vector3[] = []
  let nx = 0
  let nz = 0
  for (const b of blocks) {
    nx += b.normal[0]
    nz += b.normal[1]
    const step = Math.max(1, Math.floor(b.seats.length / 150))
    for (let i = 0; i < b.seats.length; i += step) pts.push(new Vector3(b.seats[i].x, b.seats[i].y, b.seats[i].z))
    const last = b.seats[b.seats.length - 1]
    pts.push(new Vector3(last.x, last.y, last.z))
  }
  const min = pts.reduce((m, p) => m.min(p), pts[0].clone())
  const max = pts.reduce((m, p) => m.max(p), pts[0].clone())
  const target = min.clone().add(max).multiplyScalar(0.5)
  const n = Math.hypot(nx, nz)
  const dir = new Vector3((-nx / n) * Math.cos(elev), Math.sin(elev), (-nz / n) * Math.cos(elev)).applyAxisAngle(UP, MathUtils.degToRad(yaw))
  return { pos: target.clone().addScaledVector(dir, fitDistance(pts, target, dir, aspect, fov, width)), target, fov }
}

/** something that stands outside, from the middle of the pitch */
export interface Obstacle { x: number; z: number; height: number }
/** the overview's compass direction and lens: across a corner on a wide screen, down the pitch on a tall one so its long side fills the height */
const OVERVIEW = { wide: { yaw: Math.atan2(-70, 120), fov: FOV }, tall: { yaw: Math.atan2(-150, 40), fov: 52 } }
const STEEPEST = MathUtils.degToRad(34)
const LIFT = MathUtils.degToRad(7)
// how far to each side something can still get in the way
const SWEEP = MathUtils.degToRad(24)

// the near half of the pitch has to stay in sight too
const NEAR_SIDE = 18

/** the lowest angle at which nothing out there hides the pitch or runs into the camera; without a `yaw`, from every side */
export function clearElevation(obstacles: Obstacle[], distance: number, yaw?: number) {
  let least = 0
  for (const { x, z, height } of obstacles) {
    const r = Math.hypot(x, z)
    if (r > distance + 12 || r < 40) continue
    const off = Math.atan2(x, z) - (yaw ?? 0)
    if (yaw !== undefined && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) > SWEEP) continue
    least = Math.max(least, Math.atan2(height + 3, r - NEAR_SIDE))
  }
  return Math.min(least, STEEPEST)
}

/** the whole stadium: as low as its own stands and the neighbourhood allow, as near as it fits */
export function frameOverview({ blocks, roof, shape, dressing }: Pick<Stadium, 'blocks' | 'roof' | 'shape' | 'dressing'>, aspect: number, obstacles: Obstacle[]): Shot {
  const { yaw, fov } = aspect < 1 ? OVERVIEW.tall : OVERVIEW.wide
  const pts = blocks.filter(({ seats }) => seats.length).flatMap(({ seats }) => [seats[0], seats[seats.length >> 1], seats[seats.length - 1]].map((s) => new Vector3(s.x * 1.03, s.y + 2, s.z * 1.03)))
  if (!dressing?.openAir) {
    const [x, z] = [shape.a + shape.r0 + roof.outer, shape.b + shape.r0 + roof.outer]
    // the rounded corners stop well inside the rectangle round them
    for (const [i, j] of [[1, 0.45], [0.78, 0.78], [0.45, 1]]) for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) pts.push(new Vector3(x * i * p, roof.hOuter, z * j * q))
  }
  const high = Math.max(...pts.map((p) => p.y))
  const middle = new Vector3(0, high * 0.3, 0)
  const own = MathUtils.degToRad((aspect < 1 ? 17 : 12) + 0.4 * high)
  const from = (elev: number): Shot => {
    const dir = new Vector3(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev))
    // looks over the middle, so the stadium lies in the lower part of the picture with the skyline above it
    const look = (pos: Vector3) => new Vector3(0, pos.y - Math.hypot(pos.x, pos.z) * Math.tan(elev - LIFT), 0)
    const pos = middle.clone().addScaledVector(dir, fitDistance(pts, middle, dir, aspect, fov, 1.02, -0.86, look))
    return { pos, target: look(pos), fov }
  }
  const shot = from(own)
  const clear = clearElevation(obstacles, shot.pos.distanceTo(middle), yaw)
  return clear > own ? from(clear) : shot
}

export function frameSector(blocks: Block[], aspect: number, { shape, dressing }: Stadium): Shot {
  const view = dressing?.views?.[blocks[0].standId]
  const phone = aspect < 1
  const facing = (axis: 0 | 1) => Math.abs(blocks.reduce((sum, block) => sum + block.normal[axis], 0))
  const longSide = facing(1) > facing(0)
  const angle = MathUtils.degToRad(phone ? 11 : 8)
  const { a, b, r0 } = shape
  const bounds = dressing?.sectorCameraBounds
  const inside = (p: Vector3) => bounds
    ? p.x >= bounds.x[0] && p.x <= bounds.x[1] && p.z >= bounds.z[0] && p.z <= bounds.z[1]
    : longSide ? Math.abs(p.z) < b + r0 - 15 : Math.abs(p.x) < a + r0 - 17
  const standardLimit = phone ? 124 : 68
  const narrowest = phone ? 84 : 46
  for (let field = narrowest; field <= standardLimit; field += 2) {
    const shot = frameBlocks(blocks, view?.tilt ? MathUtils.degToRad(view.tilt) : angle, aspect, field, 0.96, view?.yaw)
    if (inside(shot.pos) || (!bounds && field === standardLimit)) return shot
  }
  // show the depth of broad terraces while keeping the camera in front of the opposite stand
  const tilt = MathUtils.degToRad(phone ? 29 : 23)
  // any wider and the ends of the picture stretch
  const widest = phone ? 134 : 80
  for (let field = standardLimit + 2; field <= widest; field += 2) {
    const shot = frameBlocks(blocks, tilt, aspect, field, 0.96)
    if (inside(shot.pos)) return shot
  }
  // a sector that curls round the pitch is seen from above the opposite stand
  return frameBlocks(blocks, MathUtils.degToRad(phone ? 29 : 24), aspect, phone ? 72 : FOV, 0.96)
}
