import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { MIRROR } from './evening'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { useGrain } from './grain'
import { GroundPaint } from './GroundPaint'
import { Solid } from './LautaMainSolid'
import type { Pieces } from './ogostaYardKit'
import type { Sheet } from './ogostaYardTex'
import { preloadPicture, useCrest } from './useCrest'

preloadPicture('/assets/textures/ogosta-arms.webp')
preloadPicture('/assets/textures/ogosta-bfu.webp')


export function OgostaParts({ pieces, boards }: { pieces: Pieces; boards: Sheet }) {
  const grain = useGrain()
  const crest = useCrest()
  const arms = useCrest('/assets/textures/ogosta-arms.webp')
  const bfu = useCrest('/assets/textures/ogosta-bfu.webp')
  const { maps } = useConcrete()
  const panels = useMemo(() => boards.texture(crest, [arms, bfu]), [boards, crest, arms, bfu])
  const wire = useMemo(() => meshTexture([0.14, 0.14]), [])
  useEffect(() => () => panels.dispose(), [panels])
  useEffect(() => () => wire.dispose(), [wire])

  return <>
    {pieces.land && <Solid pieces={pieces.land}>
      <meshLambertMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.16} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} {...grain('land', true)} />
    </Solid>}
    {pieces.track && <Solid pieces={pieces.track} shadows="receive">
      <meshLambertMaterial vertexColors {...grain('rubber')} side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-10} />
    </Solid>}
    {pieces.mark && <GroundPaint pieces={pieces.mark} lift={6} grained />}
    {pieces.concrete && <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...maps} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} />
    </Solid>}
    {pieces.flat && <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.22} roughness={0.9} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>}
    {pieces.glass && <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} {...MIRROR} side={DoubleSide} />
    </Solid>}
    {pieces.panel && <Solid pieces={pieces.panel}>
      <meshStandardMaterial map={panels} emissive="#ffffff" emissiveMap={panels} emissiveIntensity={0.22} roughness={0.85} />
    </Solid>}
    {pieces.wire && <Solid pieces={pieces.wire}>
      <meshLambertMaterial map={wire} color="#c3c8d0" transparent opacity={0.55} depthWrite={false} side={DoubleSide} />
    </Solid>}
  </>
}
