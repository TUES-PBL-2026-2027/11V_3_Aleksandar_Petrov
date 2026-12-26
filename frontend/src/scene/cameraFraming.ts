import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Block, Stadium } from '../stadium/types'

export const FOV = 40
// frame limits in screen units; the top keeps clear of the header bar, the bottom of the corner legend
const FIT = { x: 0.9, top: 0.7, bottom: -0.72 }

export type Shot = { pos: Vector3; target: Vector3; fov?: number }

const probe = new PerspectiveCamera(FOV)
const v = new Vector3()
const UP = new Vector3(0, 1, 0)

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
  probe.fov = fov
  probe.aspect = aspect
  probe.updateProjectionMatrix()
  const fits = (d: number) => {
    probe.position.copy(target).addScaledVector(dir, d)
    probe.lookAt(target)
    probe.updateMatrixWorld()
    return pts.every((p) => {
      v.copy(p).project(probe)
      return v.z < 1 && Math.abs(v.x) <= width && v.y <= FIT.top && v.y >= FIT.bottom
    })
  }
  let lo = 5
  let hi = 600
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2
    if (fits(mid)) hi = mid
    else lo = mid
  }
  return { pos: target.clone().addScaledVector(dir, hi), target, fov }
}

export function frameSector(blocks: Block[], aspect: number, { shape, dressing }: Stadium): Shot {
  const view = dressing?.views?.[blocks[0].standId]
  const phone = aspect < 1
  const facing = (axis: 0 | 1) => Math.abs(blocks.reduce((sum, block) => sum + block.normal[axis], 0))
  const longSide = facing(1) > facing(0)
  const angle = MathUtils.degToRad(phone ? (longSide ? 14 : 13) : 10)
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
  return frameBlocks(blocks, MathUtils.degToRad(phone ? 40 : 34), aspect, phone ? 72 : FOV, 0.96)
}
