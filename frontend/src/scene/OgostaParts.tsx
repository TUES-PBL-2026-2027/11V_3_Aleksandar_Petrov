import { useEffect, useMemo } from 'react'
import { DoubleSide, type WebGLProgramParametersWithUniforms } from 'three'
import { meshTexture } from './canvasTextures'
import { useConcrete } from './concrete'
import { Solid } from './LautaMainSolid'
import type { Pieces } from './ogostaYardKit'
import type { Sheet } from './ogostaYardTex'
import { useSurface } from './surfaces'
import { useCrest } from './useCrest'

/** each colour glows a little as itself, so that outer walls never turn black at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
}

export function OgostaParts({ pieces, boards }: { pieces: Pieces; boards: Sheet }) {
  const crest = useCrest()
  const rubber = useSurface('rubber')
  const { maps } = useConcrete()
  const panels = useMemo(() => boards.texture(crest), [boards, crest])
  const wire = useMemo(() => meshTexture([0.14, 0.14]), [])
  useEffect(() => () => panels.dispose(), [panels])
  useEffect(() => () => wire.dispose(), [wire])

  return <>
    {pieces.land && <Solid pieces={pieces.land}>
      <meshLambertMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.16} side={DoubleSide} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-2} onBeforeCompile={selfLit} />
    </Solid>}
    {pieces.track && <Solid pieces={pieces.track} shadows>
      <meshLambertMaterial normalMap={rubber.normalMap} normalScale={[0.25, 0.25]} vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-3} polygonOffsetUnits={-10} />
    </Solid>}
    {pieces.mark && <Solid pieces={pieces.mark}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-6} polygonOffsetUnits={-24} />
    </Solid>}
    {pieces.concrete && <Solid pieces={pieces.concrete}>
      <meshStandardMaterial map={maps.map} normalMap={maps.normalMap} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} />
    </Solid>}
    {pieces.flat && <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.22} roughness={0.9} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>}
    {pieces.glass && <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} side={DoubleSide} />
    </Solid>}
    {pieces.panel && <Solid pieces={pieces.panel}>
      <meshStandardMaterial map={panels} emissive="#ffffff" emissiveMap={panels} emissiveIntensity={0.22} roughness={0.85} />
    </Solid>}
    {pieces.wire && <Solid pieces={pieces.wire}>
      <meshLambertMaterial map={wire} color="#c3c8d0" transparent opacity={0.55} depthWrite={false} side={DoubleSide} />
    </Solid>}
  </>
}
