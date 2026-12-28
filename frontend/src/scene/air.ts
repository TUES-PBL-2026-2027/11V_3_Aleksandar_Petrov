import { Color, ShaderChunk } from 'three'
import { COLORS } from '../colors'

const linear = (hex: string) => `vec3(${new Color(hex).toArray().map((v) => v.toFixed(4)).join(', ')})`

/** glsl: the evening haze between the eye and whatever is far away, warmer where the sun went down */
export const AIR = /* glsl */ `
vec3 airColour(vec3 dir) {
  float toward = max(dot(normalize(dir.xz + vec2(1e-4)), normalize(vec2(-0.82, -0.57))), 0.0);
  return mix(${linear(COLORS.haze)}, ${linear(COLORS.hazeGlow)}, toward * toward);
}
// how much of it lies over something this many metres away: none over the stadium, most of it on the mountains far behind
float airOver(float metres) { return 1.0 - exp(-max(metres - 260.0, 0.0) / 9500.0); }
`

// every material that three fogs goes through the same air, by its real distance instead of its depth, so nothing changes as the camera turns
ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vAir;\n#endif'
ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvAir = transpose(mat3(viewMatrix)) * mvPosition.xyz;\n#endif'
ShaderChunk.fog_pars_fragment = `#ifdef USE_FOG\nvarying vec3 vAir;\n${AIR}\n#endif`
ShaderChunk.fog_fragment = '#ifdef USE_FOG\ngl_FragColor.rgb = mix(gl_FragColor.rgb, airColour(vAir), airOver(length(vAir)));\n#endif'
