import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { Pile, type Piles } from './ivayloMainKit'
import { buildRoof } from './ivayloMainRoof'
import { buildStand } from './ivayloMainStand'
import { shellTexture, signTexture } from './ivayloMainTex'
import { buildTunnel } from './ivayloMainTunnel'
import { preloadPicture, useCrest } from './useCrest'

preloadPicture('/assets/textures/ivaylo-tent.webp')

function build() {
  const piles: Piles = { solid: new Pile(), rear: new Pile(), glass: new Pile(), shell: new Pile(), signs: new Pile() }
  buildRoof(piles)
  buildStand(piles)
  buildTunnel(piles)
  return { solid: piles.solid.build(), rear: piles.rear.build(), glass: piles.glass.build(), shell: piles.shell.build(), signs: piles.signs.build() }
}

/** the main stand of „Ивайло“: the canopy, the rooms, the entrances, the central box, the way out and the street behind */
export function IvayloMain() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const crest = useCrest()
  const tent = useCrest('/assets/textures/ivaylo-tent.webp')
  const shell = useMemo(shellTexture, [])
  const signs = useMemo(() => signTexture(crest, tent), [crest, tent])
  useEffect(() => () => signs.dispose(), [signs])

  return <group>
    <mesh geometry={g.solid} raycast={noRaycast} receiveShadow>
      <meshStandardMaterial vertexColors emissive="#1d1c22" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    {/* the street side faces away from the low sun */}
    <mesh geometry={g.rear} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#4b4850" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial vertexColors roughness={0.25} metalness={0.3} {...MIRROR} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.shell} raycast={noRaycast}>
      <meshStandardMaterial map={shell} roughness={0.85} {...grain('plaster')} emissive="#ffffff" emissiveMap={shell} emissiveIntensity={0.3} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.signs} raycast={noRaycast}>
      <meshLambertMaterial map={signs} emissive="#ffffff" emissiveMap={signs} emissiveIntensity={0.25} side={DoubleSide} />
    </mesh>
  </group>
}
