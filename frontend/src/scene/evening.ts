import { Color, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'

/** glsl: where the sun went down, as in the sky */
export const SUNSET = 'normalize(vec3(-0.82, 0.12, -0.57))'
/** glsl: the whole evening sky lights a wall that the sunset does not reach */
export const SKYLIGHT = 'vec3(0.18, 0.18, 0.24)'

/** glsl: paint in the last light: warm on the side towards the sunset, blue and darker on the side away from it */
export const EVENING_SIDE = /* glsl */ `
vec3 eveningSide(vec3 normal) {
  return mix(vec3(0.56, 0.61, 0.74), vec3(1.16, 0.94, 0.74), smoothstep(-0.45, 0.6, dot(normalize(normal), ${SUNSET})));
}
`

const linear = (hex: string) => `vec3(${new Color(hex).toArray().map((v) => v.toFixed(4)).join(', ')})`
/** glsl: the colour of the evening sky in a direction */
export const SKY = /* glsl */ `
vec3 skyAt(vec3 dir) {
  float h = max(dir.y, 0.0);
  // soft late-sunset gradient: deep twilight blue overhead to muted pink and warm peach at the horizon
  vec3 colour = mix(${linear(COLORS.skyHorizon)}, ${linear(COLORS.skyPink)}, smoothstep(0.0, 0.1, h));
  colour = mix(colour, ${linear(COLORS.skyMid)}, smoothstep(0.07, 0.28, h));
  colour = mix(colour, ${linear(COLORS.skyZenith)}, smoothstep(0.22, 0.72, h));
  // broad afterglow where the sun dropped below the horizon, with no sun disc
  float toward = max(dot(normalize(dir.xz + vec2(1e-4)), normalize(vec2(-0.82, -0.57))), 0.0);
  float glow = pow(toward, 2.2) * exp(-h / 0.15) * 0.52;
  return mix(colour, ${linear(COLORS.skyGlow)}, clamp(glow, 0.0, 0.6));
}`

/** glsl: what open water mirrors from far off, where its waves are too small to see: a rough surface gives back the sky higher up */
export const FAR_WATER = /* glsl */ `
vec3 farRay(vec3 dir) { return normalize(vec3(dir.x, abs(dir.y) + 0.12, dir.z)); }
// silt and ripples take most of the colour out of it
vec3 farWater(vec3 sky) { return mix(vec3(dot(sky, vec3(0.2126, 0.7152, 0.0722))), sky, 0.45); }
`

/** window glass: spread into a standard material, it mirrors the evening sky, most at a slant and least where a lamp is lit behind it */
export const MIRROR = {
  customProgramCacheKey: () => 'mirror',
  onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => {
    shader.fragmentShader = `${SKY}\n${shader.fragmentShader}`.replace('#include <opaque_fragment>', /* glsl */ `
vec3 mirrorEye = -normalize(vViewPosition);
vec3 mirrorRay = transformDirectionByInverseViewMatrix(reflect(mirrorEye, normal), viewMatrix);
float mirrored = 0.2 + 0.8 * pow(max(1.0 - abs(dot(mirrorEye, normal)), 0.0), 5.0);
mirrored *= 1.0 - 0.75 * clamp(max(totalEmissiveRadiance.r, totalEmissiveRadiance.g), 0.0, 1.0);
// a view from above mirrors the hazy country towards the horizon, darker the nearer it is
outgoingLight = mix(outgoingLight, mix(${linear(COLORS.land)}, skyAt(mirrorRay), smoothstep(-0.55, 0.0, mirrorRay.y)), mirrored);
#include <opaque_fragment>`)
  },
}
