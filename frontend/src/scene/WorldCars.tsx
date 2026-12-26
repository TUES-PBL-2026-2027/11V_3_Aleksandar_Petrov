import { useEffect, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import { CanvasTexture, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshLambertMaterial, PlaneGeometry, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'
import { SKYLIGHT, SUNSET } from './evening'
import { chance, type Car, type World } from './worldData'

const CARS = '/assets/models/cars.glb'
useGLTF.preload(CARS)

/** the models of cars.glb and the paints, each as often as its number says */
const MODELS = { hatch: 36, saloon: 22, estate: 18, suv: 18, van: 6 }
const PAINTS = { '#979b9e': 20, '#23252a': 17, '#5d6166': 16, '#c2c3c0': 16, '#212d46': 9, '#7c1d1c': 6, '#36506b': 5, '#8b8576': 4, '#2c4536': 3, '#4b1f24': 2, '#b9a27a': 2 }
function pick<K extends string>(weights: Record<K, number>, at: number): K {
  const list = Object.entries(weights) as [K, number][]
  let left = at * list.reduce((sum, [, n]) => sum + n, 0)
  return list.find(([, n]) => (left -= n) < 0)![0]
}

const material = new MeshLambertMaterial({ vertexColors: true })
material.customProgramCacheKey = () => 'car'
material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
  Object.assign(shader.uniforms, { uSkyLow: { value: new Color(COLORS.skyHorizon) }, uSkyHigh: { value: new Color(COLORS.skyMid) } })
  shader.vertexShader = 'varying vec3 vWorld;\nvarying vec3 vWorldNormal;\n' + shader.vertexShader
    // only the white parts of the model are painted
    .replace('#include <color_vertex>', 'vColor = vec4(min(color.r, min(color.g, color.b)) > 0.98 ? instanceColor.rgb : color.rgb, 1.0);')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWorld = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\nvWorldNormal = mat3(instanceMatrix) * normal;')
  shader.fragmentShader = 'uniform vec3 uSkyLow, uSkyHigh;\nvarying vec3 vWorld;\nvarying vec3 vWorldNormal;\n' + shader.fragmentShader
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
      // paint and glass give back the evening sky, most at a slant
      vec3 eye = normalize(vWorld - cameraPosition), out_ = normalize(vWorldNormal);
      vec3 ray = reflect(eye, out_);
      float shine = (0.05 + 0.5 * pow(max(1.0 - abs(dot(eye, out_)), 0.0), 4.0)) * smoothstep(-0.05, 0.3, ray.y);
      totalEmissiveRadiance += diffuseColor.rgb * ${SKYLIGHT} + shine * mix(uSkyHigh * 0.4, uSkyLow * 0.8, pow(max(dot(ray, ${SUNSET}), 0.0), 3.0));`)
}

/** the dark under a car, softer towards its edge */
function shade() {
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 32
  const ctx = canvas.getContext('2d')!
  ctx.shadowColor = ctx.fillStyle = '#000'
  ctx.shadowBlur = 7
  for (let i = 0; i < 2; i++) ctx.fillRect(9, 8, 46, 16)
  return new MeshBasicMaterial({ map: new CanvasTexture(canvas), color: '#05070a', transparent: true, opacity: 0.8, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -12 })
}

/** standing on the land, leaning with it, or on the height of a modelled yard; `level` is how high the land itself lies */
function stand({ x, z, turn, y }: Car, ground: World['ground'], level: number) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)]
  const slope = (u: number, w: number) => (y === undefined ? (ground(x + u, z + w) - ground(x - u, z - w)) / 2 : 0)
  const nose = new Vector3(c, slope(c, s), s).normalize()
  const up = new Vector3(-s, slope(-s, c), c).normalize().cross(nose)
  return new Matrix4().makeBasis(nose, up, nose.clone().cross(up)).setPosition(x, y === undefined ? ground(x, z) : y - level, z)
}

/** the parked cars of the car parks round the stadium */
export function Cars({ world, level }: { world: World; level: number }) {
  const { nodes } = useGLTF(CARS)
  const meshes = useMemo(() => {
    const parked = world.cars.map((car) => ({ at: stand(car, world.ground, level), model: pick(MODELS, chance(car.x, car.z)), paint: pick(PAINTS, chance(car.z, car.x, 7)) }))
    const under = new InstancedMesh(new PlaneGeometry(6, 3).rotateX(-Math.PI / 2).translate(0, 0.03, 0), shade(), parked.length)
    parked.forEach(({ at }, i) => under.setMatrixAt(i, at))
    const tone = new Color()
    return [under, ...(Object.keys(MODELS) as (keyof typeof MODELS)[]).map((model) => {
      const own = parked.filter((car) => car.model === model)
      const mesh = new InstancedMesh((nodes[model] as Mesh).geometry, material, own.length)
      own.forEach(({ at, paint }, i) => { mesh.setMatrixAt(i, at); mesh.setColorAt(i, tone.set(paint)) })
      return mesh
    })].filter((mesh) => mesh.count > 0)
  }, [nodes, world, level])
  useEffect(() => () => meshes.forEach((mesh) => mesh.dispose()), [meshes])
  return meshes.map((mesh) => <primitive key={mesh.uuid} object={mesh} raycast={() => {}} frustumCulled={false} />)
}
