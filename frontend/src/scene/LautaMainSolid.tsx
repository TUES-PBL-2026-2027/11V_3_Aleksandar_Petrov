import { type ReactNode, useEffect, useMemo } from 'react'
import { type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'

/** one draw call for every piece of one material. flat ground only receives shadows: casting too would stripe it with its own */
export function Solid({ pieces, shadows = false, children }: { pieces: BufferGeometry[]; shadows?: boolean | 'receive'; children: ReactNode }) {
  // extrusions have no index and boxes do, and only alike pieces merge
  const geometry = useMemo(() => mergeGeometries(pieces.map((g) => (g.index ? g.toNonIndexed() : g))), [pieces])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} raycast={noRaycast} castShadow={shadows === true} receiveShadow={!!shadows}>{children}</mesh>
}
