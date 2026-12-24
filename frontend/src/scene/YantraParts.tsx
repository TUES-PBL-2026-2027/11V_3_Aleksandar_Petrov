import { useMemo } from 'react'
import { Color, DoubleSide, Float32BufferAttribute, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { useConcrete } from './concrete'
import type { Bag } from './ivayloYardKit'
import { Solid } from './LautaMainSolid'
import { useSurface } from './surfaces'

/** each colour glows a little as itself, so that outer walls never turn black at dusk */
const selfLit = (shader: WebGLProgramParametersWithUniforms) => {
  shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;')
}

function tint(bag: Bag) {
  const pieces: Record<string, (typeof bag.pieces)[string]> = {}
  for (const [key, list] of Object.entries(bag.pieces)) {
    const [name, hex = '#ffffff'] = key.split('|')
    const { r, g, b } = new Color(hex)
    for (const piece of list) {
      const count = piece.getAttribute('position').count
      piece.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
      ;(pieces[name] ??= []).push(piece)
    }
  }
  return pieces
}

/** one mesh per material of a bag: land, track, mark, concrete, flat, glass, panel */
export function YantraParts({ bag, panel }: { bag: Bag; panel?: Texture }) {
  const pieces = useMemo(() => tint(bag), [bag])
  const rubber = useSurface('rubber')
  const { maps } = useConcrete()
  return <>
    {pieces.land && <Solid pieces={pieces.land}>
      <meshLambertMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.16} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>}
    {pieces.track && <Solid pieces={pieces.track} shadows>
      <meshLambertMaterial normalMap={rubber.normalMap} normalScale={[0.25, 0.25]} vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-6} />
    </Solid>}
    {pieces.mark && <Solid pieces={pieces.mark}>
      <meshLambertMaterial vertexColors side={DoubleSide} polygonOffset polygonOffsetFactor={-5} polygonOffsetUnits={-20} />
    </Solid>}
    {pieces.concrete && <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...maps} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughnessMap={null} roughness={0.96} side={DoubleSide} />
    </Solid>}
    {pieces.flat && <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.12} roughness={0.9} side={DoubleSide} onBeforeCompile={selfLit} />
    </Solid>}
    {pieces.glass && <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} side={DoubleSide} />
    </Solid>}
    {panel && pieces.panel && <Solid pieces={pieces.panel}>
      <meshStandardMaterial map={panel} emissive="#ffffff" emissiveMap={panel} emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} />
    </Solid>}
  </>
}
