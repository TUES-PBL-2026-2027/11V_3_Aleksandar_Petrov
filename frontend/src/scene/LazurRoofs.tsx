import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { useGrain } from './grain'
import { MIRROR } from './evening'
import { noRaycast } from './band'
import { meshTexture, ribTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { LampBank } from './Floodlights'
import { atlasTexture, CREAM, Pile } from './lazurRoofsKit'
import { buildStands } from './lazurRoofsStands'
import { buildTops } from './lazurRoofsTop'
import { useCrest } from './useCrest'

function build() {
  const [wall, solid, glass, warm, fence, signs, sheet] = Array.from({ length: 7 }, () => new Pile())
  buildStands({ wall, solid, glass, warm, fence, signs })
  const lamps = buildTops({ solid, sheet, signs })
  const geometry = Object.entries({ wall, solid, glass, warm, fence, signs, sheet }).map(([name, pile]) => [name, pile.build()])
  return { ...(Object.fromEntries(geometry) as Record<'wall' | 'solid' | 'glass' | 'warm' | 'fence' | 'signs' | 'sheet', ReturnType<Pile['build']>>), lamps }
}

/** the two covered stands: roofs, masts, walls, the way out, front walls and fences */
export function LazurRoofs() {
  const grain = useGrain()
  const g = useMemo(build, [])
  const concrete = useConcrete()
  const [bars, ribs] = useMemo(() => [meshTexture([0.16, 1.6]), ribTexture()], [])
  const crest = useCrest()
  const atlas = useMemo(() => atlasTexture(crest), [crest])
  useEffect(() => () => atlas.dispose(), [atlas])
  return <group>
    {/* the faint glow keeps the outer walls cream where no floodlight reaches them */}
    <mesh geometry={g.wall} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...concrete.maps} color={CREAM} emissive="#6e6757" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.solid} raycast={noRaycast}>
      <meshStandardMaterial vertexColors emissive="#2a2823" roughness={0.85} {...grain('plaster')} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.sheet} raycast={noRaycast}>
      <meshStandardMaterial map={ribs} roughness={0.72} metalness={0.25} color="#e2e5e6" emissive="#26272a" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.glass} raycast={noRaycast}>
      <meshStandardMaterial color="#2b3b4c" emissive="#101820" roughness={0.35} {...MIRROR} side={DoubleSide} />
    </mesh>
    <mesh geometry={g.warm} raycast={noRaycast}>
      <meshBasicMaterial color="#8a6a42" side={DoubleSide} />
    </mesh>
    <mesh geometry={g.fence} raycast={noRaycast}>
      <meshLambertMaterial color="#eceeee" emissive="#2a2a2a" alphaMap={bars} alphaTest={0.3} transparent side={DoubleSide} />
    </mesh>
    <mesh geometry={g.signs} raycast={noRaycast}>
      <meshLambertMaterial map={atlas} emissive="#ffffff" emissiveMap={atlas} emissiveIntensity={0.18} side={DoubleSide} />
    </mesh>
    <LampBank matrices={g.lamps} mast tube />
  </group>
}
