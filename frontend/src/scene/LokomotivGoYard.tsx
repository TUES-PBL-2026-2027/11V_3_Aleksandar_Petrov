import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { LampBank } from './Floodlights'
import { yardBag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { buildBank } from './lokomotivGoYardBank'
import { buildGround } from './lokomotivGoYardGround'
import { buildMasts, buildProps, SCREEN, SCREEN_TURN } from './lokomotivGoYardProps'
import { buildStands } from './lokomotivGoYardStands'
import { signAtlas } from './lokomotivGoYardTex'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildGround(bag)
  buildStands(bag)
  buildBank(bag)
  buildProps(bag)
  return { bag, lamps: buildMasts(bag) }
}

/** the track, fences, benches, gates, masts, banks and everything outside */
export function LokomotivGoYard() {
  const { bag, lamps } = useMemo(build, [])
  const crest = useCrest()
  const atlas = useMemo(() => signAtlas(crest), [crest])
  useEffect(() => () => atlas.dispose(), [atlas])
  const wire = useMemo(() => meshTexture([0.25, 0.25]), [])
  useEffect(() => () => wire.dispose(), [wire])
  const screen = useScoreScreen(SCREEN.width, SCREEN.height)
  return <>
    <YantraParts bag={bag} />
    {/* one side only, so no word is ever read backwards */}
    <Solid pieces={bag.pieces.sign}>
      <meshStandardMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.2} roughness={0.85} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} />
    </Solid>
    <Solid pieces={bag.pieces.mesh}>
      <meshStandardMaterial map={wire} color="#d9d2c4" emissive="#4a4640" transparent alphaTest={0.08} depthWrite={false} side={DoubleSide} />
    </Solid>
    <LampBank matrices={lamps} mast />
    <group position={[SCREEN.x, SCREEN.y, SCREEN.z]} rotation-y={SCREEN_TURN}>
      <mesh position-z={0.01} raycast={noRaycast}>
        <planeGeometry args={[SCREEN.width, SCREEN.height]} />
        <meshBasicMaterial map={screen} color={SCREEN_GAIN} toneMapped={false} />
      </mesh>
    </group>
  </>
}
