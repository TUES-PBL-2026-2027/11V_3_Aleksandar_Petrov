import { useMemo } from 'react'
import { BackSide, Color, DataTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'
import { COLORS } from '../colors'
import { HORIZON_MAX_DEG, horizons } from '../demo/horizons'
import { stadium } from '../store'
import { currentVenue } from '../venues'
import { SKY } from './evening'
import { horizonBytes } from './ridge'
import { COVER, useWorld } from './worldData'

// rotation only: the sky and its mountains stay infinitely far from the camera
const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 2000.0, 1.0);
}
`

const skyShader = /* glsl */ `
varying vec3 vDir;
${SKY}
void main() { gl_FragColor = vec4(skyAt(normalize(vDir)), 1.0); }
`

// everything below the skyline. it starts as the far grass on the horizon and turns into mountain as it rises
const landShader = /* glsl */ `
uniform vec3 skyMid;
uniform vec3 skyPink;
uniform vec3 land;
uniform float bearing;
uniform sampler2D nearRidge;
uniform sampler2D farRidge;
uniform sampler2D sea;
varying vec3 vDir;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float under(float elevation, float top, float soft) { return 1.0 - smoothstep(top - soft, top + soft, elevation); }
void main() {
  vec3 dir = normalize(vDir);
  float elevation = degrees(asin(dir.y));
  vec2 at = vec2(bearing + atan(dir.z, dir.x) / ${(2 * Math.PI).toFixed(5)}, 0.5);
  float soft = max(fwidth(elevation), 0.03);
  float far = under(elevation, texture2D(farRidge, at).r * ${HORIZON_MAX_DEG.toFixed(1)}, soft);
  float near = under(elevation, texture2D(nearRidge, at).r * ${HORIZON_MAX_DEG.toFixed(1)}, soft);
  float rise = smoothstep(0.0, 2.5, elevation);
  vec3 haze = mix(skyMid, skyPink, 0.25);
  vec3 colour = mix(mix(land, haze * 0.44, rise), mix(land, haze * 0.28, rise), near);
  // the last kilometres of a plain pale out towards the horizon, and mist lies at the foot of the mountains
  colour = mix(colour, mix(skyMid, skyPink, 0.65) * 0.78, 0.75 * exp(-abs(elevation) / (elevation < 0.0 ? 5.0 : 0.9)));
  // woods and fields lie across a plain in thin strips, thinner towards the horizon
  if (elevation < 0.0) {
    vec2 strip = vec2(atan(dir.z, dir.x) * 40.0, log(0.3 - elevation) * 14.0);
    float woods = vnoise(strip) * 0.6 + vnoise(strip * vec2(3.1, 2.3)) * 0.4;
    colour *= 1.0 - 0.1 * (1.0 - texture2D(sea, vec2(at.x - bearing, 0.5)).r) * smoothstep(0.3, 0.75, woods) * smoothstep(0.0, 1.2, -elevation);
  }
  // a thin mist, so flat country has no hard edge against the sky
  float mist = exp(-max(elevation, 0.0) / 0.55);
  gl_FragColor = vec4(colour, max(max(near, far), mist));
}
`

const ridge = (skyline: string) => ring(horizonBytes(skyline))

/** one value for every direction */
function ring(heights: Uint8Array<ArrayBuffer>) {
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

/** how much of the land's edge is water, all the way round */
function shore(cover: Uint8Array) {
  const share = Uint8Array.from({ length: 128 }, (_, k) => {
    const turn = (k + 0.5) / 128 * 2 * Math.PI
    const cell = (v: number) => Math.floor((v / COVER.reach + 1) / 2 * COVER.size)
    const out = Array.from({ length: 12 }, (_, i) => 1800 + i * 95)
    return 255 * out.filter((r) => cover[cell(r * Math.sin(turn)) * COVER.size + cell(r * Math.cos(turn))] === 6).length / out.length
  })
  return ring(share)
}

export function Mountains() {
  const { cover } = useWorld(stadium.id)
  const uniforms = useMemo(() => {
    const { near, far } = horizons[currentVenue!.horizon]
    return {
      skyMid: { value: new Color(COLORS.skyMid) },
      skyPink: { value: new Color(COLORS.skyPink) },
      land: { value: new Color(COLORS.land) },
      bearing: { value: currentVenue!.bearing / 360 },
      nearRidge: { value: ridge(near) },
      farRidge: { value: ridge(far) },
      sea: { value: shore(cover) },
    }
  }, [cover])
  return (
    <group renderOrder={-1}>
      <mesh frustumCulled={false} raycast={() => {}}>
        <sphereGeometry args={[1, 64, 32]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={landShader} side={BackSide} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  )
}
