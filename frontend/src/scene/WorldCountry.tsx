import { useMemo } from 'react'
import { BufferAttribute, BufferGeometry, ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshLambertMaterial, RGBAFormat, type WebGLProgramParametersWithUniforms } from 'three'
import { FAR_WATER, SKY } from './evening'
import { COUNTRY, COVER, once, type World } from './worldData'

const AROUND = 640
const OUT = 56

/** loops round the modelled square, wider and wider: the first one lies tucked under its edge */
const countryGeometry = once(({ axis, ground }: World) => {
  const edge = axis[axis.length - 1]
  const at = new Float32Array(AROUND * OUT * 3)
  for (let j = 0; j < OUT; j++) {
    const half = j === 0 ? edge * 0.985 : edge * (COUNTRY / edge) ** ((j - 1) / (OUT - 2))
    for (let i = 0; i < AROUND; i++) {
      const side = Math.floor(i / AROUND * 4)
      const t = (i / AROUND * 4 - side) * 2 - 1
      const [x, z] = [[t, -1], [1, t], [-t, 1], [-1, -t]][side]
      at.set([x * half, ground(x * half, z * half) - (j === 0 ? 6 : 0), z * half], (j * AROUND + i) * 3)
    }
  }
  const index: number[] = []
  for (let j = 0; j < OUT - 1; j++) for (let i = 0; i < AROUND; i++) {
    const a = j * AROUND + i
    const b = j * AROUND + (i + 1) % AROUND
    index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(at, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
})

/** wood, town, water and field, one in each channel. grass is what is left */
const kindsTexture = once(({ country }: World) => {
  const texture = new DataTexture(Uint8Array.from({ length: country.length * 4 }, (_, i) => country[i >> 2] === [1, 4, 6, 3][i & 3] ? 255 : 0), COVER.size, COVER.size, RGBAFormat)
  texture.wrapS = texture.wrapT = ClampToEdgeWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
})

const pars = /* glsl */ `
varying vec2 vLand;
uniform sampler2D uKinds;
${SKY}
${FAR_WATER}
float landHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float landNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(landHash(i), landHash(i + vec2(1.0, 0.0)), f.x), mix(landHash(i + vec2(0.0, 1.0)), landHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// gone before it gets finer than the pixels. the far side of a pixel is long but thin, so the eye still sees across it
float landPatch(vec2 p, float metres, float pixel) { return mix(landNoise(p / metres), 0.5, smoothstep(0.35, 1.6, pixel / metres)); }
`
const paint = /* glsl */ `
vec2 land = vLand;
float pixel = sqrt(length(dFdx(land)) * length(dFdy(land)));
// a cell is 130 m wide: its edges wander, or towns and woods would end in stairs
vec2 wander = vec2(landNoise(land / 90.0), landNoise(land / 90.0 + 31.7)) - 0.5;
vec4 kinds = texture2D(uKinds, (land + wander * 150.0) / ${(2 * COUNTRY).toFixed(1)} + 0.5);
float broad = landPatch(land, 420.0, pixel);
// fields in long strips, each village its own way round
float way = floor(landNoise(land / 1500.0) * 5.0) * 0.6;
vec2 strip = mat2(cos(way), sin(way), -sin(way), cos(way)) * land / vec2(330.0, 120.0);
float crop = mix(landHash(floor(strip)), 0.5, smoothstep(0.4, 1.4, pixel / 120.0));
vec3 field = mix(mix(vec3(0.115, 0.135, 0.045), vec3(0.30, 0.235, 0.105), smoothstep(0.25, 0.6, crop)), vec3(0.15, 0.10, 0.062), smoothstep(0.68, 0.9, crop));
vec3 grass = mix(vec3(0.10, 0.135, 0.05), vec3(0.19, 0.18, 0.085), broad);
// scrub and lines of trees run through open country
float scrub = smoothstep(0.62, 0.8, landPatch(land * vec2(1.0, 1.4), 75.0, pixel));
grass = mix(grass, vec3(0.045, 0.065, 0.028), scrub * 0.8);
vec3 wood = vec3(0.052, 0.074, 0.031) * (0.55 + 0.9 * landPatch(land, 26.0, pixel)) * (0.75 + 0.5 * broad);
// roofs and pale walls among yards and trees
float block = landPatch(land, 34.0, pixel);
vec3 roofs = mix(vec3(0.36, 0.17, 0.115), vec3(0.42, 0.39, 0.36), smoothstep(0.3, 0.7, landPatch(land + 500.0, 210.0, pixel)));
vec3 town = mix(vec3(0.085, 0.095, 0.06), roofs, smoothstep(0.36, 0.66, block));
float rest = max(0.0, 1.0 - kinds.r - kinds.g - kinds.b - kinds.a);
diffuseColor.rgb = wood * kinds.r + town * kinds.g + field * kinds.a + grass * rest;
float wet = smoothstep(0.4, 0.6, kinds.b);
diffuseColor.rgb *= 1.0 - wet;
`

/** the real country from the last modelled ground to 17 km out */
export function WorldCountry({ world }: { world: World }) {
  const material = useMemo(() => {
    const material = new MeshLambertMaterial()
    material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      shader.uniforms.uKinds = { value: kindsTexture(world) }
      shader.vertexShader = `varying vec2 vLand;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position.xz;')}`
      shader.fragmentShader = `#undef USE_SHADOWMAP\n${shader.fragmentShader}`
        .replace('#include <common>', `#include <common>\n${pars}`)
        .replace('#include <color_fragment>', paint)
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += wet * farWater(skyAt(farRay(normalize(vAir)))) * 0.6;')
    }
    return material
  }, [world])
  return <mesh geometry={countryGeometry(world)} material={material} userData={{ shadowless: true }} raycast={() => {}} />
}
