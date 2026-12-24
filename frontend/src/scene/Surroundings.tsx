import { useMemo } from 'react'
import { Color, Vector2, Vector4, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'
import { pathPoint } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { FACADE_REACH, apron, mainSlot } from './layout'
import { SURFACE_MEAN, SURFACE_METRES, useSurface } from './surfaces'

const { shape } = stadium
const WALK = { width: 7, length: 230, lamp: 22 }
const PLAZA = { side: 9, front: 16 }
// how bright the grass is where no stadium light reaches
const GRASS_FILL = 0.4
const FADE = { from: 70, to: 320 }

// walkways leave the plaza from the middle of every straight side and corner, plus two more on the main entrance side
const WALKS = (() => {
  const starts: [SlotId, number][] = [['N', 0.5], ['E', 0.5], ['S', 0.5], ['W', 0.5], ['NE', 0.5], ['SE', 0.5], ['SW', 0.5], ['NW', 0.5]]
  if (mainSlot && mainSlot.length === 1) starts.push([mainSlot, 0.15], [mainSlot, 0.85])
  return starts.map(([slot, s]) => {
    const p = pathPoint(shape, slot, s, FACADE_REACH)
    return new Vector4(p.x, p.z, p.nx, p.nz)
  })
})()
const FRONT = mainSlot ? (() => { const p = pathPoint(shape, mainSlot, 0.5, 0); return new Vector2(p.nx, p.nz) })() : new Vector2()

const f = (n: number) => n.toFixed(1)

const common = /* glsl */ `
uniform vec4 uPlan;
uniform vec2 uFront;
uniform vec4 uWalks[${WALKS.length}];
uniform vec3 uGlow;
uniform sampler2D uPaveColor;
uniform sampler2D uPaveNormal;
varying vec2 vGround;
// grain and slanted relief of the scanned paving, as a brightness factor around 1
float paving(vec2 p) {
  vec2 uv = p / ${f(SURFACE_METRES.paving)};
  float grain = texture2D(uPaveColor, uv).g / ${SURFACE_MEAN.paving};
  vec2 slope = texture2D(uPaveNormal, uv).xy * 2.0 - 1.0;
  return clamp(mix(1.0, grain, 0.85) * (1.0 + dot(slope, vec2(0.7, 0.5))), 0.4, 1.7);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// light the stadium throws on the ground outside it: park, paved plaza and walkways, fading out into the dark
vec3 groundGlow(vec2 p) {
  float dd = length(max(abs(p) - uPlan.xy, 0.0)) - uPlan.z;
  float reach = uPlan.w;
  float outside = smoothstep(reach - 1.0, reach + 0.5, dd);
  float front = smoothstep(0.65, 0.9, dot(normalize(p + 1e-4), uFront));
  float plaza = 1.0 - smoothstep(reach + ${f(PLAZA.side)} + ${f(PLAZA.front)} * front - 0.6, reach + ${f(PLAZA.side)} + ${f(PLAZA.front)} * front + 0.4, dd);
  float walk = 0.0;
  float pool = 0.0;
  for (int i = 0; i < ${WALKS.length}; i++) {
    vec2 v = p - uWalks[i].xy;
    float along = dot(v, uWalks[i].zw);
    float across = abs(v.x * uWalks[i].w - v.y * uWalks[i].z);
    float on = (1.0 - smoothstep(${f(WALK.width / 2)}, ${f(WALK.width / 2 + 0.5)}, across)) * smoothstep(-1.0, 0.0, along) * (1.0 - smoothstep(${f(WALK.length - 30)}, ${f(WALK.length)}, along));
    walk = max(walk, on);
    float lampAt = (fract(along / ${f(WALK.lamp)}) - 0.5) * ${f(WALK.lamp)};
    pool = max(pool, on * exp(-(lampAt * lampAt + across * across) / 40.0));
  }
  float pave = max(plaza, walk) * outside;

  float metresPerPixel = length(fwidth(p));
  float detail = 1.0 - smoothstep(0.12, 0.6, metresPerPixel);
  vec2 cell = abs(fract(p / 4.5) - 0.5);
  float joint = smoothstep(0.48, 0.495, max(cell.x, cell.y)) * detail;
  float stain = 0.72 + 0.4 * vnoise(p * 0.22) + 0.16 * vnoise(p * 1.3);
  vec3 stone = vec3(0.075, 0.08, 0.092) * (1.0 - 0.6 * joint) * stain * paving(p);
  float patches = vnoise(p * 0.09) * 0.7 + vnoise(p * 0.6) * 0.3;
  vec3 grass = vec3(0.014, 0.037, 0.018) * (0.95 + 0.1 * patches);
  vec3 surface = mix(grass, stone, pave);

  float fade = 1.0 - smoothstep(${f(FADE.from)}, ${f(FADE.to)}, dd);
  float near = exp(-max(dd - reach, 0.0) / 34.0);
  float wash = exp(-max(dd - reach, 0.0) / 13.0);
  vec3 light = vec3(0.02 + 0.14 * near) + uGlow * wash * (0.1 + 0.3 * pave) + vec3(1.0, 0.62, 0.32) * pool * 0.16;
  return surface * light * fade * outside + grass * ${GRASS_FILL};
}
`

export function Surroundings({ reach = FACADE_REACH, pavement, glow = COLORS.glow }: { reach?: number; pavement?: { map: Texture; size: number }; glow?: string }) {
  const surface = useSurface('paving')
  const patch = useMemo(() => {
    const uniforms = {
      uPaveColor: { value: surface.map },
      uPaveNormal: { value: surface.normalMap },
      uPlan: { value: new Vector4(shape.a, shape.b, shape.r0, reach) },
      uFront: { value: FRONT },
      uWalks: { value: WALKS.map((walk) => {
        const shift = reach - FACADE_REACH
        return new Vector4(walk.x + shift * walk.z, walk.y + shift * walk.w, walk.z, walk.w)
      }) },
      uGlow: { value: new Color(glow).multiplyScalar(0.9) },
    }
    const pavementUniforms = pavement ? {
      uPavement: { value: pavement.map },
      uPavementSize: { value: pavement.size },
    } : {}
    return (shader: WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms, pavementUniforms)
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vGround;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = (modelMatrix * vec4(transformed, 1.0)).xz;')
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${common}`)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += groundGlow(vGround);')
      if (pavement) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uPavement;\nuniform float uPavementSize;')
          .replace('#include <opaque_fragment>', `
            vec2 uvPavement = vGround * vec2(1.0, -1.0) / uPavementSize + 0.5;
            vec4 plan = texture2D(uPavement, uvPavement);
            // lit inside the stands, falling into the dark towards the ring road
            float apron = length(max(abs(vGround) - uPlan.xy, 0.0)) - uPlan.z;
            float lit = mix(0.24, 0.15, smoothstep(-12.0, 6.0, apron));
            lit = mix(lit, 0.06, smoothstep(6.0, uPlan.w, apron));
            outgoingLight = mix(outgoingLight, plan.rgb * lit * paving(vGround), plan.a);
            #include <opaque_fragment>
          `)
      }
    }
  }, [reach, pavement, glow, surface])
  // takes no shadows: a floodlight's shadow map ends somewhere out here and would leave a hard line on the grass
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={apron?.y ?? -0.6} raycast={() => {}}>
      <circleGeometry args={[1800, 64]} />
      <meshStandardMaterial color={COLORS.ground} roughness={0.95} onBeforeCompile={patch} />
    </mesh>
  )
}
