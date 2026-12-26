import { useEffect, useMemo } from 'react'
import { buildGates, SCREEN } from './bonchukYardGate'
import { buildGround } from './bonchukYardGround'
import { buildStands } from './bonchukYardStands'
import { signAtlas } from './bonchukYardTex'
import { noRaycast } from './band'
import { yardBag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildGround(bag)
  buildStands(bag)
  buildGates(bag)
  return bag
}

/** the track and ground, the far stand, the bends, both gates with the scoreboard, the boards and the ground outside */
export function BonchukYard() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const atlas = useMemo(() => signAtlas(crest), [crest])
  useEffect(() => () => atlas.dispose(), [atlas])
  const screen = useScoreScreen(SCREEN.width, SCREEN.height)
  return <>
    <YantraParts bag={bag} />
    {/* one side only, so no word is ever read backwards */}
    <Solid pieces={bag.pieces.sign}>
      <meshStandardMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.2} roughness={0.85} />
    </Solid>
    <mesh position={[SCREEN.x, SCREEN.y, SCREEN.z]} rotation-y={-Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[SCREEN.width, SCREEN.height]} />
      <meshBasicMaterial map={screen} color={SCREEN_GAIN} toneMapped={false} />
    </mesh>
  </>
}
