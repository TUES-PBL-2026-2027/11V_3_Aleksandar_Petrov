import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { noRaycast } from './band'
import { LampBank } from './Floodlights'
import { useGrain } from './grain'
import { yardBag } from './ivayloYardKit'
import { buildBend } from './pirinYardBend'
import { buildGround } from './pirinYardGround'
import { hillGeometry } from './pirinYardHill'
import { buildOuter } from './pirinYardOuter'
import { signAtlas } from './pirinYardTex'
import { Solid } from './LautaMainSolid'
import { useCrest } from './useCrest'
import { YantraParts } from './YantraParts'

function build() {
  const bag = yardBag()
  buildGround(bag)
  buildBend(bag)
  return { bag, lamps: buildOuter(bag), hill: hillGeometry() }
}

/** the field's edge, the turf, the bend, the club house, the masts, the hill and the ground */
export function PirinYard() {
  const grain = useGrain()
  const { bag, lamps, hill } = useMemo(build, [])
  const crest = useCrest()
  const atlas = useMemo(() => signAtlas(crest), [crest])
  useEffect(() => () => atlas.dispose(), [atlas])
  // nets and shelter sides, each in its own colour
  const clear = useMemo(() => Object.entries(bag.pieces).filter(([key]) => key.startsWith('clear|')), [bag])
  return <>
    <YantraParts bag={bag} />
    <mesh geometry={hill} raycast={noRaycast}>
      <meshLambertMaterial vertexColors {...grain('land')} emissive="#1a2016" side={DoubleSide} />
    </mesh>
    {/* one side only, so no word is ever read backwards */}
    <Solid pieces={bag.pieces.sign}>
      <meshStandardMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.2} roughness={0.85} alphaTest={0.5} />
    </Solid>
    {clear.map(([key, pieces]) => <Solid key={key} pieces={pieces}>
      <meshLambertMaterial color={key.split('|')[1]} transparent opacity={0.35} side={DoubleSide} depthWrite={false} />
    </Solid>)}
    <LampBank matrices={lamps} mast />
  </>
}
