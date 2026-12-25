import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { GROUND_GRAIN, useGrain } from './grain'
import { Solid } from './LautaMainSolid'
import { buildFrontFence } from './tichaFarFence'
import { buildGuestCurve } from './tichaFarGuest'
import { FLAT_MATS, MESH_MATS, farBag } from './tichaFarKit'
import { buildOpenAndScoreboard, SCOREBOARD } from './tichaFarOpen'
import { buildGreenSteps } from './tichaFarSteps'
import { board1913Texture, buildTopAndCabin } from './tichaFarTop'
import { useScoreScreen } from './useScoreScreen'

const VIDEO_GAIN = 1.12
// beat Pitch.tsx polygonOffset (-1, -1) and contact shadows (-3, -3) on low open-end ground sheets
const GROUND_OFFSET = new Set(['asphalt', 'paving', 'sand'])

function build() {
  const bag = farBag()
  buildFrontFence(bag)
  const stepShell = buildGreenSteps(bag)
  const board1913 = buildTopAndCabin(bag)
  buildGuestCurve(bag)
  const scoreboard = buildOpenAndScoreboard(bag)
  return { pieces: bag.pieces, stepShell, board1913, scoreboard }
}

/** front fence, Сектор Б, visitors' curve, open end, camera cabin and scoreboard */
export function TichaFar() {
  const grain = useGrain()
  const { pieces, stepShell, board1913, scoreboard } = useMemo(build, [])
  const meshMap = useMemo(() => meshTexture([0.1, 0.19]), [])
  const sign1913 = useMemo(() => board1913Texture(), [])
  const scoreMap = useScoreScreen(SCOREBOARD.width, SCOREBOARD.height)
  useEffect(() => () => {
    meshMap.dispose()
    sign1913.dispose()
    stepShell.dispose()
    board1913.dispose()
    scoreboard.dispose()
  }, [meshMap, sign1913, stepShell, board1913, scoreboard])
  const concrete = useConcrete()

  return <>
    <mesh geometry={stepShell} raycast={noRaycast}>
      <meshStandardMaterial {...concrete.maps} color={concrete.color} vertexColors roughness={0.98} side={DoubleSide} />
    </mesh>
    <mesh geometry={board1913} raycast={noRaycast}>
      <meshStandardMaterial map={sign1913} emissive="#ffffff" emissiveMap={sign1913} emissiveIntensity={0.14} roughness={0.82} side={DoubleSide} />
    </mesh>
    <mesh geometry={scoreboard} raycast={noRaycast}>
      <meshBasicMaterial map={scoreMap} color={[VIDEO_GAIN, VIDEO_GAIN, VIDEO_GAIN]} fog={false} side={DoubleSide} />
    </mesh>
    {FLAT_MATS.map(([name, color, glow, rough = 0.85]) => pieces[name].length > 0 && (
      <Solid key={name} pieces={pieces[name]}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={glow}
          roughness={rough}
          {...grain(GROUND_GRAIN[name] ?? 'plaster')}
          side={DoubleSide}
          polygonOffset={GROUND_OFFSET.has(name)}
          polygonOffsetFactor={GROUND_OFFSET.has(name) ? -4 : 0}
          polygonOffsetUnits={GROUND_OFFSET.has(name) ? -4 : 0}
        />
      </Solid>
    ))}
    {([['concrete', '#a4a6a2'], ['bare', '#d2d3cd']] as const).map(([name, color]) => pieces[name].length > 0 && (
      <Solid key={name} pieces={pieces[name]}>
        <meshLambertMaterial {...concrete.maps} color={color} side={DoubleSide} />
      </Solid>
    ))}
    {MESH_MATS.map(([name, color, glow]) => pieces[name].length > 0 && (
      <Solid key={name} pieces={pieces[name]}>
        <meshStandardMaterial
          map={meshMap}
          color={color}
          emissive={color}
          emissiveIntensity={glow}
          alphaTest={0.2}
          roughness={0.78}
          side={DoubleSide}
        />
      </Solid>
    ))}
  </>
}
