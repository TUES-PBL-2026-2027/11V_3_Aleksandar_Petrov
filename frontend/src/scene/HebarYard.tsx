import { useEffect, useMemo } from 'react'
import { LampBank } from './Floodlights'
import { buildBends } from './hebarYardBends'
import { buildFar } from './hebarYardFar'
import { buildGround } from './hebarYardGround'
import { buildMasts } from './hebarYardMasts'
import { signAtlas } from './hebarYardTex'
import { yardBag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildGround(bag)
  buildFar(bag)
  buildBends(bag)
  return { bag, lamps: buildMasts(bag) }
}

/** the field's ground, the far stand, both bends, the masts, the boards and the ground outside */
export function HebarYard() {
  const { bag, lamps } = useMemo(build, [])
  const crest = useCrest()
  const atlas = useMemo(() => signAtlas(crest), [crest])
  useEffect(() => () => atlas.dispose(), [atlas])
  return <>
    <YantraParts bag={bag} />
    {/* one side only, so no word is ever read backwards */}
    <Solid pieces={bag.pieces.sign}>
      <meshStandardMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.2} roughness={0.85} />
    </Solid>
    <LampBank matrices={lamps} mast />
  </>
}
