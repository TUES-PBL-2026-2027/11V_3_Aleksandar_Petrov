import { useEffect, useMemo } from 'react'
import { AdditiveBlending, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, Vector3, type Matrix4 } from 'three'
import { COLORS } from '../colors'
import { noRaycast } from './band'
import { Members } from './Members'
import { desktop } from './quality'

// vertical light each lamp gives the centre spot: key, diagonally opposite, two side fills
const CENTRE = [1.29, 1, 0.62, 0.85]
const DECAY = 0.12
// lamps higher than this stand on masts, lower ones hang under a roof
const MAST_FROM = 30

export function FloodRig({ positions }: { positions: readonly (readonly [number, number, number])[] }) {
  return <>
    {positions.map(([x, y, z], k) => {
      const mast = y > MAST_FROM
      const d = Math.hypot(x, y, z)
      const size = k ? 1024 : desktop ? 2048 : 1536
      return <spotLight
        key={k}
        position={[x, y, z]}
        color={COLORS.flood}
        // undoes three's distance falloff and the slant at the centre
        intensity={(CENTRE[k] * d ** DECAY * d) / y}
        decay={DECAY}
        angle={mast ? 0.89 : 1.22}
        penumbra={0.85}
        castShadow={k === 0 || (desktop && k === 1)}
        shadow-mapSize={[size, size]}
        shadow-bias={-0.00015}
        shadow-normalBias={0.03}
        shadow-radius={1.6}
        shadow-camera-near={mast ? 15 : 8}
        shadow-camera-far={250}
      />
    })}
  </>
}

/** lenses closer than the gap belong to one bank: a mast head, or one roof fixture */
function banks(matrices: Matrix4[], gap: number) {
  const points = matrices.map((m) => new Vector3().setFromMatrixPosition(m))
  const parent = points.map((_, i) => i)
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])))
  const cells = new Map<string, number[]>()
  const gapSquared = gap * gap
  points.forEach((p, i) => {
    const x = Math.floor(p.x / gap)
    const z = Math.floor(p.z / gap)
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        const neighbours = cells.get(`${x + dx},${z + dz}`)
        if (!neighbours) continue
        for (const j of neighbours) {
          if (p.distanceToSquared(points[j]) < gapSquared) parent[find(j)] = find(i)
        }
      }
    }
    const key = `${x},${z}`
    const cell = cells.get(key)
    if (cell) cell.push(i)
    else cells.set(key, [i])
  })
  const groups = new Map<number, number[]>()
  points.forEach((_, i) => {
    const root = find(i)
    const group = groups.get(root)
    if (group) group.push(i)
    else groups.set(root, [i])
  })
  return [...groups.values()].map((ids) => {
    const centre = ids.reduce((sum, i) => sum.add(points[i]), new Vector3()).divideScalar(ids.length)
    const facing = new Vector3().setFromMatrixColumn(matrices[ids[0]], 2).normalize()
    // a lens matrix may point either way along its axis; lamps always face the pitch
    if (facing.x * centre.x + facing.z * centre.z > 0) facing.negate()
    const side = new Vector3(facing.z, 0, -facing.x).normalize()
    const across = ids.map((i) => side.dot(points[i]))
    return { centre, facing, width: Math.max(...across) - Math.min(...across) + 0.6 }
  })
}

const vertexShader = /* glsl */ `
attribute vec3 aCentre;
attribute vec3 aFacing;
attribute float aWidth;
uniform float uMast;
varying vec2 vAt;
varying vec3 vBox;
varying float vWidth;
varying float vGain;
varying float vWash;
void main() {
  vec4 c = modelViewMatrix * vec4(aCentre, 1.0);
  float dist = max(length(c.xyz), 0.001);
  vec3 eye = -c.xyz / dist;
  vec3 face = normalize(mat3(modelViewMatrix) * aFacing);
  float front = smoothstep(-0.25, 0.45, dot(face, eye));
  vWidth = aWidth;
  vWash = position.z;
  if (vWash > 0.5) {
    vec3 dir = normalize(mat3(modelViewMatrix) * -aCentre);
    vec2 projected = (dir.xy * -c.z + c.xy * dir.z) / dist;
    vec2 side = vec2(-projected.y, projected.x) / max(length(projected), 0.00001);
    float reach = uMast > 0.5 ? 26.0 : 20.0;
    float startWidth = max(aWidth * 0.46, 1.1);
    float halfWidth = mix(startWidth, startWidth + 4.5, position.y);
    vec3 p = c.xyz + dir * (0.4 + reach * position.y) + vec3(side * (position.x * halfWidth), 0.0);
    vAt = position.xy;
    vBox = vec3(1.0);
    vGain = mix(0.5, 1.0, front) * smoothstep(13.0, 40.0, dist) * smoothstep(0.05, 0.5, length(projected));
    gl_Position = projectionMatrix * vec4(p, 1.0);
    return;
  }
  // smaller up close, so a near lamp never fills the screen
  float k = clamp(dist / 110.0, 0.4, 1.0);
  vBox = uMast > 0.5 ? vec3(16.0, 16.0, 16.0) : vec3(max(aWidth * 0.8, 3.0), 3.8, 6.5);
  vAt = vec2(position.x * vBox.x, position.y * (position.y > 0.0 ? vBox.y : vBox.z));
  vGain = mix(uMast > 0.5 ? 0.38 : 0.46, 1.0, front);
  // from behind, keep the glow in front of the lens so the housing stays dark in silhouette while light spills past the rim
  vec3 anchor = c.xyz + face * ((uMast > 0.5 ? 1.2 : 0.55) * (1.0 - front));
  vec3 p = anchor + vec3(vAt * k, 0.0);
  // from the front, pull towards the eye so the housing never clips the glow; same size on screen
  p *= 1.0 - min((uMast > 0.5 ? 3.0 : 1.4) * front, dist * 0.5) / dist;
  gl_Position = projectionMatrix * vec4(p, 1.0);
}
`

const fragmentShader = /* glsl */ `
uniform float uMast;
varying vec2 vAt;
varying vec3 vBox;
varying float vWidth;
varying float vGain;
varying float vWash;
float lobe(vec2 p, vec2 s) { vec2 q = p / s; return exp(-dot(q, q)); }
void main() {
  if (vWash > 0.5) {
    float side = max(1.0 - vAt.x * vAt.x, 0.0);
    float reach = 1.0 - vAt.y;
    float wash = (uMast > 0.5 ? 0.058 : 0.038) * smoothstep(0.0, 0.12, vAt.y) * reach * reach;
    gl_FragColor = vec4(vec3(0.60, 0.76, 1.0) * (vGain * side * side * wash), 1.0);
    return;
  }
  vec2 edge = vec2(vAt.x / vBox.x, vAt.y / (vAt.y > 0.0 ? vBox.y : vBox.z));
  vec2 fall = max(1.0 - edge * edge, 0.0);
  vec3 light;
  if (uMast > 0.5) {
    float core = max(vWidth * 0.42, 1.9);
    light = vec3(0.9, 0.95, 1.0) * (4.5 * lobe(vAt, vec2(core, core * 0.85)) + 0.3 * lobe(vAt, vec2(core * 2.0)))
      + vec3(0.55, 0.7, 1.0) * 0.05 * lobe(vAt, vec2(9.5));
  } else {
    light = vec3(0.9, 0.95, 1.0) * (3.0 * lobe(vAt, vec2(vWidth * 0.33, 0.48)) + 0.19 * lobe(vAt, vec2(vWidth * 0.48, 1.4)));
  }
  gl_FragColor = vec4(light * vGain * fall.x * fall.x * fall.y * fall.y, 1.0);
}
`

/** the lenses of a venue's floodlights plus the glow round each bank of them */
export function LampBank({ matrices, mast = false, tube }: { matrices: Matrix4[]; mast?: boolean; tube?: boolean }) {
  const geometry = useMemo(() => {
    const list = banks(matrices, mast ? 3 : 1.2)
    const g = new InstancedBufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([
      -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0,
      -1, 0, 1, 1, 0, 1, 1, 1, 1, -1, 1, 1,
    ], 3))
    g.setIndex([0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6])
    g.setAttribute('aCentre', new InstancedBufferAttribute(new Float32Array(list.flatMap((b) => b.centre.toArray())), 3))
    g.setAttribute('aFacing', new InstancedBufferAttribute(new Float32Array(list.flatMap((b) => b.facing.toArray())), 3))
    g.setAttribute('aWidth', new InstancedBufferAttribute(new Float32Array(list.map((b) => b.width)), 1))
    g.instanceCount = list.length
    return g
  }, [matrices, mast])
  useEffect(() => () => geometry.dispose(), [geometry])
  const uniforms = useMemo(() => ({ uMast: { value: mast ? 1 : 0 } }), [mast])
  return <>
    <Members matrices={matrices} tube={tube}><meshBasicMaterial color={[9, 10, 12]} fog={false} /></Members>
    {/* the quads only get their size in the shader, so the geometry has no bounds to cull by */}
    <mesh geometry={geometry} raycast={noRaycast} frustumCulled={false}>
      <shaderMaterial uniforms={uniforms} vertexShader={vertexShader} fragmentShader={fragmentShader} blending={AdditiveBlending} transparent depthWrite={false} />
    </mesh>
  </>
}
