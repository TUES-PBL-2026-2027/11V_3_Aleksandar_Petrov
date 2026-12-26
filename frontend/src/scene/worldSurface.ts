import { useTexture } from '@react-three/drei'
import { useMemo } from 'react'
import { CanvasTexture, MeshLambertMaterial, RepeatWrapping, SRGBColorSpace, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { preloadTextures } from './assets'
import { useGrain, type GrainKind } from './grain'
import { once, type World } from './worldData'

/** metres each way that the street lamps reach, as far as scripts/world.py places them */
const LIT = 652

/** pools of light under the street lamps, seen from above */
const lampLight = once((world: World) => {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#000'
  ctx.fillRect(0, 0, 1024, 1024)
  const spot = document.createElement('canvas')
  spot.width = spot.height = 64
  const paint = spot.getContext('2d')!
  const shade = paint.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(120, 88, 52, 0.62)')
  shade.addColorStop(0.45, 'rgba(94, 66, 38, 0.26)')
  shade.addColorStop(1, 'rgba(80, 56, 32, 0)')
  paint.fillStyle = shade
  paint.fillRect(0, 0, 64, 64)
  const px = 1024 / (2 * LIT)
  ctx.setTransform(px, 0, 0, px, 512, 512)
  ctx.globalCompositeOperation = 'lighter'
  for (const [x, z] of world.lamps) ctx.drawImage(spot, x - 12, z - 12, 24, 24)
  return new CanvasTexture(canvas)
})

/** the share of a pixel `wide` metres across that the stripe from -half to half covers, and the same for dashes; both average out far away instead of flickering */
const COVER_GLSL = /* glsl */ `
float stripe(float x, float half_, float wide) {
  return clamp((min(x + 0.5 * wide, half_) - max(x - 0.5 * wide, -half_)) / wide, 0.0, 1.0);
}
float dashSum(float x, float on, float period) { return floor(x / period) * on + min(mod(x, period), on); }
float dashes(float x, float on, float period, float wide) {
  return (dashSum(x + 0.5 * wide, on, period) - dashSum(x - 0.5 * wide, on, period)) / wide;
}
float roadNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
`

export interface Surface {
  name: string
  color: string
  grain: GrainKind
  /** the real gravel scan as well */
  scan?: boolean
  /** glsl over diffuseColor, with `vRoad` = metres across, metres along, half width and `vGrainPos` in the world */
  paint?: string
  /** drawn over what lies under it */
  soft?: boolean
}



// its colour comes from the map, so only the structure of the scan is taken: at its real size and turned and larger
const SCAN = '/assets/textures/ground_gravel.webp'
preloadTextures(SCAN)
const SCANNED = /* glsl */ `
vec2 stones = vGrainPos.xz / 3.0;
vec3 scan = texture2D(uScan, stones).rgb + texture2D(uScan, mat2(0.809, 0.588, -0.588, 0.809) * stones * 0.31 + 0.37).rgb;
diffuseColor.rgb *= mix(vec3(1.0), 0.5 * scan / vec3(0.294, 0.232, 0.143), 0.6);`

function roadMaterial({ name, color, grain, scan, paint = '', soft }: Surface, rank: number, rough: ReturnType<typeof useGrain>, light: Texture, gravel: Texture) {
  const material = new MeshLambertMaterial({ color, transparent: soft, depthWrite: !soft, polygonOffset: true, polygonOffsetFactor: -1 - rank * 0.4, polygonOffsetUnits: -4 * (rank + 1) })
  const base = rough(grain)
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    base.onBeforeCompile(shader)
    Object.assign(shader.uniforms, { uLampLight: { value: light }, uScan: { value: gravel } })
    shader.vertexShader = `attribute vec3 road;\nvarying vec3 vRoad;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoad = road;')}`
    shader.fragmentShader = `varying vec3 vRoad;\nuniform sampler2D uLampLight, uScan;\n${shader.fragmentShader}`
      .replace('void main() {', `${COVER_GLSL}\nvoid main() {`)
      // the light of the lamps is added as it looks on screen, like on the ground round it
      .replace('#include <alphamap_fragment>', /* glsl */ `#include <alphamap_fragment>
        ${scan ? SCANNED : ''}
        ${paint}
        vec3 pool = texture2D(uLampLight, vec2(vGrainPos.x, -vGrainPos.z) / ${(2 * LIT).toFixed(1)} + 0.5).rgb;
        diffuseColor.rgb = pow(pow(max(diffuseColor.rgb, 0.0), vec3(1.0 / 2.2)) + pool, vec3(2.2));`)
  }
  material.customProgramCacheKey = () => `${base.customProgramCacheKey()}-${name}`
  return material
}

/** one material for each surface, the first one lowest */
export function useSurfaces(world: World, surfaces: Surface[], lowest: number) {
  const rough = useGrain()
  const gravel = useTexture(SCAN, (t) => {
    t.wrapS = t.wrapT = RepeatWrapping
    t.anisotropy = 8
    t.colorSpace = SRGBColorSpace
  })
  return useMemo(() => {
    const light = lampLight(world)
    return surfaces.map((surface, i) => roadMaterial(surface, lowest + i, rough, light, gravel))
    // the grain hands out the same pictures on every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [world, gravel])
}
