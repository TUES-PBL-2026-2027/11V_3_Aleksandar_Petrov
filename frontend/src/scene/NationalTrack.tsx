import { useMemo } from 'react'
import { Path as Hole, Shape, ShapeGeometry, type Matrix4, Vector3, type WebGLProgramParametersWithUniforms } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { SLOTS, pathPoint, rowDepth, rowHeight } from '../stadium/geometry'
import { stadium } from '../store'
import { band, beamMatrix, noRaycast, segPaths, whole, type Path } from './band'
import { Members } from './Members'
import { AREA, GRASS_NORMAL_SCALE, SURROUND, useGrass } from './grass'
import { NATIONAL_TRACK, trackCut, trackCutSteps } from './layout'
import { useSurface } from './surfaces'

const { lanes: LANES, width: WIDTH, runoff: RUNOFF } = NATIONAL_TRACK
const PAINT = 0.05
const PAINT_COLOR = '#dedad0'
// the lanes run concentric with the bowl, so the gap to the stands is the same all round
const A = stadium.shape.a
const KERB = stadium.shape.r0 - RUNOFF - LANES * WIDTH
const BEND = 96
const segments = whole(SLOTS.filter((slot) => slot !== 'E' && slot !== 'W'))

// the red end areas start where the goal-end boards stand; the bend angles include the crossing so every surface shares those vertices
const [HX, HZ] = [AREA.x / 2, AREA.z / 2]
const CROSS = Math.acos((HX - A) / KERB)
const sweep = (t0: number, extra: number[]) => [...Array.from({ length: BEND + 1 }, (_, i) => t0 + (Math.PI * i) / BEND), ...extra].sort((a, b) => a - b)
const EAST = sweep(-Math.PI / 2, [-CROSS, CROSS])
const WEST = sweep(Math.PI / 2, [Math.PI - CROSS, Math.PI + CROSS])
const on = (cx: number, r: number, ts: number[]) => ts.map((t) => [cx + r * Math.cos(t), r * Math.sin(t)] as [number, number])
const within = (ts: number[], t0: number, t1: number) => ts.filter((t) => t >= t0 - 1e-9 && t <= t1 + 1e-9)

/** closed oval r metres out from the bend centres: north straight, east bend, south straight, west bend */
function ring(r: number): [number, number][] {
  const points = [...on(A, r, EAST), ...on(-A, r, WEST)]
  return [...points, points[0]]
}

const toShape = <T extends Shape | Hole>(into: T, points: [number, number][]) => {
  points.forEach(([x, z], i) => i ? into.lineTo(x, -z) : into.moveTo(x, -z))
  return into
}
const surface = (outer: [number, number][], hole: [number, number][]) => {
  const shape = toShape(new Shape(), outer)
  shape.holes.push(toShape(new Hole(), hole))
  return new ShapeGeometry(shape, 1).rotateX(-Math.PI / 2)
}

// wear in the running lanes, measured out from the kerb round the straights and both bends
function addLaneWear(shader: WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTrack = position.xz;')
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nvarying vec2 vTrack;')
    .replace('#include <map_fragment>', `
      #include <map_fragment>
      {
        float r = length( vec2( max( abs( vTrack.x ) - ${A.toFixed(3)}, 0.0 ), vTrack.y ) ) - ${KERB.toFixed(3)};
        float lanes = step( 0.0, r ) * step( r, ${(LANES * WIDTH).toFixed(3)} );
        float fade = 1.0 - smoothstep( 0.2, 0.6, fwidth( r ) );
        // the trodden middle of each lane is paler, and the inner lanes are used the most
        float trodden = pow( 0.5 - 0.5 * cos( r * ${((2 * Math.PI) / WIDTH).toFixed(4)} ), 2.0 ) * fade;
        float used = exp( -max( r, 0.0 ) / 4.0 );
        diffuseColor.rgb *= 1.0 + lanes * ( trodden * ( 0.1 + 0.2 * used ) - 0.16 * used );
      }
    `)
}

function build() {
  const { shape } = stadium
  const lines = Array.from({ length: LANES + 1 }, (_, lane) => KERB + lane * WIDTH)
  const markings = band([-1, 1].map((side) => ({ paths: lines.map((r) => ring(r + (side * PAINT) / 2)) as Path[], y: 0.012 })))

  const paint: Matrix4[] = []
  const mark = (x0: number, z0: number, x1: number, z1: number) =>
    paint.push(beamMatrix(new Vector3(x0, 0.014, z0), new Vector3(x1, 0.014, z1), PAINT, 0.004))
  // finish at the end of the north straight; runners go anticlockwise, so the 400 m starts are staggered round the west bend
  mark(-A, -KERB, -A, -KERB - LANES * WIDTH)
  const measured = (lane: number) => KERB + lane * WIDTH + (lane ? 0.2 : 0.3)
  for (let lane = 1; lane < LANES; lane++) {
    const angle = (2 * Math.PI * (measured(lane) - measured(0))) / measured(lane)
    const at = (r: number): [number, number] => [-A - r * Math.sin(angle), -r * Math.cos(angle)]
    const [p, q] = [at(lines[lane]), at(lines[lane + 1])]
    mark(p[0], p[1], q[0], q[1])
  }

  // the outer edge runs under the front wall and round the lowered rows of the cut corner
  const front: [number, number][] = []
  for (const { slot, s0, s1 } of segments) {
    const edge = (a: number, b: number) => segPaths(shape, [{ slot, s0: a, s1: b }], 0.2)[0].map(([x, z]): [number, number] => [x, z])
    if (!trackCut || slot !== trackCut.slot) {
      front.push(...edge(s0, s1))
      continue
    }
    front.push(...edge(s0, trackCut.s0))
    for (const step of trackCutSteps) {
      for (const s of [step.s0, step.s1]) {
        const p = pathPoint(shape, slot, s, rowDepth(trackCut.profile, step.rows))
        front.push([p.x, p.z])
      }
    }
    front.push(...edge(trackCut.s1, s1))
  }

  const notch = trackCut
  const retaining = notch ? trackCutSteps.flatMap(({ s0, s1, rows }) => {
    const d = rowDepth(notch.profile, rows)
    const h = rowHeight(notch.profile, rows)
    const [a, b] = [s0, s1].map((s) => pathPoint(shape, notch.slot, s, d - 0.045))
    const edge = (s: number) => pathPoint(shape, notch.slot, s, rowDepth(notch.profile, rows - 1) - 0.045)
    const beam = (p: typeof a, q: typeof a, height: number) => beamMatrix(
      new Vector3(p.x, height / 2, p.z), new Vector3(q.x, height / 2, q.z), 0.14, height,
    )
    const cheek = rows === 3 ? [beam(pathPoint(shape, notch.slot, s0, -0.02), a, h)] : []
    return [beam(a, b, h), beam(b, edge(s1), h), ...cheek]
  }) : []

  // grass along both straights from the inner kerb up to the pitch's own turf, which it meets edge to edge; the ends behind the goals are red
  const strip = (north: boolean) => {
    const sign = north ? -1 : 1
    const arcs = north
      ? [...on(-A, KERB, within(WEST, Math.PI + CROSS, 1.5 * Math.PI)), ...on(A, KERB, within(EAST, -Math.PI / 2, -CROSS))]
      : [...on(A, KERB, within(EAST, CROSS, Math.PI / 2)), ...on(-A, KERB, within(WEST, Math.PI / 2, Math.PI - CROSS))]
    return toShape(new Shape(), [...arcs, [sign * HX, sign * HZ], [-sign * HX, sign * HZ]])
  }
  const grass = [true, false].map((north) => new ShapeGeometry(strip(north), 1).rotateX(-Math.PI / 2))
  const ends = [
    on(A, KERB, within(EAST, -CROSS, CROSS)),
    on(-A, KERB, within(WEST, Math.PI - CROSS, Math.PI + CROSS)),
  ].map((points) => new ShapeGeometry(toShape(new Shape(), points), 1).rotateX(-Math.PI / 2))
  return {
    infield: mergeGeometries(grass),
    track: mergeGeometries([surface(front, ring(KERB)), ...ends]),
    markings,
    paint,
    retaining,
  }
}

export function NationalTrack() {
  const g = useMemo(build, [])
  const rubber = useSurface('rubber')
  // shape uvs are (x, -z) in metres; shift the tiles so they continue the pitch plane's
  const { normal, addGrassDetail } = useGrass([1, 1], [(AREA.x / 4) % 1, (AREA.z / 4) % 1])
  return (
    <group>
      <mesh geometry={g.infield} receiveShadow raycast={noRaycast}>
        <meshLambertMaterial color={SURROUND} normalMap={normal} onBeforeCompile={addGrassDetail} normalScale={GRASS_NORMAL_SCALE} />
      </mesh>
      <mesh geometry={g.track} receiveShadow raycast={noRaycast}>
        <meshLambertMaterial map={rubber.map} normalMap={rubber.normalMap} normalScale={[0.28, 0.28]} color="#b95a48" onBeforeCompile={addLaneWear} />
      </mesh>
      <mesh geometry={g.markings} raycast={noRaycast}>
        <meshLambertMaterial color={PAINT_COLOR} side={2} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <Members matrices={g.retaining}><meshLambertMaterial color="#e4e4de" /></Members>
      <Members matrices={g.paint}><meshLambertMaterial color={PAINT_COLOR} polygonOffset polygonOffsetFactor={-2} polygonOffsetUnits={-2} /></Members>
    </group>
  )
}
