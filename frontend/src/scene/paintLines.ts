import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import { BufferAttribute, type BufferGeometry, Vector2, type WebGLProgramParametersWithUniforms } from 'three'
import { band } from './band'

// a line never gets thinner than this many pixels, or it breaks into dashes from far away
const MIN_HALF_PX = 0.85
/** quads narrower than this are lines, anything wider is a painted area */
const LINE = 0.4

type P = [number, number]

/** a painted line from a to b at height y */
export function stripe([ax, az]: P, [bx, bz]: P, width: number, y: number) {
  const k = width / 2 / Math.hypot(bx - ax, bz - az)
  const [nx, nz] = [-(bz - az) * k, (bx - ax) * k]
  return band([-1, 1].map((side) => ({ paths: [[[ax + side * nx, az + side * nz], [bx + side * nx, bz + side * nz]]], y })))
}

/** how far past the middle of a bend a straight lane line at radius r comes clear of the outermost lane of that bend */
export const clearOfBend = (r: number, outer: number) => Math.sqrt(Math.max(0, outer ** 2 - r ** 2))

/** moves the corners of every narrow quad onto its centre line and keeps the way back in `aSide`, for the shader below */
export function centred(geometry: BufferGeometry) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry
  const at = g.getAttribute('position')
  const side = new Float32Array(at.count * 2)
  const pos = new Float32Array(at.array)
  const same = (i: number, j: number) => at.getX(i) === at.getX(j) && at.getY(i) === at.getY(j) && at.getZ(i) === at.getZ(j)
  const gap = (i: number, j: number) => Math.hypot(at.getX(i) - at.getX(j), at.getY(i) - at.getY(j), at.getZ(i) - at.getZ(j))
  for (let t = 0; t + 5 < at.count;) {
    const [one, two] = [[t, t + 1, t + 2], [t + 3, t + 4, t + 5]]
    const lone = one.filter((i) => !two.some((j) => same(i, j)))
    const other = two.filter((j) => !one.some((i) => same(i, j)))
    if (lone.length !== 1 || other.length !== 1) {
      t += 3
      continue
    }
    const [p, q] = [lone[0], other[0]]
    const [d, e] = one.filter((i) => i !== p)
    const pairs = gap(p, d) < gap(p, e) ? [[p, d], [q, e]] : [[p, e], [q, d]]
    const [w0, w1] = pairs.map(([i, j]) => gap(i, j))
    // a line has two ends of one width; two slices of a circle or a lawn do not
    if (Math.max(w0, w1) < LINE && Math.abs(w0 - w1) < 0.02) {
      for (const v of [...one, ...two]) {
        const [i, j] = pairs.find((pair) => pair.some((k) => same(k, v)))!
        const far = same(i, v) ? j : i
        const half = [at.getX(v) - at.getX(far), at.getZ(v) - at.getZ(far)].map((c) => c / 2)
        side.set(half, v * 2)
        pos[v * 3] -= half[0]
        pos[v * 3 + 2] -= half[1]
      }
    }
    t += 6
  }
  const out = g.clone()
  out.setAttribute('position', new BufferAttribute(pos, 3))
  out.setAttribute('aSide', new BufferAttribute(side, 2))
  return out
}

/** the size of the picture in pixels, as a shader uniform */
export function useResolution() {
  const res = useMemo(() => ({ value: new Vector2(1440, 900) }), [])
  useFrame(({ size, viewport }) => {
    res.value.set(size.width * viewport.dpr, size.height * viewport.dpr)
  })
  return res
}

/** `position` is a point on the centre line and `aSide` the offset to the corner, moved out in screen space so the line keeps its least width */
export function widenLines(shader: WebGLProgramParametersWithUniforms, res: { value: Vector2 }) {
  shader.uniforms.uRes = res
  shader.vertexShader = shader.vertexShader
    .replace('void main() {', 'attribute vec2 aSide;\nuniform vec2 uRes;\nvarying float vThin;\nvoid main() {\nvThin = 1.0;')
    .replace('#include <project_vertex>', `
      #include <project_vertex>
      {
        vec4 edge = projectionMatrix * modelViewMatrix * vec4( position + vec3( aSide.x, 0.0, aSide.y ), 1.0 );
        if ( aSide != vec2( 0.0 ) && gl_Position.w > 0.05 && edge.w > 0.05 ) {
          vec2 d = ( edge.xy / edge.w - gl_Position.xy / gl_Position.w ) * 0.5 * uRes;
          float px = length( d );
          if ( px >= ${MIN_HALF_PX.toFixed(2)} ) gl_Position = edge;
          else if ( px > 0.0 ) {
            vThin = px / ${MIN_HALF_PX.toFixed(2)};
            // put the corner where the ground is under the wanted screen position, so it keeps the ground's depth
            vec2 ndc = gl_Position.xy / gl_Position.w + d / px * ${MIN_HALF_PX.toFixed(2)} * 2.0 / uRes;
            vec3 ray = vec3( ndc.x / projectionMatrix[0][0], ndc.y / projectionMatrix[1][1], -1.0 );
            vec3 up = normalize( mat3( modelViewMatrix ) * vec3( 0.0, 1.0, 0.0 ) );
            float den = dot( up, ray );
            float t = dot( up, mvPosition.xyz ) / den;
            if ( abs( den ) > 0.00001 && t > 0.0 ) gl_Position = projectionMatrix * vec4( ray * t, 1.0 );
          }
        } else gl_Position = edge;
      }`)
}
