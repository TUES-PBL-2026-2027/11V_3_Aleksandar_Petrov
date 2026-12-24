import { type BufferGeometry, Float32BufferAttribute, type WebGLProgramParametersWithUniforms } from 'three'
import { bowlLight } from './bowlLight'
import { desktop } from './quality'
import { SURFACE_MEAN, SURFACE_METRES, type SurfaceKind, useSurface } from './surfaces'

export interface Cladding {
  /** lay the sheet out by world position (boxes, merged solids) instead of the uv in metres */
  world?: boolean
  /** panel size across and up (or down the slope): a shadowed joint with a lit edge between panels, each its own tone */
  bay?: [across: number, up: number]
  /** spacing of the fine corrugation running up the panels */
  rib?: number
  /** strength of the panel tones, blotches and runoff streaks */
  wear?: number
  /** heights (world y, or the v of the uv) where the face runs into something, shaded round them */
  dark?: [number, number?]
  /** height or v of one lit edge */
  edge?: number
  /** a lit line along the top edge of every upright box face */
  lip?: boolean
  /** strength of the scanned grain and normals */
  scan?: number
}

const NONE = 1e5

const PARS = /* glsl */ `
uniform sampler2D uCladMap, uCladNormal, uCladRough;
uniform float uCladMetres, uCladMean, uCladWorld, uCladRib, uCladWear, uCladEdge, uCladLip, uCladScan, uCladRoughen;
uniform vec2 uCladBay, uCladDark;
varying vec2 vCladUv;
varying vec3 vCladPos;
float cladHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cladNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(cladHash(i), cladHash(i + vec2(1.0, 0.0)), f.x), mix(cladHash(i + vec2(0.0, 1.0)), cladHash(i + 1.0), f.x), f.y);
}
// box filtered coverage of a line \`width\` wide repeating every \`period\`, so far lines fade and never shimmer
float cladLine(float x, float period, float width) {
  float fw = max(fwidth(x), 1e-4);
  float d = abs(fract(x / period + 0.5) - 0.5) * period;
  return clamp((width * 0.5 - d) / fw + 0.5, 0.0, 1.0) * smoothstep(0.35, 1.15, width / fw) * smoothstep(1.5, 4.0, period / fw);
}`

const COLOUR = /* glsl */ `
vec3 cladN = transformNormalByInverseViewMatrix(vNormal, viewMatrix);
bool cladFlat = abs(cladN.y) > 0.7;
vec2 cladC = vCladUv;
if (uCladWorld > 0.5) cladC = cladFlat ? vCladPos.xz : vec2(dot(vCladPos.xz, normalize(vec2(-cladN.z, cladN.x) + 1e-5)), vCladPos.y);
float cladH = uCladWorld > 0.5 ? vCladPos.y : vCladUv.y;
vec2 cladFootprint = fwidth(cladC) / uCladBay;
float cladPanel = 1.0 - smoothstep(0.22, 0.8, max(cladFootprint.x, cladFootprint.y));
float cladTone = 1.0 + (cladHash(floor(cladC / uCladBay)) - 0.5) * 0.48 * uCladWear * cladPanel;
cladTone *= 1.0 + (cladNoise(cladC / 13.0) - 0.5) * 0.56 * uCladWear;
float cladRun = smoothstep(0.42, 0.87, cladNoise(cladC * vec2(0.29, 0.065))) * 0.8;
${desktop ? 'cladRun += smoothstep(0.55, 0.9, cladNoise(cladC * vec2(2.6, 0.2))) * 0.4 * clamp(1.0 - fwidth(cladC.x) * 2.0, 0.0, 1.0);' : ''}
cladTone *= 1.0 - 0.42 * cladRun * uCladWear;
float cladJoint = max(cladLine(cladC.x, uCladBay.x, 0.24), cladLine(cladC.y, uCladBay.y, 0.24));
float cladLit = max(cladLine(cladC.x - 0.21, uCladBay.x, 0.15), cladLine(cladC.y - 0.21, uCladBay.y, 0.15));
cladTone *= (1.0 - 0.62 * cladJoint) * (1.0 + 0.55 * cladLit);
if (uCladEdge < 1e4) cladLit = max(cladLit, cladLine(cladH - uCladEdge, 1e4, 0.14) * 2.0);
float cladTop = max(fwidth(vCladUv.y), 1e-5);
if (!cladFlat && cladTop < 0.25) cladLit = max(cladLit, uCladLip * 1.6 * smoothstep(1.0 - 2.0 * cladTop, 1.0, vCladUv.y) * step(vCladUv.y, 1.001));
float cladDistance = min(abs(cladH - uCladDark.x), abs(cladH - uCladDark.y));
cladTone *= mix(0.58, 1.0, smoothstep(0.0, 2.8, cladDistance));
if (uCladRib > 0.0) cladTone *= 1.0 + 0.16 * sin(6.2832 * cladC.x / uCladRib) * clamp(1.5 - 4.0 * fwidth(cladC.x) / uCladRib, 0.0, 1.0);
vec2 cladSt = cladC / uCladMetres;
float cladGrain = dot(texture2D(uCladMap, cladSt).rgb, vec3(0.2126, 0.7152, 0.0722));
diffuseColor.rgb *= max(0.36, cladTone * mix(1.0, clamp(cladGrain / uCladMean, 0.55, 1.4), 0.6 * uCladScan));`

const ROUGH = /* glsl */ `
roughnessFactor = mix(roughnessFactor, clamp(roughnessFactor * texture2D(uCladRough, cladSt).g * 1.6, 0.38, 1.0), uCladRoughen * uCladScan);`

const NORMAL = /* glsl */ `
{
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(cladC), s1 = dFdy(cladC);
  vec3 p1 = cross(q1, normal), p0 = cross(normal, q0);
  vec3 t = p1 * s0.x + p0 * s1.x, b = p1 * s0.y + p0 * s1.y;
  float det = max(dot(t, t), dot(b, b));
  vec3 n = texture2D(uCladNormal, cladSt).xyz * 2.0 - 1.0;
  n.xy *= 0.28 * uCladScan;
  if (uCladRib > 0.0) n.x -= 0.45 * cos(6.2832 * cladC.x / uCladRib) * clamp(1.5 - 4.0 * fwidth(cladC.x) / uCladRib, 0.0, 1.0);
  if (det > 0.0) {
    normal = normalize(mat3(t * inversesqrt(det), b * inversesqrt(det), normal) * n);
  }
}`

// the cool catch on lit edges is added light, so it still reads on dark slate
const GLOW = /* glsl */ `
totalEmissiveRadiance = totalEmissiveRadiance * max(0.36, cladTone) + vec3(0.022, 0.03, 0.046) * cladLit;`

const program = () => desktop ? 'cladding-full' : 'cladding-colour'

/**
 * the one weathering of every broad roof, wall and fascia: returns the material props that draw panel joints, tones, streaks,
 * contact shade and lit edges over whatever colour or map the material already has
 */
export function useCladding(kind: SurfaceKind = 'metal') {
  const { map, normalMap, roughnessMap } = useSurface(kind)
  return ({ world = false, bay = [4.8, 6], rib = 0, wear = 1, dark = [NONE], edge = NONE, lip = false, scan = 1 }: Cladding = {}) => ({
    customProgramCacheKey: program,
    onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => {
      const uniforms = {
        uCladMap: map, uCladNormal: normalMap, uCladRough: roughnessMap ?? map, uCladRoughen: roughnessMap && scan === 1 ? 1 : 0,
        uCladMean: SURFACE_MEAN[kind],
        uCladMetres: SURFACE_METRES[kind], uCladWorld: +world, uCladBay: bay, uCladRib: rib, uCladWear: wear,
        uCladDark: [dark[0], dark[1] ?? NONE], uCladEdge: edge, uCladLip: +lip, uCladScan: scan,
      }
      for (const [name, value] of Object.entries(uniforms)) shader.uniforms[name] = { value }
      shader.vertexShader = `varying vec2 vCladUv;\nvarying vec3 vCladPos;\n${shader.vertexShader}`
        .replace('#include <project_vertex>', `#include <project_vertex>
vCladUv = uv;
vec4 cladAt = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  cladAt = instanceMatrix * cladAt;
#endif
vCladPos = (modelMatrix * cladAt).xyz;`)
      shader.fragmentShader = `${PARS}\n${shader.fragmentShader}`
        .replace('#include <color_fragment>', `#include <color_fragment>${COLOUR}`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>${desktop ? ROUGH : ''}`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>${desktop ? NORMAL : ''}`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${GLOW}`)
    },
  })
}

/** bakes the stand's uneven light into a wall or soffit facing it; its material needs vertexColors */
export function standLit(g: BufferGeometry) {
  const at = g.getAttribute('position')
  const colour: number[] = []
  for (let i = 0; i < at.count; i++) {
    const c = bowlLight(at.getX(i), at.getY(i), at.getZ(i))
    colour.push(c, c, c)
  }
  g.setAttribute('color', new Float32BufferAttribute(colour, 3))
  return g
}
