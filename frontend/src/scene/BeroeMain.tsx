import { useEffect, useMemo } from 'react'
import { AdditiveBlending, DoubleSide } from 'three'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { buildFacade } from './beroeMainFacade'
import { buildField } from './beroeMainField'
import { type MainPiles, Pile } from './beroeMainKit'
import { buildMasts } from './beroeMainMasts'
import { buildRoof } from './beroeMainRoof'
import { buildStand } from './beroeMainStand'
import { atlasTexture, entranceTexture, sconceGlowTexture } from './beroeMainTex'
import { ribTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { LampBank } from './Floodlights'
import { useCrest } from './useCrest'

type PileName = keyof MainPiles

function build() {
  const names: PileName[] = ['wall', 'solid', 'metal', 'glass', 'clearGlass', 'warm', 'signs', 'entrance', 'shelter', 'glow']
  const piles: MainPiles = {
    wall: new Pile(), solid: new Pile(), metal: new Pile(), glass: new Pile(), clearGlass: new Pile(), warm: new Pile(),
    signs: new Pile(), entrance: new Pile(), shelter: new Pile(), glow: new Pile(),
  }
  buildRoof(piles)
  buildStand(piles)
  buildFacade(piles)
  buildField(piles)
  const lamps = buildMasts(piles)
  const geom = Object.fromEntries(names.map((n) => [n, piles[n].build()])) as Record<PileName, ReturnType<Pile['build']>>
  return { ...geom, lamps }
}

/** part 1 of „Берое“: main stand roof, boxes, VIP/press terrace, facade, four floodlight masts, halfway tunnel & shelters */
export function BeroeMain() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const concrete = useConcrete()
  const [ribs, sconceTex] = useMemo(() => [ribTexture(), sconceGlowTexture()], [])
  const crest = useCrest()
  const atlas = useMemo(() => atlasTexture(crest), [crest])
  const entranceTex = useMemo(() => entranceTexture(crest), [crest])
  useEffect(() => () => {
    atlas.dispose()
    entranceTex.dispose()
    sconceTex.dispose()
  }, [atlas, entranceTex, sconceTex])

  return <group>
    <mesh geometry={g.wall} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...concrete.maps} color={concrete.color} vertexColors emissive="#4a4640" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.solid} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#252728" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.metal} raycast={noRaycast}>
      <meshStandardMaterial map={ribs} vertexColors roughness={0.72} metalness={0.25} emissive="#1c1817" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial color="#1d2730" emissive="#090e14" roughness={0.28} metalness={0.15} {...MIRROR} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.clearGlass} raycast={noRaycast}>
      <meshStandardMaterial color="#b8ccd4" roughness={0.15} transparent opacity={0.22} depthWrite={false} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.warm} raycast={noRaycast}>
      <meshBasicMaterial vertexColors side={DoubleSide} />
    </mesh>
    <mesh geometry={g.signs} raycast={noRaycast}>
      <meshLambertMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.18} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.entrance} raycast={noRaycast}>
      <meshBasicMaterial map={entranceTex} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.shelter} raycast={noRaycast}>
      <meshStandardMaterial color="#168c54" emissive="#08301e" roughness={0.22} transparent opacity={0.62} depthWrite={false} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.glow} raycast={noRaycast}>
      <meshBasicMaterial map={sconceTex} color={[2.4, 2.0, 1.4]} blending={AdditiveBlending} transparent depthWrite={false} side={DoubleSide} />
    </mesh>
    <LampBank matrices={g.lamps} mast tube />
  </group>
}
