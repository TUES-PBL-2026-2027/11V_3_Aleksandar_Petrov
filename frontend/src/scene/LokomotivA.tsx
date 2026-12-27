import { useEffect, useMemo } from 'react'
import { DoubleSide, PlaneGeometry } from 'three'
import { SCOREBOARD } from '../demo/lokomotivSofia'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { buildLokomotivAGrounds } from './lokomotivAGrounds'
import { buildLokomotivAHall } from './lokomotivAHall'
import { fasciaSignTexture, hallPanelTexture, perimeterBannerTexture, tunnelHoodTexture } from './lokomotivATextures'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'

const BOARD_RED = '#8f1c20'

function Scoreboard() {
  const { x, z, width, height, bottom } = SCOREBOARD
  const screenMap = useScoreScreen(width - 0.16, height - 0.16)
  const yaw = Math.atan2(-x, -z)
  const frameThick = 0.24
  const depth = 0.42
  const cy = bottom + height / 2
  const faceGeo = useMemo(() => new PlaneGeometry(width - 0.16, height - 0.16), [width, height])
  useEffect(() => () => faceGeo.dispose(), [faceGeo])

  return (
    <group position={[x, 0, z]} rotation={[0, yaw, 0]}>
      {/* two slim dark steel posts anchored into the ground */}
      <mesh position={[-width * 0.28, (bottom - 0.2) / 2, -0.06]} raycast={noRaycast}>
        <boxGeometry args={[0.2, bottom + 0.2, 0.2]} />
        <meshStandardMaterial color="#1f2328" roughness={0.75} metalness={0.35} />
      </mesh>
      <mesh position={[width * 0.28, (bottom - 0.2) / 2, -0.06]} raycast={noRaycast}>
        <boxGeometry args={[0.2, bottom + 0.2, 0.2]} />
        <meshStandardMaterial color="#1f2328" roughness={0.75} metalness={0.35} />
      </mesh>
      {/* dark rear housing */}
      <mesh position={[0, cy, -depth / 2]} raycast={noRaycast}>
        <boxGeometry args={[width + frameThick, height + frameThick, depth]} />
        <meshStandardMaterial color="#14161a" roughness={0.85} />
      </mesh>
      {/* iconic deep red outer cabinet frame (board-01.jpg) */}
      <mesh position={[0, cy + height / 2 + frameThick / 2, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[width + frameThick * 2, frameThick, depth + 0.08]} />
        <meshStandardMaterial color={BOARD_RED} emissive={BOARD_RED} emissiveIntensity={0.14} roughness={0.65} />
      </mesh>
      <mesh position={[0, cy - height / 2 - frameThick / 2, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[width + frameThick * 2, frameThick, depth + 0.08]} />
        <meshStandardMaterial color={BOARD_RED} emissive={BOARD_RED} emissiveIntensity={0.14} roughness={0.65} />
      </mesh>
      <mesh position={[-width / 2 - frameThick / 2, cy, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[frameThick, height, depth + 0.08]} />
        <meshStandardMaterial color={BOARD_RED} emissive={BOARD_RED} emissiveIntensity={0.14} roughness={0.65} />
      </mesh>
      <mesh position={[width / 2 + frameThick / 2, cy, 0.02]} raycast={noRaycast}>
        <boxGeometry args={[frameThick, height, depth + 0.08]} />
        <meshStandardMaterial color={BOARD_RED} emissive={BOARD_RED} emissiveIntensity={0.14} roughness={0.65} />
      </mesh>
      {/* LED screen face using shared useScoreScreen (both crests, score, match time) */}
      <mesh geometry={faceGeo} position={[0, cy, 0.06]} raycast={noRaycast}>
        <meshBasicMaterial map={screenMap} color={SCREEN_GAIN} fog={false} />
      </mesh>
    </group>
  )
}

/** Сектор А: main hall, canopy, annexes, booths, hospitality parapets, tunnel hood, track oval, turf patches & real scoreboard */
export function LokomotivA() {
  const hall = useMemo(buildLokomotivAHall, [])
  const grounds = useMemo(buildLokomotivAGrounds, [])
  const crest = useCrest()
  const concrete = useConcrete()
  const grain = useGrain()

  const maps = useMemo(() => ({
    fascia: fasciaSignTexture(),
    panel: hallPanelTexture(crest),
    tunnel: tunnelHoodTexture(crest),
    banner: perimeterBannerTexture(crest),
    wire: meshTexture([0.1, 0.16]),
  }), [crest])

  useEffect(() => () => {
    Object.values(maps).forEach((t) => t.dispose())
    Object.values(hall).forEach((list) => list.forEach((g) => g.dispose()))
    Object.values(grounds).forEach((list) => list.forEach((g) => g.dispose()))
  }, [maps, hall, grounds])

  return (
    <group>
      {/* main hall & canopy */}
      <Solid pieces={hall.blackWall}><meshStandardMaterial color="#d9d6cc" emissive="#77746a" emissiveIntensity={0.25} roughness={0.9} side={DoubleSide} {...grain('plaster')} /></Solid>
      <Solid pieces={hall.roofTar}><meshStandardMaterial color="#8b9096" emissive="#43474d" emissiveIntensity={0.2} roughness={0.95} side={DoubleSide} {...grain('membrane')} /></Solid>
      <Solid pieces={hall.paleConcrete}><meshStandardMaterial {...concrete.maps} color="#d6d0c4" emissive="#8f897c" emissiveIntensity={0.22} roughness={0.92} side={DoubleSide} /></Solid>
      <Solid pieces={hall.stucco}><meshStandardMaterial color="#d4d4cf" emissive="#b8b8b0" emissiveIntensity={0.14} roughness={0.85} side={DoubleSide} {...grain('plaster')} /></Solid>
      <Solid pieces={hall.redTrim}><meshStandardMaterial color="#a61e26" emissive="#701318" emissiveIntensity={0.18} roughness={0.78} side={DoubleSide} /></Solid>
      <Solid pieces={hall.darkFrame}><meshStandardMaterial color="#202329" roughness={0.85} side={DoubleSide} /></Solid>
      <Solid pieces={hall.windowGlass}><meshStandardMaterial color="#1e2d3d" emissive="#0c1520" emissiveIntensity={0.22} roughness={0.35} transparent opacity={0.48} {...MIRROR} depthWrite={false} side={DoubleSide} /></Solid>
      <Solid pieces={hall.yellowPaint}><meshStandardMaterial color="#d8b818" emissive="#b89810" emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} /></Solid>
      <Solid pieces={hall.boothWhite}><meshStandardMaterial color="#e0e2dd" emissive="#b8bcb4" emissiveIntensity={0.16} roughness={0.82} side={DoubleSide} /></Solid>
      <Solid pieces={hall.steel}><meshStandardMaterial color="#454b54" roughness={0.7} metalness={0.3} side={DoubleSide} /></Solid>
      <Solid pieces={hall.fasciaSign}><meshStandardMaterial map={maps.fascia} emissive="#ffffff" emissiveMap={maps.fascia} emissiveIntensity={0.42} roughness={0.8} /></Solid>
      <Solid pieces={hall.hallPanel}><meshStandardMaterial map={maps.panel} emissive="#ffffff" emissiveMap={maps.panel} emissiveIntensity={0.22} roughness={0.82} /></Solid>
      <Solid pieces={hall.tunnelArt}><meshStandardMaterial map={maps.tunnel} emissive="#ffffff" emissiveMap={maps.tunnel} emissiveIntensity={0.2} roughness={0.82} /></Solid>

      {/* pitch surround, weathered grey track, turf patches & open curves */}
      <Solid pieces={grounds.track}><meshStandardMaterial color="#8d8f8d" {...grain('asphalt')} emissive="#66686a" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} /></Solid>
      <Solid pieces={grounds.turf}><meshStandardMaterial color="#3c732e" {...grain('grass')} emissive="#1c3815" emissiveIntensity={0.16} roughness={0.95} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></Solid>
      <Solid pieces={grounds.wallConcrete}><meshLambertMaterial {...concrete.maps} color="#96948e" side={DoubleSide} /></Solid>
      <Solid pieces={grounds.banner}><meshStandardMaterial map={maps.banner} emissive="#ffffff" emissiveMap={maps.banner} emissiveIntensity={0.2} roughness={0.8} side={DoubleSide} /></Solid>
      <Solid pieces={grounds.embankment}><meshLambertMaterial color="#5f8c40" {...grain('wild')} emissive="#1f3413" side={DoubleSide} /></Solid>
      <Solid pieces={grounds.steel}><meshStandardMaterial color="#3a4048" roughness={0.7} metalness={0.3} side={DoubleSide} /></Solid>
      <Solid pieces={grounds.wireFence}><meshStandardMaterial map={maps.wire} color="#c4ccd4" emissive="#2a3038" roughness={0.8} transparent depthWrite={false} side={DoubleSide} /></Solid>
      <Solid pieces={grounds.gateYellow}><meshStandardMaterial color="#d8b818" emissive="#a88c0e" emissiveIntensity={0.18} roughness={0.8} side={DoubleSide} /></Solid>

      {/* real red-framed LED scoreboard */}
      <Scoreboard />
    </group>
  )
}
