import { useMemo } from 'react'
import { Color, Vector4, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'
import { stadium } from '../store'
import { useGrain } from './grain'
import { FACADE_REACH, apron } from './layout'
import { SURFACE_MEAN, SURFACE_METRES, useSurface } from './surfaces'

const { shape } = stadium
// how bright the ground is far from the stadium
const GROUND_FILL = 0.4
const FADE = { from: 70, to: 320 }
/** a stadium's own ground lies just under its track and paths */
const SITE_Y = -0.05

const f = (n: number) => n.toFixed(1)

const common = /* glsl */ `
uniform vec4 uPlan;
uniform float uPaved;
uniform vec3 uGlow;
uniform vec4 uSite;
uniform vec3 uSiteColor;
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
// how much of the stadium's own ground colour carries on out here
float siteTint(vec2 p) {
  if (uSite.z <= 0.0) return 0.0;
  float d = length(max(abs(p - uSite.xy) - uSite.zw, 0.0));
  return 1.0 - smoothstep(6.0, 60.0, d + (vnoise(p * 0.05) - 0.5) * 34.0 + (vnoise(p * 0.3) - 0.5) * 8.0);
}
// light the stadium throws on the ground round it: rough grass with bare patches, and worn paving along the walls where there is some
vec3 groundGlow(vec2 p) {
  float dd = length(max(abs(p) - uPlan.xy, 0.0)) - uPlan.z;
  float off = max(dd - uPlan.w, 0.0);
  float broad = vnoise(p * 0.045);
  float patches = vnoise(p * 0.16) * 0.6 + vnoise(p * 0.9) * 0.4;
  float pave = uPaved > 0.0 ? 1.0 - smoothstep(uPaved - 5.0, uPaved + 5.0, dd - uPlan.w + (broad - 0.5) * 14.0) : 0.0;

  float detail = 1.0 - smoothstep(0.12, 0.6, length(fwidth(p)));
  vec2 cell = abs(fract(p / 4.5) - 0.5);
  float joint = smoothstep(0.48, 0.495, max(cell.x, cell.y)) * detail;
  float stain = 0.92 + 0.12 * vnoise(p * 0.22) + 0.06 * vnoise(p * 1.3);
  vec3 stone = vec3(0.075, 0.08, 0.092) * (1.0 - 0.6 * joint) * stain * paving(p);
  vec3 grass = vec3(0.022, 0.036, 0.011);
  vec3 soil = vec3(0.045, 0.041, 0.03);
  vec3 rough = mix(grass, soil, 0.55 * smoothstep(0.5, 0.8, broad)) * (0.7 + 0.6 * patches);
  vec3 surface = mix(rough, stone, pave);

  float fade = 1.0 - smoothstep(${f(FADE.from)}, ${f(FADE.to)}, dd);
  vec3 light = vec3(0.35 + 0.75 * exp(-off / 40.0)) + uGlow * exp(-off / 13.0) * 0.2;
  return surface * light * fade + grass * ${GROUND_FILL};
}
`

export function Surroundings({ reach = FACADE_REACH, pavement, glow = COLORS.glow, paved = 0, site }: { /** the stadium's own ground, [x0, z0, x1, z1]: its colour fades out into the grass */ site?: { rect: [number, number, number, number]; color: string; /** height of the ground, just under the track and paths unless the stadium's banks run down to the plain */ y?: number }; reach?: number; /** metres of paving round the walls */ paved?: number; pavement?: { map: Texture; size: number }; glow?: string }) {
  const surface = useSurface('paving')
  const grain = useGrain()
  const patch = useMemo(() => {
    const [x0, z0, x1, z1] = site?.rect ?? [0, 0, 0, 0]
    const uniforms = {
      uPaveColor: { value: surface.map },
      uPaveNormal: { value: surface.normalMap },
      uPlan: { value: new Vector4(shape.a, shape.b, shape.r0, reach) },
      uPaved: { value: paved },
      uSite: { value: new Vector4(...(site ? [(x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2] : [])) },
      uSiteColor: { value: new Color(site?.color) },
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
        .replace('#include <color_fragment>', '#include <color_fragment>\nfloat ownSite = siteTint(vGround);\ndiffuseColor.rgb = mix(diffuseColor.rgb, uSiteColor, ownSite);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += mix(groundGlow(vGround), diffuseColor.rgb * 0.16, ownSite);')
      if (site) grain('land').onBeforeCompile(shader)
      if (pavement) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uPavement;\nuniform float uPavementSize;')
          .replace('#include <opaque_fragment>', `
            vec2 uvPavement = vGround * vec2(1.0, -1.0) / uPavementSize + 0.5;
            vec4 plan = texture2D(uPavement, uvPavement);
            // lit inside the stands, falling into the dark towards the ring road
            float apron = length(max(abs(vGround) - uPlan.xy, 0.0)) - uPlan.z;
            float lit = mix(0.62, 0.42, smoothstep(-12.0, 6.0, apron));
            lit = mix(lit, 0.16, smoothstep(6.0, uPlan.w, apron));
            outgoingLight = mix(outgoingLight, plan.rgb * lit * paving(vGround), plan.a);
            #include <opaque_fragment>
          `)
      }
    }
  }, [reach, pavement, glow, paved, site, surface, grain])
  // takes no shadows: a floodlight's shadow map ends somewhere out here and would leave a hard line on the grass
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={site ? site.y ?? SITE_Y : apron?.y ?? -0.6} raycast={() => {}}>
      <circleGeometry args={[1800, 64]} />
      <meshLambertMaterial color={COLORS.ground} onBeforeCompile={patch} />
    </mesh>
  )
}
