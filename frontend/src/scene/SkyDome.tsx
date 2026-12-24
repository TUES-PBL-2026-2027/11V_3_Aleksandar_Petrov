import { useMemo } from 'react'
import { BackSide, Color, DataTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three'
import { COLORS } from '../colors'
import { HORIZON_MAX_DEG, horizons } from '../demo/horizons'
import { currentVenue } from '../venues'

// rotation only: the sky and its mountains stay infinitely far from the camera
const vertexShader = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * position * 2000.0, 1.0);
}
`

const skyShader = /* glsl */ `
uniform vec3 skyZenith;
uniform vec3 skyMid;
uniform vec3 skyPink;
uniform vec3 skyHorizon;
uniform vec3 skyGlow;
varying vec3 vDir;
void main() {
  vec3 dir = normalize(vDir);
  float h = max(dir.y, 0.0);
  // soft late-sunset gradient: deep twilight blue overhead to muted pink and warm peach at the horizon
  vec3 colour = mix(skyHorizon, skyPink, smoothstep(0.0, 0.1, h));
  colour = mix(colour, skyMid, smoothstep(0.07, 0.28, h));
  colour = mix(colour, skyZenith, smoothstep(0.22, 0.72, h));
  // broad afterglow where the sun dropped below the horizon, with no sun disc
  vec2 sunsetDir = normalize(vec2(-0.82, -0.57));
  float toward = max(dot(normalize(dir.xz + vec2(1e-4)), sunsetDir), 0.0);
  float glow = pow(toward, 2.2) * exp(-h / 0.15) * 0.52;
  colour = mix(colour, skyGlow, clamp(glow, 0.0, 0.6));
  gl_FragColor = vec4(colour, 1.0);
}
`

// everything below the skyline. it starts as the far grass on the horizon and turns into mountain as it rises
const landShader = /* glsl */ `
uniform vec3 skyMid;
uniform vec3 skyPink;
uniform vec3 land;
uniform float bearing;
uniform sampler2D nearRidge;
uniform sampler2D farRidge;
varying vec3 vDir;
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
  // a thin mist, so flat country has no hard edge against the sky
  float mist = exp(-max(elevation, 0.0) / 0.55);
  gl_FragColor = vec4(colour, max(max(near, far), mist));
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
  const uniforms = useMemo(() => ({
    skyZenith: { value: new Color(COLORS.skyZenith) },
    skyMid: { value: new Color(COLORS.skyMid) },
    skyPink: { value: new Color(COLORS.skyPink) },
    skyHorizon: { value: new Color(COLORS.skyHorizon) },
    skyGlow: { value: new Color(COLORS.skyGlow) },
  }), [])
  return (
    <mesh frustumCulled={false} raycast={() => {}} renderOrder={-1}>
      <sphereGeometry args={[1, 64, 32]} />
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={skyShader} side={BackSide} depthWrite={false} fog={false} />
    </mesh>
  )
}

export function Mountains() {
  const uniforms = useMemo(() => {
    const { near, far } = horizons[currentVenue!.horizon]
    return {
      skyMid: { value: new Color(COLORS.skyMid) },
      skyPink: { value: new Color(COLORS.skyPink) },
      land: { value: new Color(COLORS.land) },
      bearing: { value: currentVenue!.bearing / 360 },
      nearRidge: { value: ridge(near) },
      farRidge: { value: ridge(far) },
    }
  }, [])
  return (
    <group renderOrder={-1}>
      <mesh frustumCulled={false} raycast={() => {}}>
        <sphereGeometry args={[1, 64, 32]} />
        <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={landShader} side={BackSide} transparent depthWrite={false} fog={false} />
      </mesh>
    </group>
  )
}
