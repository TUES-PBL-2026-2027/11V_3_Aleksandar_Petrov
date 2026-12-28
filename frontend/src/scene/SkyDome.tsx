import { useMemo } from 'react'
import { BackSide, DataTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'
import { HORIZON_MAX_DEG, horizons } from '../demo/horizons'
import { currentVenue } from '../venues'
import { AIR } from './air'
import { SKY } from './evening'

// rotation only: the sky and its mountains stay infinitely far from the camera, behind all of the real land
const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 25000.0, 1.0);
}
`

const skyShader = /* glsl */ `
varying vec3 vDir;
${SKY}
void main() { gl_FragColor = vec4(skyAt(normalize(vDir)), 1.0); }
`

// the mountains past the modelled country. everything nearer is real land in front of them
const landShader = /* glsl */ `
uniform float bearing;
uniform sampler2D farRidge;
varying vec3 vDir;
${AIR}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec3 dir = normalize(vDir);
  float elevation = degrees(asin(dir.y));
  float turn = atan(dir.z, dir.x) / ${(2 * Math.PI).toFixed(5)};
  float top = texture2D(farRidge, vec2(bearing + turn, 0.5)).r * ${HORIZON_MAX_DEG.toFixed(1)};
  float soft = max(fwidth(elevation), 0.03);
  // ridges and gullies, and the haze is deepest in the valley
  vec2 fold = vec2(turn * 230.0 + elevation * 0.35, elevation * 1.1);
  vec3 rock = vec3(0.030, 0.036, 0.062) * (0.6 + 0.6 * vnoise(fold) + 0.4 * vnoise(fold * 2.7));
  vec3 colour = mix(airColour(dir), rock, 0.12 + 0.36 * smoothstep(-0.2, 1.2, elevation / max(top, 0.6)));
  // the haze thins out upwards, so flat country has no hard edge against the sky
  gl_FragColor = vec4(colour, max(1.0 - smoothstep(top - soft, top + soft, elevation), exp(-max(elevation, 0.0) / 1.1)));
}
`

function ridge(skyline: string) {
  const heights = Uint8Array.from(atob(skyline), (c) => c.charCodeAt(0))
  const texture = new DataTexture(heights, heights.length, 1, RedFormat)
  texture.wrapS = RepeatWrapping
  texture.minFilter = texture.magFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}

export function Sky() {
  return (
    <mesh frustumCulled={false} raycast={() => {}} renderOrder={-1}>
      <sphereGeometry args={[1, 64, 32]} />
      <shaderMaterial vertexShader={vertexShader} fragmentShader={skyShader} side={BackSide} depthWrite={false} fog={false} />
    </mesh>
  )
}

export function Mountains() {
  const uniforms = useMemo(() => ({
    bearing: { value: currentVenue!.bearing / 360 },
    farRidge: { value: ridge(horizons[currentVenue!.horizon].far) },
  }), [])
  return (
    <group renderOrder={-1}>
      <mesh frustumCulled={false} raycast={() => {}}>
        <sphereGeometry args={[1, 64, 32]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={landShader} side={BackSide} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  )
}
