import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { DoubleSide, SRGBColorSpace } from 'three'
import { useGrain } from './grain'
import { preloadTextures } from './assets'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { buildMinyorStands } from './minyorStandsBuild'
import { artTexture } from './minyorStandsArt'
import { useCrest } from './useCrest'

const GRAFFITI = '/assets/textures/minyor-graffiti.webp'
preloadTextures(GRAFFITI)

/** walls, hill, fences, stairs and banners round the stands */
export function MinyorStands() {
  const grain = useGrain()
  const parts = useMemo(buildMinyorStands, [])
  const concrete = useConcrete()
  // a square grid for Сектор Б, upright bars for the bare curve
  const [grid, bars] = useMemo(() => [meshTexture([0.22, 0.22]), meshTexture([0.16, 1.6])], [])
  const paint = useTexture(GRAFFITI, (t) => {
    t.colorSpace = SRGBColorSpace
    t.anisotropy = 8
  })
  const crest = useCrest()
  const art = useMemo(() => artTexture(crest), [crest])
  useEffect(() => () => art.dispose(), [art])
  return <group>
    <mesh geometry={parts.concrete} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial {...concrete.maps} color={concrete.color} side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.grass} raycast={noRaycast} receiveShadow>
      <meshLambertMaterial color="#55761a" {...grain('wild')} side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.solid} raycast={noRaycast}>
      <meshStandardMaterial vertexColors side={DoubleSide} roughness={0.85} {...grain('plaster')} />
    </mesh>
    <mesh geometry={parts.grid} raycast={noRaycast}>
      <meshLambertMaterial color="#2c4034" alphaMap={grid} alphaTest={0.3} transparent side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.bars} raycast={noRaycast}>
      <meshLambertMaterial color="#1d1f22" alphaMap={bars} alphaTest={0.3} transparent side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.art} raycast={noRaycast}>
      <meshLambertMaterial map={art} />
    </mesh>
    <mesh geometry={parts.cloth} raycast={noRaycast}>
      <meshLambertMaterial map={art} emissive="#ffffff" emissiveMap={art} emissiveIntensity={0.3} side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.graffiti} raycast={noRaycast}>
      <meshLambertMaterial map={paint} transparent />
    </mesh>
  </group>
}
