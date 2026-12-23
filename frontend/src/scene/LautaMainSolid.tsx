import { type ReactNode, useEffect, useMemo } from 'react'
import { type BufferGeometry } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'

/** one draw call for every piece of one material */
export function Solid({ pieces, shadows = false, children }: { pieces: BufferGeometry[]; shadows?: boolean; children: ReactNode }) {
  // extrusions have no index and boxes do, and only alike pieces merge
  const geometry = useMemo(() => mergeGeometries(pieces.map((g) => (g.index ? g.toNonIndexed() : g))), [pieces])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} raycast={noRaycast} castShadow={shadows} receiveShadow={shadows}>{children}</mesh>
}
