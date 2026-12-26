import { useEffect, useMemo } from 'react'
import { BOARD } from '../demo/hristoBotevVratsa'
import { noRaycast } from './band'
import { LampBank } from './Floodlights'
import { HristoBotevVratsaLayers } from './HristoBotevVratsaLayers'
import { merged, polar, R0 } from './hristoBotevVratsaYardKit'
import { buildOuter } from './hristoBotevVratsaYardOuter'
import { buildSouth } from './hristoBotevVratsaYardSouth'
import { signTexture, stoneTexture } from './hristoBotevVratsaYardTex'
import { buildTrack } from './hristoBotevVratsaYardTrack'
import { buildWalls } from './hristoBotevVratsaYardWalls'
import { useCrest } from './useCrest'
import { SCREEN_GAIN, useScoreScreen } from './useScoreScreen'

/** the track, front walls and rails, banks, gate, masts, the south walk and the video board */
export function HristoBotevVratsaYard() {
  const { pieces, lamps } = useMemo(() => {
    let lamps: ReturnType<typeof buildOuter> = []
    const pieces = merged((bag) => {
      buildTrack(bag)
      buildWalls(bag)
      buildSouth(bag)
      lamps = buildOuter(bag)
    })
    return { pieces, lamps }
  }, [])
  const crest = useCrest()
  const screen = useScoreScreen(BOARD.width, BOARD.height)
  const sign = useMemo(() => signTexture(crest), [crest])
  const stone = useMemo(stoneTexture, [])
  useEffect(() => () => sign.dispose(), [sign])
  useEffect(() => () => stone.dispose(), [stone])
  const [x, z] = polar(BOARD.deg, BOARD.radius - R0)

  return <>
    <HristoBotevVratsaLayers pieces={pieces} sign={sign} stone={stone} />
    <LampBank matrices={lamps} mast />
    <mesh position={[x, BOARD.y, z]} rotation-y={Math.PI / 2} raycast={noRaycast}>
      <planeGeometry args={[BOARD.width, BOARD.height]} />
      <meshBasicMaterial map={screen} color={SCREEN_GAIN} fog={false} />
    </mesh>
  </>
}
