import { type BufferGeometry, DoubleSide, type Texture } from 'three'
import { useConcrete } from './concrete'
import { useGrain } from './grain'
import { Solid } from './LautaMainSolid'


/** one draw call for each material a part uses */
export function HristoBotevVratsaLayers({ pieces, sign, stone }: { pieces: Record<string, BufferGeometry[]>; sign?: Texture; stone?: Texture }) {
  const grain = useGrain()
  const { maps } = useConcrete()

  return <>
    {pieces.land && <Solid pieces={pieces.land}>
      <meshLambertMaterial color="#e4e4e4" vertexColors emissive="#ffffff" emissiveIntensity={0.14} side={DoubleSide} {...grain('land', true)} />
    </Solid>}
    {pieces.track && <Solid pieces={pieces.track} shadows="receive">
      <meshLambertMaterial vertexColors {...grain('rubber')} side={DoubleSide} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-6} />
    </Solid>}
    {pieces.mark && <Solid pieces={pieces.mark}>
      <meshLambertMaterial vertexColors {...grain('land')} side={DoubleSide} polygonOffset polygonOffsetFactor={-5} polygonOffsetUnits={-20} />
    </Solid>}
    {pieces.concrete && <Solid pieces={pieces.concrete}>
      <meshStandardMaterial {...maps} vertexColors emissive="#3a3832" emissiveIntensity={0.3} roughness={0.96} side={DoubleSide} />
    </Solid>}
    {pieces.stone && <Solid pieces={pieces.stone}>
      <meshStandardMaterial map={stone} emissive="#2c2a26" emissiveIntensity={0.3} roughness={0.95} side={DoubleSide} />
    </Solid>}
    {pieces.flat && <Solid pieces={pieces.flat}>
      <meshStandardMaterial vertexColors emissive="#ffffff" emissiveIntensity={0.13} roughness={0.9} side={DoubleSide} {...grain('plaster', true)} />
    </Solid>}
    {pieces.glass && <Solid pieces={pieces.glass}>
      <meshStandardMaterial color="#27313f" emissive="#3a3040" emissiveIntensity={0.45} roughness={0.35} side={DoubleSide} />
    </Solid>}
    {pieces.clear && <Solid pieces={pieces.clear}>
      <meshStandardMaterial color="#b9d4f2" transparent opacity={0.3} depthWrite={false} roughness={0.3} side={DoubleSide} />
    </Solid>}
    {pieces.sign && <Solid pieces={pieces.sign}>
      <meshStandardMaterial map={sign} alphaTest={0.5} emissive="#ffffff" emissiveMap={sign} emissiveIntensity={0.22} roughness={0.85} />
    </Solid>}
  </>
}
