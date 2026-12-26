import { useMemo } from 'react'
import { MeshLambertMaterial } from 'three'
import { useResolution, widenLines } from './paintLines'
import { TECH_AREAS } from './layout'
import { dashed, fieldMarkings, linesGeometry } from './markings'

const TECH_HALF_WIDTH = 0.04

/** the markings are real geometry, so they stay sharp at any distance */
function useLineMaterial() {
  const res = useResolution()
  const material = useMemo(() => {
    const m = new MeshLambertMaterial({ color: '#f3f6e8', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    m.onBeforeCompile = (shader) => {
      widenLines(shader, res)
      shader.vertexShader = shader.vertexShader.replace('void main() {', 'varying vec2 vPaint;\nvoid main() {\nvPaint = position.xz + aSide;')
      // paint sits on blades, so up close the turf shows through in places
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying vec2 vPaint;\nvoid main() {')
        .replace('#include <color_fragment>', `
          #include <color_fragment>
          {
            float chip = fract( sin( dot( floor( vPaint * 34.0 ), vec2( 127.1, 311.7 ) ) ) * 43758.5453 );
            float near = 1.0 - smoothstep( 0.015, 0.06, length( fwidth( vPaint ) ) );
            diffuseColor.rgb *= 1.0 - near * 0.4 * step( 0.78, chip ) * vec3( 0.9, 0.55, 1.0 );
          }`)
    }
    return m
  }, [res])
  return material
}

export function PitchLines() {
  const material = useLineMaterial()
  const geometry = useMemo(() => {
    const { strokes, spots } = fieldMarkings()
    return linesGeometry([...strokes, ...TECH_AREAS.flatMap((area) => dashed(area, TECH_HALF_WIDTH))], spots)
  }, [])
  return <mesh geometry={geometry} material={material} frustumCulled={false} receiveShadow raycast={() => {}} />
}
