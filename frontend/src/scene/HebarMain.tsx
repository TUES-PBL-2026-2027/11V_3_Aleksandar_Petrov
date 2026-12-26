import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { noRaycast } from './band'
import { buildBack } from './hebarMainBack'
import { roofY } from './hebarMainKit'
import { buildRoof, SCREEN } from './hebarMainRoof'
import { buildStand } from './hebarMainStand'
import { LETTERS, lettersTexture, panelTexture } from './hebarMainTex'
import { yardBag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildStand(bag)
  buildRoof(bag)
  buildBack(bag)
  return bag
}

/** the new main stand: walk and glass fence, players' tunnel, shelters, gallery, screen, roof with its letters, the club house and camera tower */
export function HebarMain() {
  const bag = useMemo(build, [])
  const crest = useCrest()
  const panel = useMemo(() => panelTexture(crest), [crest])
  useEffect(() => () => panel.dispose(), [panel])
  const letters = useMemo(lettersTexture, [])
  useEffect(() => () => letters.dispose(), [letters])
  const screen = useScoreScreen(SCREEN.w, SCREEN.h)
  return <>
    <YantraParts bag={bag} panel={panel} />
    <Solid pieces={bag.pieces.clear}>
      <meshStandardMaterial color="#cfe2e6" transparent opacity={0.13} roughness={0.2} depthWrite={false} side={DoubleSide} />
    </Solid>
    <mesh position={[SCREEN.x, SCREEN.y, SCREEN.z]} raycast={noRaycast}>
      <planeGeometry args={[SCREEN.w, SCREEN.h]} />
      <meshBasicMaterial map={screen} color={SCREEN_GAIN} toneMapped={false} />
    </mesh>
    <mesh position={[0, roofY(-43.3) + 0.14, -43.08]} raycast={noRaycast}>
      <planeGeometry args={[LETTERS.w, LETTERS.h]} />
      <meshStandardMaterial map={letters} emissive="#ffffff" emissiveMap={letters} emissiveIntensity={0.35} roughness={0.8} alphaTest={0.5} />
    </mesh>
  </>
}
