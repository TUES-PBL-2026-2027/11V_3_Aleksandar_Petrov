import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { CameraControls, CameraControlsImpl } from '@react-three/drei'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import { EYE_HEIGHT, tierBack, tierTop } from '../stadium/geometry'
import { blockById, seatById, stadium, standById, useStore } from '../store'
import { useReducedMotion } from '../useReducedMotion'
import { FOV, clearElevation, frameBlocks as frame, frameOverview, frameSector, type Obstacle, type Shot } from './cameraFraming'
import { useWorld, type World } from './worldData'

export { FOV } from './cameraFraming'

const LOOK_SPEED = 0.12
const OVERVIEW_LOOK_SPEED = 0.3
const ROOF_EDGE = 0.9
// how far down and up the overview can be dragged: an elevation, and an angle from straight above
const LOWEST = MathUtils.degToRad(9)
const HIGHEST = MathUtils.degToRad(35)

const frameBlocks = (ids: string[], elev: number, aspect: number, fov?: number, width?: number, yaw?: number) =>
  frame(ids.map((id) => blockById.get(id)!), elev, aspect, fov, width, yaw)

/** the steepest look down at a block that still shows its top row below the front edge of the roof */
function underRoof(blockId: string) {
  const { profile, centroid } = blockById.get(blockId)!
  const { roof, shape } = stadium
  if (stadium.id === 'georgi-asparuhov') return Infinity
  // only the main stand of the national stadium has a canopy
  if (stadium.id === 'vasil-levski') return centroid[2] < -shape.r0 - roof.inner ? MathUtils.degToRad(9) : Infinity
  const head = tierTop(profile) + 1
  const behind = tierBack(profile) - roof.inner
  return behind > 0 ? Math.max(MathUtils.degToRad(9), Math.atan2(roof.hInner - ROOF_EDGE - head, behind)) : Infinity
}

function shotFor(level: string, standId: string | null, blockId: string | null, seatId: string | null, aspect: number, obstacles: Obstacle[]): Shot {
  // portrait screens need the camera further out to fit a whole stand, so they look down from higher up, over the opposite roof
  const elev = MathUtils.degToRad(aspect < 1 ? 24 : 12)
  if (level === 'stand' && standId) {
    const ids = standById.get(standId)!.blockIds
    if (stadium.id === 'vasil-levski') {
      const phone = aspect < 1
      // as low as possible, but a whole curved end stand pushes the camera far back, so it rises until it is inside the bowl, at most to the old high view
      const { a, r0 } = stadium.shape
      const [low, high] = standId === 'A' ? (phone ? [8, 16] : [4, 9]) : (phone ? [13, 26] : [7, 15])
      for (let tilt = low; ; tilt++) {
        const shot = frameBlocks(ids, MathUtils.degToRad(tilt), aspect, phone ? 72 : 49, 0.95)
        if (tilt >= high || Math.hypot(Math.max(0, Math.abs(shot.pos.x) - a), shot.pos.z) < r0) return shot
      }
    }
    if (stadium.id === 'georgi-asparuhov') {
      const phone = aspect < 1
      if (standId === 'A') return frameBlocks(ids, MathUtils.degToRad(phone ? 21 : 11), aspect)
      const awayFromMainRoof = standId === 'V'
      const angle = MathUtils.degToRad(phone ? (awayFromMainRoof ? 9 : 8) : 4)
      const field = awayFromMainRoof ? (phone ? 115 : 72) : (phone ? 76 : 58)
      return frameBlocks(ids, angle, aspect, field, 0.96)
    }
    return frameSector(ids.map((id) => blockById.get(id)!), aspect, stadium)
  }
  if ((level === 'block' || level === 'seat') && blockId) {
    if (level === 'seat' && seatId) {
      const { seat, block } = seatById.get(seatId)!
      const eye = new Vector3(seat.x, seat.y + (block.standing ? 1.65 : EYE_HEIGHT), seat.z)
      const look = new Vector3(0, 0, 0).sub(eye).normalize().multiplyScalar(0.1)
      return { pos: eye, target: eye.clone().add(look) }
    }
    const view = stadium.dressing?.views?.[blockId]
    return frameBlocks([blockId], view?.tilt ? MathUtils.degToRad(view.tilt) : Math.min(elev, underRoof(blockId)), aspect, undefined, undefined, view?.yaw)
  }
  return frameOverview(stadium, aspect, obstacles)
}

/** what the overview has to look over and stay out of */
const obstaclesOf = (world: World): Obstacle[] => [
  ...world.buildings.map(({ ring, height }) => ({ x: ring[0][0], z: ring[0][1], height: height + world.ground(...ring[0]) })),
  // the odd crown in front hides little
  ...world.trees.map(({ x, z, height }) => ({ x, z, height: height * 0.7 + world.ground(x, z) })),
]

const SEAT_MS = 1700
const SECTOR_MS = 1150
const MAP_MS = 850
// a hitch (shader compile, geometry upload) pauses the fly instead of skipping part of it
const MAX_STEP_MS = 60
export const SEAT_NEAR = 0.3

/** once the camera has left seat view, the match on the pitch can go */
function settle(c: CameraControlsImpl, level: string, obstacles: Obstacle[]) {
  applyLimits(c, level, obstacles)
  if (level !== 'seat') useStore.getState().endMatch()
}

type Tween = {
  start: Shot
  shot: Shot
  y0: number
  pi0: number
  y1: number
  pi1: number
  path: 'orbit' | 'straight' | 'portrait'
  fromSeat: boolean
  finish: () => void
  ms: number
  duration: number
}

const yawPitch = (d: Vector3) => [Math.atan2(d.x, d.z), Math.asin(d.y / d.length())]
const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))

// stand and block views are fixed framings; only the overview and the seat view can be dragged
function applyLimits(c: CameraControlsImpl, level: string, obstacles: Obstacle[]) {
  const seat = level === 'seat'
  const fixed = level === 'stand' || level === 'block'
  c.minDistance = 0.01
  c.maxDistance = 1000
  c.maxPolarAngle = seat ? Math.PI * 0.95 : level === 'overview' ? Math.PI / 2 - Math.max(LOWEST, clearElevation(obstacles, c.distance)) : Math.PI
  c.minPolarAngle = seat ? 0.05 : level === 'overview' ? HIGHEST : 0
  const speed = seat ? -LOOK_SPEED : fixed ? 0 : OVERVIEW_LOOK_SPEED
  c.azimuthRotateSpeed = speed
  c.polarRotateSpeed = speed
}

export function CameraRig() {
  const ref = useRef<CameraControlsImpl>(null)
  const world = useWorld(stadium.id)
  const obstacles = useMemo(() => obstaclesOf(world), [world])
  const level = useStore((s) => s.level)
  const standId = useStore((s) => s.standId)
  const blockId = useStore((s) => s.blockId)
  const seatId = useStore((s) => s.seatId)
  const aspect = useThree((s) => s.size.width / s.size.height)
  const camera = useThree((s) => s.camera) as PerspectiveCamera
  const reduced = useReducedMotion()
  const firstView = useRef(true)

  useLayoutEffect(() => {
    const c = ref.current!
    // no zooming or panning anywhere: drag only rotates
    const { NONE } = CameraControlsImpl.ACTION
    c.mouseButtons.wheel = NONE
    c.mouseButtons.middle = NONE
    c.mouseButtons.right = NONE
    c.touches.two = NONE
    c.touches.three = NONE
  }, [])

  const seatView = level === 'seat'
  const viewSeat = seatView ? seatId : null
  const previous = useRef({ level, standId })
  const tween = useRef<Tween | null>(null)

  useLayoutEffect(() => {
    const c = ref.current!
    const shot = shotFor(level, standId, blockId, viewSeat, aspect, obstacles)
    const from = previous.current
    const turning = seatView !== (from.level === 'seat')
    const crossing = from.standId && standId && from.standId !== standId
    previous.current = { level, standId }
    const intro = firstView.current
    firstView.current = false
    useStore.setState({ labelsReady: false })
    const finish = () => {
      settle(c, level, obstacles)
      if (level === 'overview' || level === 'stand') useStore.setState({ labelsReady: true })
    }
    tween.current = null
    if (reduced) {
      camera.fov = shot.fov ?? FOV
      camera.updateProjectionMatrix()
      c.setLookAt(shot.pos.x, shot.pos.y, shot.pos.z, shot.target.x, shot.target.y, shot.target.z, false)
      finish()
      return
    }
    const start = intro
      ? { pos: shot.pos.clone().multiplyScalar(1.25).add(new Vector3(0, 30, 0)), target: shot.target }
      : { pos: c.getPosition(new Vector3(), false), target: c.getTarget(new Vector3(), false) }
    const [y0, pi0] = yawPitch(start.target.clone().sub(start.pos))
    const [y1, pi1] = yawPitch(shot.target.clone().sub(shot.pos))
    // an orbit between sectors would swing through the corner stands
    tween.current = {
      start: { ...start, fov: camera.fov }, y0, pi0, y1: y0 + wrapAngle(y1 - y0), pi1, shot, ms: 0, fromSeat: from.level === 'seat', finish,
      duration: turning ? SEAT_MS : crossing || intro ? SECTOR_MS : MAP_MS,
      path: turning ? 'straight' : !crossing ? 'orbit' : aspect < 1 ? 'portrait' : 'straight',
    }
  }, [level, standId, blockId, seatView, viewSeat, aspect, reduced, camera, obstacles])

  useFrame(({ invalidate }, dt) => {
    const c = ref.current
    if (!c) return
    const tw = tween.current
    // depth gets finer with the near plane further out, which keeps layers a few cm apart from flickering when seen from above
    const near = seatView || tw?.fromSeat ? SEAT_NEAR : MathUtils.clamp(c.distance * 0.04, SEAT_NEAR, 6)
    if (Math.abs(camera.near - near) > near * 0.05) {
      camera.near = near
      camera.updateProjectionMatrix()
    }
    if (tw) {
      invalidate()
      tw.ms += Math.min(dt * 1000, MAX_STEP_MS)
      const k = Math.min(1, tw.ms / tw.duration)
      const e = k * k * (3 - 2 * k)
      const pos = tw.start.pos.clone().lerp(tw.shot.pos, e)
      const target = tw.start.target.clone().lerp(tw.shot.target, e)
      const yaw = tw.y0 + (tw.y1 - tw.y0) * e
      const pitch = tw.path === 'portrait'
        ? yawPitch(target.clone().sub(pos))[1]
        : tw.pi0 + (tw.pi1 - tw.pi0) * e
      const dir = new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      const distance = MathUtils.lerp(tw.start.pos.distanceTo(tw.start.target), tw.shot.pos.distanceTo(tw.shot.target), e)
      if (tw.path === 'orbit') pos.copy(target).addScaledVector(dir, -distance)
      else target.copy(pos).addScaledVector(dir, distance)
      const fov = MathUtils.lerp(tw.start.fov ?? FOV, tw.shot.fov ?? FOV, e)
      if (camera.fov !== fov) {
        camera.fov = fov
        camera.updateProjectionMatrix()
      }
      c.setLookAt(pos.x, pos.y, pos.z, target.x, target.y, target.z, false)
      if (k === 1) {
        tween.current = null
        tw.finish()
      }
      return
    }
  }, -2)

  return <CameraControls ref={ref} makeDefault />
}
