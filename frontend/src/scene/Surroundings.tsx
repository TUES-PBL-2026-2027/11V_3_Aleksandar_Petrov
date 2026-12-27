import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry, Color, Vector4, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { COLORS } from '../colors'
import { stadium } from '../store'
import { FACADE_REACH, apron } from './layout'
import { SURFACE_MEAN, SURFACE_METRES, useSurface } from './surfaces'
import { WorldAround } from './WorldAround'
import { COVER, once, useWorld, type World } from './worldData'
import { groundScanShader, groundScanUniforms, PLAN, planTextures, useGroundScans } from './worldPlan'

const { shape } = stadium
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
uniform sampler2D uPlanNear, uPlanFar, uCover, uMaterials;
varying vec2 vGround;
// grain and slanted relief of the scanned paving, as a brightness factor around 1
float paving(vec2 p, vec2 dx, vec2 dy, float detail) {
  if (detail <= 0.0) return 1.0;
  float metres = ${f(SURFACE_METRES.paving)};
  float grain = textureGrad(uPaveColor, p / metres, dx / metres, dy / metres).g / ${SURFACE_MEAN.paving};
  vec2 slope = textureGrad(uPaveNormal, p / metres, dx / metres, dy / metres).xy * 2.0 - 1.0;
  return mix(1.0, clamp(grain * (1.0 + dot(slope, vec2(0.7, 0.5))), 0.4, 1.7), detail * 0.85);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec2 planUv(vec2 p, float reach) { return p * vec2(1.0, -1.0) / (2.0 * reach) + 0.5; }
vec4 mapAt(sampler2D map, vec2 p, vec2 dx, vec2 dy, float reach) {
  return textureGrad(map, planUv(p, reach), dx * vec2(0.5, -0.5) / reach, dy * vec2(0.5, -0.5) / reach);
}
// the painted map: sharp close by, coarser further out and only the kind of land beyond the houses
vec4 planAt(vec2 p, vec2 dx, vec2 dy, float edge) {
  if (edge < ${f(PLAN.near * 0.85)}) return mapAt(uPlanNear, p, dx, dy, ${f(PLAN.near)});
  if (edge < ${f(PLAN.far * 0.8)}) {
    vec4 town = mapAt(uPlanFar, p, dx, dy, ${f(PLAN.far)});
    if (edge >= ${f(PLAN.near * 0.98)}) return town;
    return mix(mapAt(uPlanNear, p, dx, dy, ${f(PLAN.near)}), town, smoothstep(${f(PLAN.near * 0.85)}, ${f(PLAN.near * 0.98)}, edge));
  }
  vec4 land = vec4(mapAt(uCover, p, dx, dy, ${f(COVER.reach)}).rgb, 1.0);
  if (edge >= ${f(PLAN.far * 0.995)}) return land;
  return mix(mapAt(uPlanFar, p, dx, dy, ${f(PLAN.far)}), land, smoothstep(${f(PLAN.far * 0.8)}, ${f(PLAN.far * 0.995)}, edge));
}
vec3 scanGround(sampler2D map, vec2 uv, vec2 dx, vec2 dy) {
  mat2 turn = mat2(0.809, 0.588, -0.588, 0.809) * 0.31;
  return mix(textureGrad(map, uv, dx, dy).rgb, textureGrad(map, turn * uv + 0.37, turn * dx, turn * dy).rgb, 0.42);
}
${groundScanShader}
vec3 scanTint(vec3 tone) {
  return clamp(mix(vec3(tone.g), tone, 0.45), vec3(0.34), vec3(1.95));
}
vec3 groundDetail(vec2 p, vec2 dx, vec2 dy, float footprint, float edge, vec4 plan, float own) {
  float water = smoothstep(0.035, 0.065, plan.b - plan.r) * plan.a;
  if (water >= 1.0 || footprint >= 6.0 || edge >= 1450.0) return vec3(1.0);
  float detail = (1.0 - smoothstep(0.08, 0.5, footprint)) * (1.0 - smoothstep(${f(PLAN.far * 0.7)}, ${f(PLAN.far * 0.99)}, edge));
  vec3 tone = vec3(1.0);
  float aerial = (1.0 - smoothstep(1.3, 6.0, footprint)) * (1.0 - smoothstep(${f(PLAN.far)}, 1450.0, edge));
  if (detail < 1.0) {
    tone = mix(tone, scanTint(scanAerial(p, dx, dy)), aerial * 0.42);
  }
  if (detail > 0.0) {
    vec4 weights = mapAt(uMaterials, p, dx, dy, ${f(PLAN.far)});
    weights = mix(weights, vec4(0.0, 1.0, 0.0, 0.0), own * (1.0 - plan.a));
    float gravel = max(0.0, 1.0 - dot(weights, vec4(1.0)));
    vec3 surface = vec3(1.0);
    if (weights.r > 0.02) surface += weights.r * (scanTint(scanLawn(p, dx, dy)) - 1.0);
    if (weights.g > 0.02) surface += weights.g * (scanTint(scanWild(p, dx, dy)) - 1.0);
    if (weights.b > 0.02) surface += weights.b * (scanTint(scanWood(p, dx, dy)) - 1.0);
    if (weights.a > 0.02) surface += weights.a * (scanTint(scanSoil(p, dx, dy)) - 1.0);
    if (gravel > 0.02) surface += gravel * (scanTint(scanGravel(p, dx, dy)) - 1.0);
    tone = mix(tone, surface, detail);
  }
  return mix(tone, vec3(1.0), water);
}
// how much of the stadium's own ground colour carries on out here
float siteTint(vec2 p) {
  if (uSite.z <= 0.0) return 0.0;
  float d = length(max(abs(p - uSite.xy) - uSite.zw, 0.0));
  if (d >= 81.0) return 0.0;
  return 1.0 - smoothstep(6.0, 60.0, d + (vnoise(p * 0.05) - 0.5) * 34.0 + (vnoise(p * 0.3) - 0.5) * 8.0);
}
// light the stadium throws on the ground round it: rough grass with bare patches, and worn paving along the walls where there is some
vec3 groundGlow(vec2 p, vec2 dx, vec2 dy, float nearDetail) {
  float dd = length(max(abs(p) - uPlan.xy, 0.0)) - uPlan.z;
  float off = max(dd - uPlan.w, 0.0);
  float broad = vnoise(p * 0.045);
  float patches = vnoise(p * 0.16) * 0.6 + vnoise(p * 0.9) * 0.4;
  float pave = uPaved > 0.0 ? 1.0 - smoothstep(uPaved - 5.0, uPaved + 5.0, dd - uPlan.w + (broad - 0.5) * 14.0) : 0.0;

  vec2 cell = abs(fract(p / 4.5) - 0.5);
  float joint = smoothstep(0.48, 0.495, max(cell.x, cell.y)) * nearDetail;
  float stain = 0.92 + 0.12 * vnoise(p * 0.22) + 0.06 * vnoise(p * 1.3);
  vec3 stone = vec3(0.075, 0.08, 0.092) * (1.0 - 0.6 * joint) * stain;
  if (pave > 0.0) stone *= paving(p, dx, dy, nearDetail);
  vec3 grass = vec3(0.022, 0.036, 0.011);
  vec3 soil = vec3(0.045, 0.041, 0.03);
  vec3 rough = mix(grass, soil, 0.55 * smoothstep(0.5, 0.8, broad)) * (0.7 + 0.6 * patches);
  vec3 surface = mix(rough, stone, pave);

  vec3 light = vec3(0.35 + 0.75 * exp(-off / 40.0)) + uGlow * exp(-off / 13.0) * 0.2;
  return surface * light + grass * 0.4;
}
`

/** the hills round the stadium, level where it stands */
const landGeometry = once(({ axis, ground }: World) => {
  const n = axis.length
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(axis.flatMap((z) => axis.flatMap((x) => [x, ground(x, z), z]))), 3))
  const index: number[] = []
  for (let j = 0; j < n - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i; index.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
})

export function Surroundings({ reach = FACADE_REACH, pavement, glow = COLORS.glow, paved = 0, site }: { /** the stadium's own ground, [x0, z0, x1, z1]: its colour fades out into the grass */ site?: { rect: [number, number, number, number]; color: string; /** height of the ground, just under the track and paths unless the stadium's banks run down to the plain */ y?: number }; reach?: number; /** metres of paving round the walls */ paved?: number; pavement?: { map: Texture; size: number }; glow?: string }) {
  const surface = useSurface('paving')
  const scans = useGroundScans()
  const world = useWorld(stadium.id)
  const land = landGeometry(world)
  const plan = planTextures(world)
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
      uPlanNear: { value: plan.near }, uPlanFar: { value: plan.far }, uCover: { value: plan.cover }, uMaterials: { value: plan.materials },
      ...groundScanUniforms(scans),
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
      // it takes no shadows, and their maps would push the ground past the 16 textures a shader may read
      shader.fragmentShader = `#undef USE_SHADOWMAP\n${shader.fragmentShader}`
        .replace('#include <common>', `#include <common>\n${common}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 dx = dFdx(vGround), dy = dFdy(vGround);
float edge = max(abs(vGround.x), abs(vGround.y));
float footprint = max(length(dx), length(dy));
float nearDetail = 1.0 - smoothstep(0.12, 0.6, footprint);
float ownSite = siteTint(vGround);
vec4 plan = planAt(vGround, dx, dy, edge);
float chroma = max(plan.r, max(plan.g, plan.b)) - min(plan.r, min(plan.g, plan.b));
float open = smoothstep(0.015, 0.075, chroma) * step(plan.b, max(plan.r, plan.g));
plan.rgb = mix(plan.rgb, uSiteColor, ownSite * open * 0.85);
vec3 detail = groundDetail(vGround, dx, dy, footprint, edge, plan, ownSite);
diffuseColor.rgb = mix(mix(diffuseColor.rgb, uSiteColor, ownSite), plan.rgb, plan.a) * detail;
`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (plan.a < 1.0) totalEmissiveRadiance += mix(groundGlow(vGround, dx, dy, nearDetail) * detail, diffuseColor.rgb * 0.16, ownSite) * (1.0 - plan.a);
`)
      if (pavement) {
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nuniform sampler2D uPavement;\nuniform float uPavementSize;')
          .replace('#include <opaque_fragment>', `
            vec2 uvPavement = vGround * vec2(1.0, -1.0) / uPavementSize + 0.5;
            vec4 ring = texture2D(uPavement, uvPavement);
            // lit inside the stands, falling into the dark towards the ring road
            float apron = length(max(abs(vGround) - uPlan.xy, 0.0)) - uPlan.z;
            float lit = mix(0.62, 0.42, smoothstep(-12.0, 6.0, apron));
            lit = mix(lit, 0.16, smoothstep(6.0, uPlan.w, apron));
            outgoingLight = mix(outgoingLight, ring.rgb * lit * paving(vGround, dx, dy, nearDetail), ring.a * (1.0 - plan.a));
            #include <opaque_fragment>
          `)
      }
    }
  }, [reach, pavement, glow, paved, site, surface, scans, plan])
  const level = site ? site.y ?? SITE_Y : apron?.y ?? -0.6
  // takes no shadows: a floodlight's shadow map ends somewhere out here and would leave a hard line on the grass
  return (
    <group position-y={level}>
      <mesh geometry={land} raycast={() => {}}>
        <meshLambertMaterial color={COLORS.ground} onBeforeCompile={patch} />
      </mesh>
      <WorldAround world={world} level={level} />
    </group>
  )
}
