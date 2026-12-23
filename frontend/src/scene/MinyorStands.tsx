import { useEffect, useMemo } from 'react'
import { useTexture } from '@react-three/drei'
import { DoubleSide, RepeatWrapping, SRGBColorSpace } from 'three'
import { noRaycast } from './band'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { buildMinyorStands } from './minyorStandsBuild'
import { artTexture } from './minyorStandsArt'
import { useCrest } from './useCrest'

/** walls, hill, fences, stairs and banners round the stands */
export function MinyorStands() {
  const parts = useMemo(buildMinyorStands, [])
  const concrete = useConcrete()
  const loaded = useTexture('/assets/textures/grass_color.jpg')
  const turf = useMemo(() => {
    const t = loaded.clone()
    t.wrapS = t.wrapT = RepeatWrapping
    t.repeat.set(1 / 3, 1 / 3)
    return t
  }, [loaded])
  // a square grid for Сектор Б, upright bars for the bare curve
  const [grid, bars] = useMemo(() => [meshTexture([0.22, 0.22]), meshTexture([0.16, 1.6])], [])
  const paint = useTexture('/assets/textures/minyor-graffiti.webp', (t) => {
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
      <meshLambertMaterial map={turf} color="#d6e3a6" side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.solid} raycast={noRaycast}>
      <meshLambertMaterial vertexColors side={DoubleSide} />
    </mesh>
    <mesh geometry={parts.stains} raycast={noRaycast}>
      <meshLambertMaterial color="#2e2b26" transparent opacity={0.34} depthWrite={false} side={DoubleSide} />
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
