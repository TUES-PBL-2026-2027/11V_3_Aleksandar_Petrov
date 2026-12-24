import { useMemo } from 'react'
import { BufferGeometry, Float32BufferAttribute, Matrix4, Vector3 } from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { COLORS } from '../colors'
import { type Path, band, beamMatrix, boxMatrix, noRaycast } from './band'
import { DUGOUT, DUGOUTS, DUGOUT_ROOF as ROOF, dugoutRoofProfile, FOURTH_OFFICIAL, BENCH_SIDE, apron, koleja, look, nationalStadium } from './layout'
import { Members } from './Members'

const SEAT = { ...DUGOUT.seats, row: 0.8, raise: 0.18 }
const BLUE = { pad: look.club, back: '#18368a' }
const NATIONAL = { pad: "#34383c", back: "#303837" }
const HOME = look.seats ?? (nationalStadium ? NATIONAL : koleja ? { pad: '#e0a512', back: '#1a1c20' } : apron ? BLUE : { pad: COLORS.free, back: '#6f1220' })
const AWAY = look.seats ?? (nationalStadium ? NATIONAL : koleja ? { pad: '#262930', back: '#1a1c20' } : apron ? BLUE : { pad: '#2a3b5a', back: '#1b2740' })

// a unit box with soft edges, so the frame catches a line of light
const FRAME = new RoundedBoxGeometry(1, 1, 1, 1, 0.12)

/** a moulded bucket seat facing +z, its origin on the floor under the middle of the pan */
function bucketGeometry() {
  // [z, y] from the front lip over the pan and up the back
  const profile = [[0.22, 0.42], [0.21, 0.47], [0.13, 0.49], [0.01, 0.47], [-0.1, 0.465], [-0.17, 0.5], [-0.2, 0.59], [-0.205, 0.72], [-0.23, 0.86], [-0.24, 0.96], [-0.245, 0.99]]
  // across the width, 0 to 1, with a sunk seam either side of the middle
  const across = [0, 0.07, 0.17, 0.24, 0.27, 0.3, 0.5, 0.7, 0.73, 0.76, 0.83, 0.93, 1]
  const [cols, rows] = [across.length, profile.length]
  const sheet = (thick: number) => profile.flatMap(([z, y], j) => {
    const [a, b] = [profile[Math.max(0, j - 1)], profile[Math.min(rows - 1, j + 1)]]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    // towards the sitter
    const [nz, ny] = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length]
    const half = j === 0 || j === rows - 1 ? 0.18 : j === 1 || j === rows - 2 ? 0.23 : 0.25
    return across.map((u) => {
      const seam = u === 0.27 || u === 0.73 ? 0.009 : 0
      const lift = 0.065 * Math.abs(2 * u - 1) ** 4 - seam - thick
      return [(u - 0.5) * 2 * half, y + ny * lift, z + nz * lift]
    })
  })
  const [front, back] = [sheet(0), sheet(0.035)]
  const pos: number[] = []
  const index: number[] = []
  const add = (points: number[][]) => {
    const base = pos.length / 3
    pos.push(...points.flat())
    return base
  }
  const [f, b] = [add(front), add(back)]
  for (let j = 0; j < rows - 1; j++) {
    for (let i = 0; i < cols - 1; i++) {
      const k = j * cols + i
      index.push(f + k, f + k + 1, f + k + cols, f + k + 1, f + k + cols + 1, f + k + cols)
      index.push(b + k, b + k + cols, b + k + 1, b + k + 1, b + k + cols, b + k + cols + 1)
    }
  }
  // the rim, with vertices of its own so the edge stays crisp: up the left side, over the top, down the right, back along the lip
  const loop = [
    ...Array.from({ length: rows }, (_, j) => j * cols),
    ...Array.from({ length: cols - 1 }, (_, i) => (rows - 1) * cols + i + 1),
    ...Array.from({ length: rows - 1 }, (_, j) => (rows - 2 - j) * cols + cols - 1),
    ...Array.from({ length: cols - 1 }, (_, i) => cols - 2 - i),
  ]
  const [rf, rb] = [add(loop.map((k) => front[k])), add(loop.map((k) => back[k]))]
  for (let i = 0; i < loop.length - 1; i++) index.push(rf + i, rf + i + 1, rb + i, rf + i + 1, rb + i + 1, rb + i)
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

// the two team shelters and the fourth official's table, built in the tunnel side's frame (x along the wall, z towards the pitch)
function build() {
  const steel: Matrix4[] = []
  const dark: Matrix4[] = []
  const light: Matrix4[] = []
  const pads = [[], []] as Matrix4[][]
  const backs = [[], []] as Matrix4[][]
  const glass: BufferGeometry[] = []
  const officials: Matrix4[] = []
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => boxMatrix(x, y, z, 0, sx, sy, sz)
  const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
  const seat = (into: Matrix4[], x: number, z: number, y: number) => {
    into.push(new Matrix4().makeTranslation(x, y, z))
    steel.push(box(x, y + 0.22, z, 0.08, 0.44, 0.08))
  }

  DUGOUTS.forEach((d, team) => {
    const depth = d.front - d.back
    const [x0, x1] = [d.centre - d.length / 2, d.centre + d.length / 2]
    const curve = dugoutRoofProfile(depth).map(([z, y]) => [d.back + z, y] as const)

    dark.push(box(d.centre, 0.03, d.front - depth / 2, d.length, 0.06, depth))
    if (look.shelter.clear) glass.push(band([0.06, ROOF.back].map((y) => ({ paths: [[[x0, d.back], [x1, d.back]] satisfies Path], y }))))
    else if (!nationalStadium) backs[team].push(box(d.centre, ROOF.back / 2, d.back + 0.03, d.length, ROOF.back, 0.06))
    for (const x of [x0, x1]) steel.push(box(x, ROOF.lip / 2, d.front + ROOF.over - 0.04, 0.06, ROOF.lip, 0.06))
    steel.push(beamMatrix(v(x0, ROOF.lip, d.front + ROOF.over - 0.04), v(x1, ROOF.lip, d.front + ROOF.over - 0.04), 0.05))
    const ribs = Math.max(1, Math.round(d.length / 2))
    for (let k = 0; k <= ribs; k++) {
      const x = x0 + (d.length * k) / ribs
      curve.slice(1).forEach(([z, y], i) => steel.push(beamMatrix(v(x, curve[i][1], curve[i][0]), v(x, y, z), 0.05)))
      // the joint between two polycarbonate sheets, halfway to the next rib
      const seam = x + d.length / ribs / 2
      if (k < ribs) curve.slice(1).forEach(([z, y], i) => steel.push(beamMatrix(v(seam, curve[i][1], curve[i][0]), v(seam, y, z), 0.022, 0.012)))
    }
    glass.push(
      band(curve.map(([z, y]) => ({ paths: [[[x0, z], [x1, z]] satisfies Path], y }))),
      ...[x0, x1].map((x) => band([
        { paths: [curve.map(([z]): Path[number] => [x, z])], y: 0.06 },
        { paths: [curve.map(([z, y]): Path[number] => [x, z, y - 0.06])], y: 0.06 },
      ])),
    )

    // two rows of padded seats, the back row on a riser
    const count = Math.floor((d.length - 0.5) / SEAT.pitch)
    const into = pads[team]
    if (!nationalStadium) dark.push(box(d.centre, 0.06 + SEAT.raise / 2, d.back + 0.5, d.length - 0.1, SEAT.raise, 0.9))
    for (let r = 0; r < SEAT.rows; r++) {
      for (let k = 0; k < count; k++) {
        seat(into, d.centre + (k - (count - 1) / 2) * SEAT.pitch, d.front - 0.45 - r * SEAT.row, 0.06 + (r ? SEAT.raise : 0))
      }
    }
  })

  if (FOURTH_OFFICIAL && BENCH_SIDE) {
    const { x, z, width } = FOURTH_OFFICIAL
    light.push(box(x, 0.75, z, width, 0.04, 0.55))
    for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dark.push(box(x + lx * (width / 2 - 0.05), 0.37, z + lz * 0.22, 0.04, 0.74, 0.04))
    for (const lx of [-0.35, 0.35]) seat(officials, x + lx, z - 0.65, 0.06)
    // the electronic substitution board on its stand at the end of the table
    dark.push(box(x + width / 2 + 0.35, 0.62, z, 0.05, 1.24, 0.05), box(x + width / 2 + 0.35, 1.3, z, 0.7, 0.5, 0.04))
  }
  return { steel, dark, light, pads, officials, backs, glass: glass.length ? mergeGeometries(glass) : null }
}

export function Dugouts() {
  const g = useMemo(build, [])
  const bucket = useMemo(bucketGeometry, [])
  const opaqueShelter = look.shelter.opacity === 1
  if (!BENCH_SIDE) return null
  return (
    <group position={[BENCH_SIDE.p.x, 0, BENCH_SIDE.p.z]} rotation-y={BENCH_SIDE.rot}>
      <Members matrices={g.steel} geometry={FRAME} castShadow receiveShadow>
        <meshStandardMaterial color={look.shelter.frame ?? (nationalStadium ? "#274638" : "#c3cad1")} metalness={0.6} roughness={0.28} />
      </Members>
      <Members matrices={g.dark} castShadow receiveShadow>
        <meshStandardMaterial color="#2a2e34" roughness={0.85} />
      </Members>
      <Members matrices={g.light} castShadow receiveShadow>
        <meshStandardMaterial color="#d9dde2" roughness={0.6} />
      </Members>
      <Members matrices={g.officials} geometry={bucket} castShadow receiveShadow>
        <meshStandardMaterial color="#2a2e34" roughness={0.5} />
      </Members>
      {[HOME, AWAY].map((team, i) => (
        <group key={i}>
          <Members matrices={g.pads[i]} geometry={bucket} castShadow receiveShadow>
            <meshStandardMaterial color={team.pad} roughness={0.42} />
          </Members>
          <Members matrices={g.backs[i]} castShadow receiveShadow>
            <meshStandardMaterial color={team.back} roughness={0.7} />
          </Members>
        </group>
      ))}
      {g.glass && (
        <mesh geometry={g.glass} raycast={noRaycast} castShadow={opaqueShelter} receiveShadow={opaqueShelter}>
          {opaqueShelter
            ? <meshStandardMaterial color={look.shelter.color} roughness={0.55} side={2} />
            : <meshStandardMaterial color={look.shelter.color} roughness={0.25} metalness={0} envMapIntensity={0.25} transparent opacity={look.shelter.opacity} depthWrite={false} side={2} />}
        </mesh>
      )}
    </group>
  )
}
