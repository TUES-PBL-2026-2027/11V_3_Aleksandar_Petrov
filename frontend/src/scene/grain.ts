import { useTexture } from '@react-three/drei'
import { RepeatWrapping, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { preloadTextures } from './assets'

/** the surfaces packed in the two grain pictures (scripts/blender/prep_grain.py): picture, channel, metres of one repeat, contrast */
const GRAIN = {
  concrete: { soft: 0, channel: [1, 0, 0], metres: 2.71, amount: 0.62 },
  asphalt: { soft: 0, channel: [0, 1, 0], metres: 4.04, amount: 0.75 },
  plaster: { soft: 0, channel: [0, 0, 1], metres: 2, amount: 0.3 },
  gravel: { soft: 1, channel: [1, 0, 0], metres: 2.25, amount: 1 },
  grass: { soft: 1, channel: [0, 1, 0], metres: 2.4, amount: 1.1 },
  earth: { soft: 1, channel: [0, 0, 1], metres: 2.48, amount: 0.8 },
  rubber: { soft: 1, channel: [1, 0, 0], metres: 0.9, amount: 0.4 },
} as const
export type GrainKind = keyof typeof GRAIN

/** what the grounds of a stadium's flat colours are made of; anything else is painted wall or metal */
export const GROUND_GRAIN: Record<string, GrainKind> = { asphalt: 'asphalt', paving: 'concrete', concrete: 'concrete', grass: 'grass', bank: 'grass', turf: 'grass', sand: 'earth' }

const FILES = ['/assets/textures/grain_hard.jpg', '/assets/textures/grain_soft.jpg']
preloadTextures(FILES)

const PARS = /* glsl */ `
uniform sampler2D uGrain, uGrainGreen;
uniform vec3 uGrainChannel;
uniform vec2 uGrainScale;
varying vec3 vGrainPos;
float grainHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grainNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grainHash(i), grainHash(i + vec2(1.0, 0.0)), f.x), mix(grainHash(i + vec2(0.0, 1.0)), grainHash(i + 1.0), f.x), f.y);
}
// the scan once at its real size and once turned and larger, so no repeat lines up with itself
float grainAt(sampler2D map, vec3 channel, vec2 p) {
  vec2 far = mat2(0.809, 0.588, -0.588, 0.809) * p * 0.31 + 0.37;
  return (dot(texture2D(map, p).rgb, channel) - 0.5) + 0.7 * (dot(texture2D(map, far).rgb, channel) - 0.5);
}`

const colour = (land: boolean) => /* glsl */ `
vec3 grainN = abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))));
vec2 grainUv = grainN.y > 0.6 ? vGrainPos.xz : grainN.x > grainN.z ? vGrainPos.zy : vGrainPos.xy;
float grainTone = grainAt(uGrain, uGrainChannel, grainUv / uGrainScale.x) * uGrainScale.y;
float grainBroad = grainNoise(grainUv * 0.09) * 0.6 + grainNoise(grainUv * 0.31 + 7.0) * 0.4 - 0.5;
${land ? /* glsl */ `
// grass wherever the ground is painted green
float grainGreen = smoothstep(1.03, 1.2, diffuseColor.g / max(max(diffuseColor.r, diffuseColor.b), 1e-4));
grainTone = mix(grainTone, grainAt(uGrainGreen, vec3(0.0, 1.0, 0.0), grainUv / ${GRAIN.grass.metres}) * ${GRAIN.grass.amount} + grainBroad * 0.3, grainGreen);` : ''}
diffuseColor.rgb *= max(0.35, 1.0 + grainTone + grainBroad * 0.12);`

/**
 * the real grain of a surface over whatever colour its material has, laid out in world metres: spread the result into a lambert or
 * standard material. `land` is asphalt that turns to grass where the colour is green, and `glow` lets the surface shine a little as itself
 */
export function useGrain() {
  const pictures = useTexture(FILES, (list) => {
    for (const t of list as Texture[]) {
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = 8
    }
  })
  return (kind: GrainKind | 'land', glow = false) => {
    const land = kind === 'land'
    const { soft, channel, metres, amount } = GRAIN[land ? 'asphalt' : kind]
    return {
      customProgramCacheKey: () => `grain-${land}-${glow}`,
      onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => {
        Object.assign(shader.uniforms, {
          uGrain: { value: pictures[soft] }, uGrainGreen: { value: pictures[1] },
          uGrainChannel: { value: channel }, uGrainScale: { value: [metres, amount] },
        })
        shader.vertexShader = `varying vec3 vGrainPos;\n${shader.vertexShader}`
          .replace('#include <project_vertex>', `#include <project_vertex>
vec4 grainPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  grainPos = instanceMatrix * grainPos;
#endif
vGrainPos = (modelMatrix * grainPos).xyz;`)
        shader.fragmentShader = `${PARS}\n${shader.fragmentShader}`
          .replace('#include <color_fragment>', `#include <color_fragment>${colour(land)}`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${glow ? '\ntotalEmissiveRadiance *= diffuseColor.rgb;' : ''}`)
      },
    }
  }
}
