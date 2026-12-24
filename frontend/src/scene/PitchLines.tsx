import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshLambertMaterial, Vector2 } from 'three'
import { TECH_AREAS } from './layout'
import { dashed, fieldMarkings, linesGeometry } from './markings'

// a line never gets thinner than this many pixels, so it fades in brightness instead of shimmering when it is sub-pixel
const MIN_HALF_PX = 0.85
const TECH_HALF_WIDTH = 0.04

/**
 * the markings are real geometry, so they stay sharp at any distance. every vertex sits on its centre line and `aSide` is the offset
 * to its corner; the vertex shader moves the corner out in screen space so a line is never narrower than 2 * MIN_HALF_PX pixels
 */
function useLineMaterial() {
  const res = useMemo(() => ({ value: new Vector2(1440, 900) }), [])
  const material = useMemo(() => {
    const m = new MeshLambertMaterial({ color: '#f3f6e8', polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })
    m.onBeforeCompile = (shader) => {
      shader.uniforms.uRes = res
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'attribute vec2 aSide;\nuniform vec2 uRes;\nvarying vec2 vPaint;\nvoid main() {\nvPaint = position.xz + aSide;')
        .replace('#include <project_vertex>', `
          #include <project_vertex>
          {
            vec4 edge = projectionMatrix * modelViewMatrix * vec4( position + vec3( aSide.x, 0.0, aSide.y ), 1.0 );
            if ( gl_Position.w > 0.05 && edge.w > 0.05 ) {
              vec2 d = ( edge.xy / edge.w - gl_Position.xy / gl_Position.w ) * 0.5 * uRes;
              float px = length( d );
              if ( px >= ${MIN_HALF_PX.toFixed(2)} ) gl_Position = edge;
              else if ( px > 0.0 ) {
                // put the corner where the ground is under the wanted screen position, so it keeps the ground's depth
                vec2 ndc = gl_Position.xy / gl_Position.w + d / px * ${MIN_HALF_PX.toFixed(2)} * 2.0 / uRes;
                vec3 ray = vec3( ndc.x / projectionMatrix[0][0], ndc.y / projectionMatrix[1][1], -1.0 );
                vec3 up = normalize( mat3( modelViewMatrix ) * vec3( 0.0, 1.0, 0.0 ) );
                float den = dot( up, ray );
                float t = dot( up, mvPosition.xyz ) / den;
                if ( abs( den ) > 0.00001 && t > 0.0 ) gl_Position = projectionMatrix * vec4( ray * t, 1.0 );
              }
            }
          }`)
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
  useFrame(({ size, viewport }) => {
    res.value.set(size.width * viewport.dpr, size.height * viewport.dpr)
  })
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
