import { useCallback, useLayoutEffect, useRef } from 'react'
import type { WebGLProgramParametersWithUniforms } from 'three'
import { STAND_TOP, UPPER_LIGHT } from './extrude'

const float = (n: number) => n.toFixed(3)

const VERTEX = /* glsl */ `
vSeat = position;
vSeatPlastic = smoothstep(0.15, 0.6, color.r);
vSeatHeight = 0.0;
#ifdef USE_INSTANCING
  vSeatHeight = smoothstep(0.0, ${float(STAND_TOP)}, instanceMatrix[3].y);
#endif`

// shade by height and depth on the chair: dark under the pan and in the crevice behind it, a bright lip on top of the back
const SHADE = /* glsl */ `
{
  float soft = min(0.05, fwidth(vSeat.y));
  float shade = mix(0.24, 0.62, smoothstep(0.37, 0.43, vSeat.y));
  shade = mix(shade, 0.95, smoothstep(0.47, 0.72, vSeat.y));
  shade *= 1.0 - 0.6 * (1.0 - smoothstep(0.45, 0.58, vSeat.y)) * (1.0 - smoothstep(-0.13, -0.03, vSeat.z)) * smoothstep(0.37, 0.43, vSeat.y);
  shade = mix(shade, 1.58, smoothstep(0.72 - soft, 0.76 + soft, vSeat.y));
  float height = mix(1.0, ${float(UPPER_LIGHT)}, vSeatHeight * (1.0 - 0.7 * uLift));
  // deeper paint, leaving greys and the dark frame as they are
  float luma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = max(mix(vec3(luma), diffuseColor.rgb, mix(1.18, 1.0, uLift)), 0.0);
  diffuseColor.rgb *= shade * height;
}`

const FINISH = /* glsl */ `
float seatDetail = 1.0 - smoothstep(12.0, 55.0, length(vViewPosition));
float recess = (1.0 - smoothstep(0.45, 0.6, vSeat.y)) * (1.0 - smoothstep(-0.13, -0.025, vSeat.z));
roughnessFactor = mix(roughnessFactor, mix(0.32, 0.48, recess), seatDetail * vSeatPlastic);
`

const REFLECTION = /* glsl */ `
float exposed = max(smoothstep(0.16, 0.205, abs(vSeat.x)), smoothstep(0.72, 0.78, vSeat.y));
exposed = max(exposed, smoothstep(0.16, 0.215, vSeat.z));
float grazing = 1.0 - smoothstep(0.06, 0.42, max(dot(normal, geometryViewDir), 0.0));
float seatReflect = mix(0.15, 1.0 + 0.18 * exposed * grazing * seatDetail, vSeatPlastic);
// a lamp's sparkle on plastic stays too weak for the bloom to spread
reflectedLight.directSpecular = min(reflectedLight.directSpecular * seatReflect, vec3(0.6));
reflectedLight.indirectSpecular *= seatReflect;
`

const seatProgramKey = () => 'seat-moulded-plastic'

/** the one plastic of every chair. `lift` keeps seat states and highlights bright wherever the chair stands */
export function SeatMaterial({ lift = false }: { lift?: boolean }) {
  const uLift = useRef({ value: 0 })
  useLayoutEffect(() => {
    uLift.current.value = lift ? 1 : 0
  }, [lift])
  const patch = useCallback((shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uLift = uLift.current
    const varyings = 'varying vec3 vSeat;\nvarying float vSeatPlastic;\nflat varying float vSeatHeight;\n'
    shader.vertexShader = varyings + shader.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>${VERTEX}`)
    shader.fragmentShader = 'uniform float uLift;\n' + varyings + shader.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>${SHADE}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${FINISH}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${REFLECTION}`)
      // a little of the paint's own colour, so no row ever goes pure black
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * mix(0.105, 0.24, uLift);')
  }, [])
  return <meshStandardMaterial vertexColors roughness={0.42} metalness={0} envMapIntensity={1.4} side={2}
    onBeforeCompile={patch} customProgramCacheKey={seatProgramKey} />
}
