import { useTexture } from '@react-three/drei'
import { RepeatWrapping, SRGBColorSpace, type Texture, type WebGLProgramParametersWithUniforms } from 'three'
import { preloadTextures } from './assets'

/** the surfaces packed in the two grain pictures (scripts/blender/prep_grain.py): picture, channel, metres of one repeat, contrast */
const GRAIN = {
  concrete: { soft: 0, channel: [1, 0, 0], metres: 2.71, amount: 0.62, finish: 'slabs' },
  asphalt: { soft: 0, channel: [0, 1, 0], metres: 4.04, amount: 0.75, finish: 'patches' },
  plaster: { soft: 0, channel: [0, 0, 1], metres: 2, amount: 0.3, finish: 'built' },
  membrane: { soft: 0, channel: [0, 0, 1], metres: 2, amount: 0.3, finish: 'membrane' },
  rubber: { soft: 1, channel: [1, 0, 0], metres: 0.9, amount: 0.4, finish: '' },
} as const

/** the ground has its own colour scans: picture, metres of one repeat, mean in linear light, how much it wears and dries */
const GROUND = {
  grass: { scan: 0, metres: 2, mean: [0.124, 0.159, 0.034], wear: 0.45 },
  wild: { scan: 1, metres: 2.6, mean: [0.326, 0.302, 0.107], wear: 1 },
  earth: { scan: 2, metres: 3, mean: [0.195, 0.132, 0.049], wear: 0.7 },
  gravel: { scan: 3, metres: 3, mean: [0.294, 0.232, 0.143], wear: 0.45 },
} as const
export type GrainKind = keyof typeof GRAIN | keyof typeof GROUND

/** what the grounds of a stadium's flat colours are made of; anything else is painted wall or metal */
export const GROUND_GRAIN: Record<string, GrainKind> = { asphalt: 'asphalt', paving: 'concrete', concrete: 'concrete', grass: 'grass', bank: 'wild', turf: 'grass', sand: 'earth' }

const FILES = ['/assets/textures/grain_hard.jpg', '/assets/textures/grain_soft.jpg']
// spelled out: the build reads these paths from the code to download the pictures ahead
const SCANS = ['/assets/textures/ground_lawn.webp', '/assets/textures/ground_wild.webp', '/assets/textures/ground_soil.webp', '/assets/textures/ground_gravel.webp']
preloadTextures([...FILES, ...SCANS])
const vec3 = (v: readonly number[]) => `vec3(${v.join(', ')})`

const PARS = /* glsl */ `
uniform sampler2D uGrain, uGrainScan, uGrainWild, uGrainSoil;
uniform vec3 uGrainChannel, uGrainMean;
uniform vec2 uGrainScale;
varying vec3 vGrainPos;
float grainHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float grainNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(grainHash(i), grainHash(i + vec2(1.0, 0.0)), f.x), mix(grainHash(i + vec2(0.0, 1.0)), grainHash(i + 1.0), f.x), f.y);
}
float grainGreen(vec3 c) { return smoothstep(1.03, 1.2, c.g / max(max(c.r, c.b), 1e-4)); }
// the scan once at its real size and once turned and larger, so no repeat lines up with itself
float grainAt(sampler2D map, vec3 channel, vec2 p) {
  vec2 far = mat2(0.809, 0.588, -0.588, 0.809) * p * 0.31 + 0.37;
  return (dot(texture2D(map, p).rgb, channel) - 0.5) + 0.7 * (dot(texture2D(map, far).rgb, channel) - 0.5);
}
// a colour scan as a factor round 1 over the material's own colour, laid twice like the grain. the gradients are handed in, so a
// pixel that needs no scan can skip it inside a branch
vec3 groundAt(sampler2D map, vec3 mean, vec2 p, vec2 dx, vec2 dy, float metres) {
  mat2 turn = mat2(0.809, 0.588, -0.588, 0.809) * 0.31;
  // where a pixel covers this much ground the small detail has averaged itself away: not worth a picture read
  vec3 near = dot(dx, dx) + dot(dy, dy) < 0.12 ? textureGrad(map, p / metres, dx / metres, dy / metres).rgb : mean;
  vec3 far = textureGrad(map, turn * p / metres + 0.37, turn * dx / metres, turn * dy / metres).rgb;
  vec3 c = 1.0 + 0.8 * (near / mean - 1.0) + 0.6 * (far / mean - 1.0);
  return max(mix(vec3(dot(c, vec3(0.3, 0.6, 0.1))), c, 0.7), 0.3);
}
// slow changes over 5-30 m, worn, drier and greener, drawn in the shapes of the wild grass scan so nothing is round
vec3 groundAge(vec2 p, vec2 dx, vec2 dy, float wear) {
  mat2 turn = mat2(0.454, 0.891, -0.891, 0.454) / 23.0;
  vec3 a = textureGrad(uGrainWild, turn * p, turn * dx, turn * dy).rgb / ${vec3(GROUND.wild.mean)};
  float tone = dot(a, vec3(1.0 / 3.0)) - 1.0 + grainNoise(p * 0.035) - 0.5;
  float dry = clamp(2.0 * (a.r / max(a.g, 0.05) - 1.0), -0.4, 0.8);
  return (1.0 + wear * 0.35 * tone) * (1.0 + wear * dry * vec3(0.55, 0.2, -0.1));
}
// bare earth: ground painted brown, neither grey nor the red of a track
float grainBrown(vec3 c) {
  float warm = c.r / max(c.g, 1e-4);
  return smoothstep(1.02, 1.2, warm) * (1.0 - smoothstep(1.7, 2.0, warm)) * smoothstep(1.35, 1.7, c.g / max(c.b, 1e-4));
}`

// a line this wide (in the same unit as x) every 1, fading to its average before it gets thinner than a pixel
const LINES = /* glsl */ `
float grainLine(float x, float wide) {
  float soft = fwidth(x);
  float d = abs(fract(x + 0.5) - 0.5);
  return mix(1.0 - smoothstep(wide * 0.5, wide * 0.5 + soft + 1e-4, d), wide, smoothstep(0.25, 0.7, soft));
}`

// membrane strips 2.1 m wide, each a little its own tone
const STRIPS = /* glsl */ `
    float strip = grainHash(vec2(floor(across / 2.1), 7.0));
    grainColour *= 1.0 + (strip - 0.5) * 0.14 - 0.14 * (grainLine(across / 2.1, 0.025) - 0.025);
    grainColour *= 0.9 + 0.2 * grainNoise(vGrainPos.xz * vec2(0.11, 0.23));`

// what a big surface is built of, so it never reads as one flat colour. it only tones the paint: light and shade stay the scene's.
// built: pitched roofs are ribbed sheets (ribs run down the slope), flat ones membrane strips, walls plaster with rain streaks.
// slabs and patches: joints and repairs of a yard at ground level
const FINISH = {
  built: /* glsl */ `
vec3 face = normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos)));
float fall = length(face.xz);
if (abs(face.y) > 0.7 && vGrainPos.y > 2.5) {
  vec2 down = fall > 0.035 ? face.xz / fall : vec2(0.0, 1.0);
  float across = dot(vGrainPos.xz, vec2(-down.y, down.x)), along = dot(vGrainPos.xz, down);
  if (fall > 0.035) {
    float sheet = grainHash(vec2(floor(across / 1.0), floor(along / 6.0 + grainHash(vec2(floor(across / 1.0), 3.0)))));
    grainColour *= 1.0 + (sheet - 0.5) * 0.1;
    grainColour *= 1.0 + 0.16 * (grainLine(across / 0.33 - 0.16, 0.18) - 0.18) - 0.26 * (grainLine(across / 0.33 + 0.02, 0.18) - 0.18);
    grainColour *= 1.0 - 0.2 * (grainLine(along / 6.0 + grainHash(vec2(floor(across / 1.0), 3.0)), 0.008) - 0.008);
    grainColour *= 0.93 + 0.14 * grainNoise(vec2(across * 1.4, along * 0.12));
  } else {
${STRIPS}
  }
} else if (abs(face.y) < 0.3) {
  float across = face.x * face.x > face.z * face.z ? vGrainPos.z : vGrainPos.x;
  grainColour *= 0.93 + 0.08 * grainNoise(vec2(across, vGrainPos.y) * 0.45) + 0.06 * grainNoise(vec2(across, vGrainPos.y) * 1.9);
  grainColour *= 1.0 - 0.1 * smoothstep(0.55, 0.9, grainNoise(vec2(across * 2.3, vGrainPos.y * 0.22)));
  grainColour *= 1.0 - 0.16 * (grainLine(across / 4.2, 0.008) - 0.008);
  grainColour *= 1.0 - 0.14 * (1.0 - smoothstep(0.0, 0.9, vGrainPos.y + 0.4 * grainNoise(vec2(across * 0.8, 1.0))));
}`,
  membrane: /* glsl */ `
if (abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))).y) > 0.5) {
    float across = vGrainPos.x + vGrainPos.z * 0.02;
${STRIPS}
}`,
  slabs: /* glsl */ `
if (abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))).y) > 0.95 && vGrainPos.y < 0.8) {
  vec2 slab = vGrainPos.xz / 4.0;
  grainColour *= 0.93 + 0.14 * grainHash(floor(slab));
  grainColour *= 1.0 - 0.22 * (max(grainLine(slab.x, 0.008), grainLine(slab.y, 0.008)) - 0.008);
}`,
  patches: /* glsl */ `
if (abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))).y) > 0.95 && vGrainPos.y < 0.8) {
  // repairs: some rectangles of a shifted brick grid are newer or older tar
  vec2 cell = vGrainPos.xz / vec2(5.5, 3.2);
  cell.x += grainHash(vec2(floor(cell.y), 5.0));
  float laid = grainHash(floor(cell));
  grainColour *= laid > 0.82 ? 0.84 : laid < 0.08 ? 1.12 : 1.0;
  grainColour *= 0.92 + 0.16 * grainNoise(vGrainPos.xz * vec2(0.07, 0.16));
}`,
  '': '',
}

const colour = (land: boolean, finish: keyof typeof FINISH, wear?: number) => /* glsl */ `
vec3 grainN = abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))));
vec2 grainUv = grainN.y > 0.6 ? vGrainPos.xz : grainN.x > grainN.z ? vGrainPos.zy : vGrainPos.xy;
${wear ? /* glsl */ `
vec2 grainDx = dFdx(grainUv), grainDy = dFdy(grainUv);
diffuseColor.rgb *= groundAt(uGrainScan, uGrainMean, grainUv, grainDx, grainDy, uGrainScale.x) * groundAge(grainUv, grainDx, grainDy, ${wear.toFixed(2)});` : /* glsl */ `
float grainTone = grainAt(uGrain, uGrainChannel, grainUv / uGrainScale.x) * uGrainScale.y;
float grainBroad = grainNoise(grainUv * 0.09) * 0.6 + grainNoise(grainUv * 0.31 + 7.0) * 0.4 - 0.5;
vec3 grainColour = vec3(max(0.35, 1.0 + grainTone + grainBroad * 0.12));
${FINISH[finish]}
${land ? 'grainColour = mix(grainColour, vec3(1.0), max(grainGreen(diffuseColor.rgb), grainBrown(diffuseColor.rgb)));' : ''}
diffuseColor.rgb *= grainColour;`}`

// grass wherever the ground is painted green (bright green is mown, dull green grows wild) and earth where it is brown. laid late, so it
// also lands on a colour that another patch gives the ground after ours, like a stadium's own ground in Surroundings
const GRASS_LATE = /* glsl */ `
float grassGreen = grainGreen(diffuseColor.rgb);
float grassBrown = grainBrown(diffuseColor.rgb) * (1.0 - grassGreen);
vec3 grassN = abs(normalize(cross(dFdx(vGrainPos), dFdy(vGrainPos))));
vec2 grassUv = grassN.y > 0.6 ? vGrainPos.xz : grassN.x > grassN.z ? vGrainPos.zy : vGrainPos.xy;
vec2 grassDx = dFdx(grassUv), grassDy = dFdy(grassUv);
if (grassGreen + grassBrown > 0.0) {
  float mown = grassGreen > 0.0 ? smoothstep(0.2, 0.3, diffuseColor.g) : 0.0;
  vec3 scan = vec3(1.0);
  if (grassGreen > 0.0) {
    vec3 lawn = mown > 0.0 ? groundAt(uGrainScan, uGrainMean, grassUv, grassDx, grassDy, ${GROUND.grass.metres.toFixed(1)}) : vec3(1.0);
    vec3 wild = mown < 1.0 ? groundAt(uGrainWild, ${vec3(GROUND.wild.mean)}, grassUv, grassDx, grassDy, ${GROUND.wild.metres.toFixed(1)}) : vec3(1.0);
    scan = mix(vec3(1.0), mix(wild, lawn, mown), grassGreen);
  }
  if (grassBrown > 0.0) scan = mix(scan, groundAt(uGrainSoil, ${vec3(GROUND.earth.mean)}, grassUv, grassDx, grassDy, ${GROUND.earth.metres.toFixed(1)}), grassBrown);
  float wear = mix(mix(${GROUND.wild.wear.toFixed(2)}, ${GROUND.grass.wear.toFixed(2)}, mown), ${GROUND.earth.wear.toFixed(2)}, grassBrown);
  diffuseColor.rgb *= scan * mix(vec3(1.0), groundAge(grassUv, grassDx, grassDy, wear), max(grassGreen, grassBrown));
}`

/**
 * the real grain of a surface over whatever colour its material has, laid out in world metres: spread the result into a lambert or
 * standard material. `land` is asphalt that turns to grass where the colour is green and to earth where it is brown, and `glow` lets the surface shine a little as itself
 */
export function useGrain() {
  const pictures = useTexture([...FILES, ...SCANS], (list) => {
    for (const [i, t] of (list as Texture[]).entries()) {
      t.wrapS = t.wrapT = RepeatWrapping
      t.anisotropy = 8
      if (i >= FILES.length) t.colorSpace = SRGBColorSpace
    }
  })
  return (kind: GrainKind | 'land', glow = false) => {
    const land = kind === 'land'
    const ground = !land && kind in GROUND ? GROUND[kind as keyof typeof GROUND] : undefined
    const flat = GRAIN[land ? 'asphalt' : ground ? 'concrete' : kind as keyof typeof GRAIN]
    const scans = pictures.slice(FILES.length)
    const finish = land || ground ? '' : flat.finish
    return {
      customProgramCacheKey: () => `grain-${land}-${ground?.wear}-${finish}-${glow}`,
      onBeforeCompile: (shader: WebGLProgramParametersWithUniforms) => {
        Object.assign(shader.uniforms, {
          uGrain: { value: pictures[flat.soft] }, uGrainScan: { value: scans[ground?.scan ?? GROUND.grass.scan] }, uGrainWild: { value: scans[GROUND.wild.scan] }, uGrainSoil: { value: scans[GROUND.earth.scan] },
          uGrainMean: { value: ground?.mean ?? GROUND.grass.mean }, uGrainChannel: { value: flat.channel },
          uGrainScale: { value: [ground?.metres ?? flat.metres, flat.amount] },
        })
        shader.vertexShader = `varying vec3 vGrainPos;\n${shader.vertexShader}`
          .replace('#include <project_vertex>', `#include <project_vertex>
vec4 grainPos = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  grainPos = instanceMatrix * grainPos;
#endif
vGrainPos = (modelMatrix * grainPos).xyz;`)
        shader.fragmentShader = `${PARS}${LINES}\n${shader.fragmentShader}`
          .replace('#include <color_fragment>', `#include <color_fragment>${colour(land, finish, ground?.wear)}`)
          .replace('#include <normal_fragment_begin>', `${land ? GRASS_LATE : ''}\n#include <normal_fragment_begin>`)
          .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>${glow ? '\ntotalEmissiveRadiance *= diffuseColor.rgb;' : ''}`)
      },
    }
  }
}
