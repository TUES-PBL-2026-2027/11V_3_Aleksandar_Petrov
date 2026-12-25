import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Texture } from 'three'
import { PITCH, pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import { band, noRaycast, rectPaths, segPaths, whole } from './band'
import { clubBoardTexture } from './canvasTextures'
import { useCrest } from './useCrest'
import { useScoreScreen } from './useScoreScreen'
import { BOARDS, BOARD_GAPS, RIBBON, VIDEO, look, nationalStadium, openAir, ribbonSlots, videoCorners } from './layout'

const { shape } = stadium
// content crawls slowly; wrapping is exact because the texture repeats
const BOARD_SPEED = 0.35
const BOARD_GAIN = 1.36
const RIBBON_GAIN = 0.95
const panel = openAir && !nationalStadium ? look.club : stadium.dressing?.homeKit?.shirt ?? look.club
// slightly above 1 stays under the bloom threshold, so the panels read bright without glowing
const VIDEO_GAIN = 1.12

function useCrawl(tex: Texture, tile: number, speed: number) {
  useFrame((_, dt) => {
    tex.offset.x = (tex.offset.x + (Math.min(dt, 0.1) * speed) / tile) % 1
  })
}

// the LED band under the roof edge, running the club's panels
function Ribbon() {
  const logo = useCrest()
  const { screen, frame, strip } = useMemo(() => {
    const [front, back] = [0, RIBBON.depth].map((extra) => segPaths(shape, whole(ribbonSlots), RIBBON.d + extra))
    const [y0, y1] = [RIBBON.bottom, RIBBON.top]
    return {
      screen: band([{ paths: front, y: y0 }, { paths: front, y: y1 }]),
      frame: band([{ paths: front, y: y0 - 0.12 }, { paths: back, y: y0 - 0.12 }, { paths: back, y: y1 + 0.1 }, { paths: front, y: y1 + 0.1 }]),
      strip: clubBoardTexture(y1 - y0, panel, logo),
    }
  }, [logo])
  useCrawl(strip.tex, strip.tile, BOARD_SPEED)
  return (
    <group>
      <mesh geometry={screen} raycast={noRaycast}>
        <meshBasicMaterial map={strip.tex} color={[RIBBON_GAIN, RIBBON_GAIN, RIBBON_GAIN]} fog={false} />
      </mesh>
      <mesh geometry={frame} raycast={noRaycast}>
        <meshStandardMaterial color="#07090c" roughness={0.8} side={2} />
      </mesh>
    </group>
  )
}

function PitchBoards() {
  const logo = useCrest()
  const { face, housing, strip } = useMemo(() => {
    const [x, z] = [PITCH.length / 2 + BOARDS.ends, PITCH.width / 2 + BOARDS.off]
    const front = rectPaths(x, z, BOARD_GAPS)
    const back = rectPaths(x + BOARDS.depth, z + BOARDS.depth, BOARD_GAPS)
    return {
      face: band([{ paths: front, y: 0 }, { paths: front, y: BOARDS.height }]),
      housing: band([{ paths: front, y: BOARDS.height }, { paths: back, y: BOARDS.height }, { paths: back, y: 0 }]),
      strip: clubBoardTexture(BOARDS.height, panel, logo),
    }
  }, [logo])
  const tex = strip.tex
  useCrawl(tex, strip.tile, BOARD_SPEED)
  return (
    <group>
      <mesh geometry={face} raycast={noRaycast}>
        <meshBasicMaterial map={tex} color={[BOARD_GAIN, BOARD_GAIN, BOARD_GAIN]} fog={false} />
      </mesh>
      <mesh geometry={housing} raycast={noRaycast}>
        <meshStandardMaterial color={look.boardBack} roughness={0.8} side={2} />
      </mesh>
    </group>
  )
}

function VideoBoards() {
  const texture = useScoreScreen(VIDEO.width, VIDEO.height)
  const boards = useMemo(() => videoCorners.map((slot) => {
    const p = pathPoint(shape, slot, 0.5, RIBBON.d - 0.3)
    return { slot, position: [p.x, RIBBON.top - VIDEO.height / 2, p.z] as const, rotation: Math.atan2(-p.nx, -p.nz) }
  }), [])
  return boards.map(({ slot, position, rotation }) => (
    <group key={slot} position={position} rotation-y={rotation}>
      <mesh position-z={-0.16} raycast={noRaycast}>
        <boxGeometry args={[VIDEO.width + 0.3, VIDEO.height + 0.3, 0.26]} />
        <meshStandardMaterial color="#07090c" roughness={0.8} />
      </mesh>
      <mesh raycast={noRaycast}>
        <planeGeometry args={[VIDEO.width, VIDEO.height]} />
        <meshBasicMaterial map={texture} color={[VIDEO_GAIN, VIDEO_GAIN, VIDEO_GAIN]} fog={false} />
      </mesh>
    </group>
  ))
}

export function Screens() {
  return (
    <group>
      {ribbonSlots.length > 0 && <Ribbon />}
      <PitchBoards />
      {videoCorners.length > 0 && <VideoBoards />}
    </group>
  )
}
