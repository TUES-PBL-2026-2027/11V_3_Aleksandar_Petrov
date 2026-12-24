import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { BoxGeometry, type BufferGeometry, CylinderGeometry, type InstancedMesh, type Matrix4 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { noRaycast } from './band'

// a unit cylinder along z, so a beam matrix stretches it between two points like a box
const TUBE = new CylinderGeometry(0.5, 0.5, 1, 10).rotateX(Math.PI / 2)

// a unit I-section along z: two flanges the full width and a thin web between them, stretched by beamMatrix like a box
const flange = (y: number) => new BoxGeometry(1, 0.14, 1).translate(0, y, 0)
export const IBEAM = mergeGeometries([flange(0.43), flange(-0.43), new BoxGeometry(0.14, 0.72, 1)])

/** one draw call for a batch of unit boxes, unit tubes, or any other unit shape */
export function Members({ matrices, tube, geometry, castShadow = false, receiveShadow = false, children }: {
  matrices: Matrix4[]
  tube?: boolean
  geometry?: BufferGeometry
  castShadow?: boolean
  receiveShadow?: boolean
  children: ReactNode
}) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [matrices])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, matrices.length]} raycast={noRaycast} castShadow={castShadow} receiveShadow={receiveShadow}>
      {geometry || tube ? <primitive object={geometry ?? TUBE} attach="geometry" /> : <boxGeometry />}
      {children}
    </instancedMesh>
  )
}
