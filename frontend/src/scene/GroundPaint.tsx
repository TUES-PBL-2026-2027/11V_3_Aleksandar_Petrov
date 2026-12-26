import { useEffect, useMemo } from 'react'
import { type BufferGeometry, DoubleSide } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'
import { useGrain } from './grain'
import { centred, useResolution, widenLines } from './paintLines'

/** lane lines, marks and painted patches on the ground: a line that would be thinner than a pixel grows fainter instead of breaking up */
export function GroundPaint({ pieces, lift, color, grained = false }: { pieces: BufferGeometry[]; lift: number; color?: string; grained?: boolean }) {
  const geometry = useMemo(() => mergeGeometries(pieces.map(centred)), [pieces])
  useEffect(() => () => geometry.dispose(), [geometry])
  const grain = useGrain()
  const res = useResolution()
  const land = grained ? grain('land') : null
  const look = {
    customProgramCacheKey: () => `paint-${grained}`,
    onBeforeCompile: (shader: Parameters<typeof widenLines>[0]) => {
      land?.onBeforeCompile(shader)
      widenLines(shader, res)
      shader.fragmentShader = shader.fragmentShader
        .replace('void main() {', 'varying float vThin;\nvoid main() {')
        .replace('#include <alphatest_fragment>', 'diffuseColor.a *= mix( 0.3, 1.0, vThin );\n#include <alphatest_fragment>')
    },
  }
  return <mesh geometry={geometry} raycast={noRaycast} frustumCulled={false}>
    <meshLambertMaterial color={color} vertexColors={!color} transparent {...look} side={DoubleSide} polygonOffset polygonOffsetFactor={-lift} polygonOffsetUnits={-4 * lift} />
  </mesh>
}
