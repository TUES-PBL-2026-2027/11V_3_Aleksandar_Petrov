import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { DataTexture, LinearFilter, RedFormat, ShaderMaterial, UniformsLib, UniformsUtils } from 'three'
import { FAR_WATER, SKY } from './evening'
import { useSurfaces, type Surface } from './worldSurface'
import { waterGeometry } from './worldWaterShapes'
import { COVER, type World } from './worldData'

/** the muddy edge of the land, under and round the water */
const BANK: Surface[] = [{
  name: 'bank', color: '#4d4536', grain: 'earth', soft: true,
  paint: 'diffuseColor.a = 1.0 - smoothstep(0.35, 1.0, abs(vRoad.x) / max(vRoad.z, 0.1) + (roadNoise(vGrainPos.xz * 0.35) - 0.5) * 0.6);',
}]

const vertex = /* glsl */ `
attribute vec3 road;
varying vec3 vWorld;
varying float vOpen;
#include <common>
#include <fog_pars_vertex>
void main() {
  vOpen = road.z;
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  vec4 mvPosition = viewMatrix * vec4(vWorld, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`

const fragment = /* glsl */ `
uniform sampler2D uOpen;
uniform float uTime;
varying vec3 vWorld;
varying float vOpen;
#include <common>
#include <fog_pars_fragment>
${SKY}
${FAR_WATER}
float wave(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
  return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
}
// the slope of one set of ripples, gone before it gets finer than the pixels
vec2 ripple(vec2 p, float size, vec2 drift) {
  vec2 at = p / size + drift * uTime / size;
  float here = wave(at);
  float fine = 1.0 - smoothstep(0.25, 0.9, length(fwidth(at)));
  return vec2(wave(at + vec2(0.15, 0.0)) - here, wave(at + vec2(0.0, 0.15)) - here) / 0.15 * fine;
}
void main() {
  float shore = 1.0;
  if (vOpen > 0.5) {
    float level = texture2D(uOpen, vWorld.xz / ${(2 * COVER.reach).toFixed(1)} + 0.5).r + (wave(vWorld.xz * 0.06) - 0.5) * 0.18;
    if (level < 0.5) discard;
    shore = smoothstep(0.5, 0.62, level);
  }
  vec2 p = vWorld.xz;
  // gusts: some stretches lie smooth, others are ruffled
  float wind = 0.35 + 0.9 * wave(p * 0.018 + vec2(uTime * 0.01, 0.0));
  vec2 slope = (ripple(p, 0.9, vec2(0.25, 0.1)) * 0.05 + ripple(p.yx * vec2(1.0, 1.7), 3.3, vec2(-0.2, 0.35)) * 0.07 + ripple(p, 14.0, vec2(0.5, -0.3)) * 0.035) * wind;
  float distant = smoothstep(200.0, 1100.0, length(cameraPosition - vWorld));
  slope *= 1.0 - distant;
  vec3 normal = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 eye = normalize(cameraPosition - vWorld);
  vec3 ray = reflect(-eye, normal);
  // trees and banks stand where a narrow water would mirror the glow on the horizon, so it gives back the sky above them
  float narrow = 1.0 - step(0.5, vOpen);
  ray.y = abs(ray.y) + 0.2 * narrow;
  ray = normalize(mix(normalize(ray), farRay(-eye), distant));
  float mirror = 0.04 + (0.82 - 0.3 * narrow) * pow(1.0 - clamp(dot(eye, normal), 0.0, 1.0), 4.0);
  // silt and weed seen from above, the sky at a slant
  vec3 deep = vec3(0.016, 0.028, 0.027) * (0.8 + 0.4 * wave(p * 0.05));
  vec3 colour = mix(deep, mix(skyAt(ray), farWater(skyAt(ray)), distant) * 0.82, mirror);
  gl_FragColor = vec4(mix(vec3(0.075, 0.062, 0.042), colour, shore), 1.0);
  #include <fog_fragment>
}`

export function WorldWater({ world }: { world: World }) {
  const [bank] = useSurfaces(world, BANK, 0)
  const { water, banks, open } = waterGeometry(world)
  const material = useMemo(() => {
    const mask = new DataTexture(open, COVER.size, COVER.size, RedFormat)
    mask.magFilter = mask.minFilter = LinearFilter
    mask.needsUpdate = true
    return new ShaderMaterial({
      uniforms: { ...UniformsUtils.clone(UniformsLib.fog), uOpen: { value: mask }, uTime: { value: 0 } },
      vertexShader: vertex, fragmentShader: fragment, fog: true, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6,
    })
  }, [open])
  const ref = useRef<ShaderMaterial>(null)
  // moves with whatever is being drawn anyway, and asks for no frames of its own
  useFrame(({ clock }) => { if (ref.current) ref.current.uniforms.uTime.value = clock.elapsedTime })
  return <>
    <mesh geometry={water} raycast={() => {}}><primitive ref={ref} object={material} attach="material" /></mesh>
    <mesh geometry={banks} material={bank} renderOrder={-9} raycast={() => {}} />
  </>
}
