import { Color, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'

/** glsl: where the sun went down, as in the sky */
export const SUNSET = 'normalize(vec3(-0.82, 0.12, -0.57))'
/** glsl: the whole evening sky lights a wall that the sunset does not reach */
export const SKYLIGHT = 'vec3(0.18, 0.18, 0.24)'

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
