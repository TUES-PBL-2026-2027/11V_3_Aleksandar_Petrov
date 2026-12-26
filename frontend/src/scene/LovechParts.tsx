import { useEffect, useMemo } from 'react'
import { DoubleSide } from 'three'
import { MIRROR } from './evening'
import { useConcrete } from './concrete'
import type { Bag } from './ivayloYardKit'
import { useGrain } from './grain'
import { GroundPaint } from './GroundPaint'
import { Solid } from './LautaMainSolid'
import { lovechTexture } from './lovechYardTex'
import { useCrest } from './useCrest'


/** one draw call for each material that has pieces */
export function LovechParts({ pieces }: { pieces: Bag['pieces'] }) {
  const grain = useGrain()
  const crest = useCrest()
  const { maps } = useConcrete()
  const signs = useMemo(() => lovechTexture(crest), [crest])
  useEffect(() => () => signs.dispose(), [signs])

  return <>
    {pieces.land && <Solid pieces={pieces.land}>
      <meshLambertMaterial color="#e4e4e4" vertexColors emissive="#ffffff" emissiveIntensity={0.16} side={DoubleSide} {...grain('land', true)} />
    </Solid>}
    {pieces.mark && <GroundPaint pieces={pieces.mark} lift={4} grained />}
    {pieces.concrete && <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...maps} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} />
    </Solid>}
    {pieces.flat && <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.14} roughness={0.9} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>}
    {pieces.glass && <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} {...MIRROR} side={DoubleSide} />
    </Solid>}
    {pieces.clear && <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#3d5272" transparent opacity={0.22} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>}
    {pieces.panel && <Solid pieces={pieces.panel}>
      <meshStandardMaterial map={signs} emissive="#ffffff" emissiveMap={signs} emissiveIntensity={0.2} roughness={0.85} side={DoubleSide} />
    </Solid>}
  </>
}
