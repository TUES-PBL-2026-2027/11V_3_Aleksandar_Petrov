import { useMemo } from 'react'
import { BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, SphereGeometry, TubeGeometry, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const GOAL = { width: 7.32, height: 2.44, post: 0.06 }
// box net: flat roof back to DEPTH, then a vertical back wall
const DEPTH = 2.0
const MESH = 0.12
const noRaycast = () => {}

type P = [number, number, number]

/** the four faces of the box net; `aNet` counts mesh cells across each face */
function netGeometry() {
  const pos: number[] = []
  const net: number[] = []
  const hw = GOAL.width / 2
  const H = GOAL.height
  const face = (o: P, u: P, v: P) => {
    const [nu, nv] = [u, v].map((e) => Math.round(Math.hypot(...e) / MESH))
    for (const [s, t] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
      pos.push(...o.map((c, k) => c + u[k] * s + v[k] * t))
      net.push(s * nu, t * nv)
    }
  }
  face([0, H, -hw], [DEPTH, 0, 0], [0, 0, GOAL.width])
  face([DEPTH, 0, -hw], [0, 0, GOAL.width], [0, H, 0])
  for (const z of [-hw, hw]) face([0, 0, z], [DEPTH, 0, 0], [0, H, 0])
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('aNet', new Float32BufferAttribute(net, 2))
  return g
}

// cords drawn in the shader: never thinner than a pixel, and an even veil once the cells are too small to draw
function addCords(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nattribute vec2 aNet;\nvarying vec2 vNet;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvNet = aNet;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vNet;')
    .replace('#include <color_fragment>', `
      #include <color_fragment>
      {
        vec2 pixel = max( fwidth( vNet ), vec2( 1e-4 ) );
        vec2 cord = vec2( ${(0.005 / MESH).toFixed(4)} );
        vec2 half_ = max( cord, pixel * 0.5 );
        vec2 line = ( 1.0 - smoothstep( half_ - pixel * 0.5, half_ + pixel * 0.5, abs( fract( vNet + 0.5 ) - 0.5 ) ) ) * max( cord / half_, vec2( 0.45 ) );
        float far = smoothstep( 0.25, 0.6, max( pixel.x, pixel.y ) );
        diffuseColor.a *= mix( max( line.x, line.y ), 0.24, far );
      }
    `)
}

function frameGeometry() {
  const hw = GOAL.width / 2
  const H = GOAL.height
  const r = GOAL.post
  const tube = (a: P, b: P, radius: number) =>
    new TubeGeometry(new CatmullRomCurve3([new Vector3(...a), new Vector3(...b)]), 8, radius, 12)
  const posts = mergeGeometries([
    tube([0, 0, -hw], [0, H, -hw], r),
    tube([0, 0, hw], [0, H, hw], r),
    tube([0, H, -hw - r], [0, H, hw + r], r),
    // the sleeves and rounded joints where the posts take the crossbar
    ...[-hw, hw].flatMap((z) => [
      tube([0, H - 0.18, z], [0, H, z], r * 1.2),
      tube([0, H, z - Math.sign(z) * 0.18], [0, H, z], r * 1.2),
      tube([0, 0, z], [0, 0.07, z], r * 1.5),
      new SphereGeometry(r * 1.2, 12, 8).translate(0, H, z),
    ]),
  ])
  const t = 0.025
  const back = mergeGeometries([
    ...[-hw, hw].flatMap((z) => [
      tube([0.05, H - 0.04, z], [DEPTH, H - 0.04, z], t),
      tube([DEPTH, 0.02, z], [DEPTH, H - 0.04, z], t),
      tube([0.05, 0.02, z], [DEPTH, 0.02, z], t),
    ]),
    tube([DEPTH, H - 0.04, -hw], [DEPTH, H - 0.04, hw], t),
    tube([DEPTH, 0.02, -hw], [DEPTH, 0.02, hw], t),
    // support joints at the back corners and the pegs holding the bottom bar down
    ...[-hw, hw].flatMap((z) => [H - 0.04, 0.02].map((y) => new SphereGeometry(t * 2, 8, 6).translate(DEPTH, y, z))),
    ...[-0.6, -0.2, 0.2, 0.6].map((k) => tube([DEPTH + 0.05, 0, k * hw], [DEPTH + 0.05, 0.11, k * hw], t * 1.4)),
  ])
  return { posts, back }
}

export function Goal({ x }: { x: number }) {
  const { net, posts, back } = useMemo(() => ({ net: netGeometry(), ...frameGeometry() }), [])
  // built facing +x; the left goal is turned around
  return (
    <group position={[x, 0, 0]} rotation-y={x < 0 ? Math.PI : 0}>
      <mesh geometry={posts} castShadow raycast={noRaycast}>
        <meshStandardMaterial color="#f4f5f6" roughness={0.22} />
      </mesh>
      <mesh geometry={back} raycast={noRaycast}>
        <meshStandardMaterial color="#9aa0a8" roughness={0.6} metalness={0.3} />
      </mesh>
      <mesh geometry={net} raycast={noRaycast}>
        <meshBasicMaterial color="#e8ecf0" transparent opacity={0.8} depthWrite={false} side={2} forceSinglePass onBeforeCompile={addCords} />
      </mesh>
    </group>
  )
}
