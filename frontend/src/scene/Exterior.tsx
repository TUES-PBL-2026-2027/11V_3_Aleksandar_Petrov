import { useMemo } from 'react'
import { Euler } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { COLORS } from '../colors'
import { SLOTS, pathPoint, slotLength, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { type Path, type Seg, along, band, boxMatrix, carve, noRaycast, segPaths, whole } from './band'
import { GLASS_BAY, crestTexture, facadeTextures, glassTexture } from './canvasTextures'
import { ringGeometry } from './extrude'
import { CORE, LOBBY, SKIN, facadeD, rear } from './layout'
import { Members } from './Members'
import { useCrest } from './useCrest'

const { shape } = stadium
const STEPS = 16
const CREST = { radius: 4.5, at: 0.38, lift: 0.25 }
const DOOR = { width: 3.2, height: 3.4, depth: 0.3, at: [0.2, 0.8] }

function buildExterior() {
  const length = (slot: Parameters<typeof slotLength>[1]) => slotLength(shape, slot, SKIN.glass)
  const lobby: Seg[] = LOBBY ? [{ slot: LOBBY.slot, s0: LOBBY.s0, s1: LOBBY.s1 }] : []
  const plain = LOBBY ? carve(whole(SLOTS), [{ slot: LOBBY.slot, s: 0.5, width: LOBBY.width }], length) : whole(SLOTS)
  const at = (segs: Seg[], d: number) => segPaths(shape, segs, d)

  // the pillow: every row has the same number of points, so it is one smooth sheet; over the lobby it starts higher
  const sheet = (segs: Seg[], y0: number) => band(Array.from({ length: STEPS + 1 }, (_, i) => {
    const y = y0 + ((SKIN.top - y0) * i) / STEPS
    return { paths: at(segs, facadeD(y)), y }
  }))
  const facade = mergeGeometries([sheet(plain, SKIN.ground), ...(LOBBY ? [sheet(lobby, SKIN.lobby)] : [])])

  const flat = (a: Path[], b: Path[], y: number) => band([{ paths: a, y }, { paths: b, y }])
  const wall = (paths: Path[], y0: number, y1: number) => band([{ paths, y: y0 }, { paths, y: y1 }])
  const glass = [wall(at(plain, SKIN.glass), SKIN.floor, SKIN.ground)]
  const soffit = [flat(at(plain, SKIN.glass), at(plain, SKIN.base), SKIN.ground)]
  const mullions = along(at(plain, SKIN.glass), GLASS_BAY).map((p) => boxMatrix(p.x, (SKIN.floor + SKIN.ground) / 2, p.z, p.rot, 0.22, SKIN.ground - SKIN.floor, 0.1))
  const doors = SLOTS.flatMap((slot) => (slot.length === 1 ? DOOR.at : []).map((s) => {
    const p = pathPoint(shape, slot, s, SKIN.glass)
    return boxMatrix(p.x, SKIN.floor + DOOR.height / 2 + 0.6, p.z, Math.atan2(p.nx, p.nz), DOOR.width, DOOR.height, DOOR.depth)
  }))

  if (LOBBY) {
    const front = at(lobby, LOBBY.front)
    const side = [LOBBY.s0, LOBBY.s1].map((s): Path => [SKIN.glass, LOBBY.front].map((d) => {
      const p = pathPoint(shape, LOBBY!.slot, s, d)
      return [p.x, p.z]
    }))
    glass.push(wall(front, SKIN.floor, SKIN.lobby), wall(side, SKIN.floor, SKIN.lobby))
    soffit.push(flat(front, at(lobby, facadeD(SKIN.lobby)), SKIN.lobby))
    mullions.push(...along(front, GLASS_BAY * 1.5).map((p) => boxMatrix(p.x, (SKIN.floor + SKIN.lobby) / 2, p.z, p.rot, 0.3, SKIN.lobby - SKIN.floor, 0.12)))
  }

  const core = ringGeometry(shape, [[CORE, SKIN.floor], [CORE, tierTop(rear) + 0.01]], false)
  return { facade, glass: mergeGeometries(glass), soffit: mergeGeometries(soffit), mullions, doors, core }
}

/** the crest disc on the lamellas above the main entrance, leaning with the facade */
function Crest() {
  const logo = useCrest()
  const tex = useMemo(() => logo && crestTexture(logo, COLORS.glow), [logo])
  if (!LOBBY || !tex) return null
  const y = SKIN.lobby + (SKIN.top - SKIN.lobby) * CREST.at
  const p = pathPoint(shape, LOBBY.slot, 0.5, facadeD(y) + CREST.lift)
  const lean = Math.atan2(facadeD(y + 0.5) - facadeD(y - 0.5), 1)
  return (
    <mesh position={[p.x, y, p.z]} rotation={new Euler(lean, Math.atan2(p.nx, p.nz), 0, 'YXZ')} raycast={noRaycast}>
      <circleGeometry args={[CREST.radius, 48]} />
      <meshBasicMaterial map={tex} color={[1.15, 1.15, 1.15]} />
    </mesh>
  )
}

export function Exterior() {
  const { facade, glass, soffit, mullions, doors, core } = useMemo(buildExterior, [])
  const lamella = useMemo(() => facadeTextures(COLORS.glow), [])
  const warm = useMemo(() => glassTexture(SKIN.ground - SKIN.floor), [])
  return (
    <group>
      <mesh geometry={facade} raycast={noRaycast}>
        <meshStandardMaterial map={lamella.map} color="#ffffff" emissive="#ffffff" emissiveMap={lamella.emissive} emissiveIntensity={0.7} metalness={0.3} roughness={0.5} envMapIntensity={1} side={2} />
      </mesh>
      <mesh geometry={glass} raycast={noRaycast}>
        <meshStandardMaterial color="#0d1218" roughness={0.18} metalness={0.5} emissive="#ffffff" emissiveMap={warm} emissiveIntensity={1.7} envMapIntensity={0.8} side={2} />
      </mesh>
      <mesh geometry={soffit} raycast={noRaycast}>
        <meshStandardMaterial color="#2a2522" roughness={0.7} metalness={0.3} emissive="#ff9a55" emissiveIntensity={0.18} side={2} />
      </mesh>
      <mesh geometry={core} raycast={noRaycast}>
        <meshStandardMaterial color="#2f333a" roughness={0.92} side={2} />
      </mesh>
      <Members matrices={mullions}>
        <meshStandardMaterial color="#3a3530" roughness={0.45} metalness={0.5} />
      </Members>
      <Members matrices={doors}>
        <meshBasicMaterial color={[2.1, 1.5, 0.95]} toneMapped={false} />
      </Members>
      <Crest />
    </group>
  )
}
