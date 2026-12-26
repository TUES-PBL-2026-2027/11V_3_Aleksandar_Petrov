import { useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { DirectionalLight, Mesh, ShaderMaterial, SpotLight, type Material, type Object3D } from 'three'
import { desktop } from './quality'

/** towards the last sun: where the sky glows, a little higher so that shadows stay shorter than the stands */
export const SUN = [-172, 118, -120] as const
// half the side of the square that gets shadows, in metres: the stadium and what stands next to it
const REACH = 210
const SIZE = desktop ? 4096 : 2048

export function Sun() {
  return <directionalLight
    position={[...SUN]}
    color="#ffd9b8"
    intensity={3.4}
    castShadow
    shadow-mapSize={[SIZE, SIZE]}
    shadow-bias={-0.0006}
    shadow-normalBias={0}
    shadow-radius={desktop ? 2.5 : 1.5}
    shadow-camera-left={-REACH}
    shadow-camera-right={REACH}
    shadow-camera-top={REACH}
    shadow-camera-bottom={-REACH}
    shadow-camera-near={-250}
    shadow-camera-far={650}
  />
}

const solid = (material: Material) => !material.transparent && material.depthWrite && !(material instanceof ShaderMaterial)

/**
 * Everything solid casts a shadow in the sun, unless it is marked userData.shadowless. The floodlights hang among the roof steel and
 * keep to the meshes with castShadow set. Nothing that casts moves once mounted, so both are drawn once, a frame apart, and again
 * only when the set of casters changes.
 */
export function StaticShadows() {
  const gl = useThree((s) => s.gl)
  const casters = useRef(0)
  const lampsNext = useRef(false)
  const casts = useRef(new WeakMap<Object3D, { sun: boolean; lamps: boolean }>())
  useLayoutEffect(() => {
    gl.shadowMap.autoUpdate = false
  }, [gl])
  useFrame(({ scene }) => {
    let sig = 0
    const meshes: Mesh[] = []
    const lights: (DirectionalLight | SpotLight)[] = []
    scene.traverseVisible((o) => {
      if (o instanceof DirectionalLight || o instanceof SpotLight) lights.push(o)
      if (!(o instanceof Mesh)) return
      if (!casts.current.has(o)) {
        casts.current.set(o, { lamps: o.castShadow, sun: !o.userData.shadowless && (!!o.customDepthMaterial || [o.material].flat().every(solid)) })
        o.receiveShadow = true
      }
      const { sun, lamps } = casts.current.get(o)!
      if (!sun && !lamps) return
      meshes.push(o)
      sig = (sig * 31 + o.id * 7 + o.geometry.id) | 0
    })
    const changed = sig !== casters.current
    if (!changed && !lampsNext.current) return
    casters.current = sig
    lampsNext.current = changed
    for (const mesh of meshes) mesh.castShadow = casts.current.get(mesh)![changed ? 'sun' : 'lamps']
    for (const light of lights) {
      light.shadow.autoUpdate = false
      light.shadow.needsUpdate = light instanceof DirectionalLight === changed
    }
    gl.shadowMap.needsUpdate = true
  })
  return null
}
