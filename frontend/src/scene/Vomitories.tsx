import { useMemo } from 'react'
import { BufferGeometry, CanvasTexture, Float32BufferAttribute, Matrix4, SRGBColorSpace, Vector3 } from 'three'
import { VOMITORY, VOMITORY_TOP, pathPoint, rowDepth, rowHeight, vomitoryRow } from '../stadium/geometry'
import { stadium } from '../store'
import { koleja, look, nationalStadium } from './layout'
import { beamMatrix, noRaycast } from './band'
import { useConcrete } from './concrete'
import { concreteLight } from './extrude'
import { Members } from './Members'
import { Handrails } from './Barriers'
import { signFont } from './signFont'

const { shape, blocks } = stadium
const OPEN_HALF = VOMITORY.opening / 2
// the national stadium's entrances are broad cream boxes with solid parapets in place of the rails
const WALL = nationalStadium ? 0.75 : VOMITORY.wall
const OUTER = OPEN_HALF + WALL
// the passage drops below the aisle step so the box only stands a little above the stairs; the sign hangs on its front rail
const OPEN_TOP = VOMITORY.height - VOMITORY.sink
const TOP = VOMITORY_TOP
const FLOOR = -VOMITORY.sink - 0.3
const BACK = 1.4
const RAIL = VOMITORY.rail
const SIGN = { width: 1.2, height: 0.58, lift: 0.18 }
const CELL = { w: 192, h: 96, cols: 6 }

type Pt = [z: number, y: number]

/** local frame: x across the aisle, y up, z away from the pitch; (x, y, z) -> world */
function frame(slot: Parameters<typeof pathPoint>[1], s: number, d: number, y0: number) {
  const p = pathPoint(shape, slot, s, d)
  return (x: number, y: number, z: number) => new Vector3(p.x + x * p.nz + z * p.nx, y0 + y, p.z - x * p.nx + z * p.nz)
}

function mesh(tris: number[][]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(tris.flat(), 3))
  g.computeVertexNormals()
  return g
}

type Shaded = { tris: number[][]; uv: number[]; color: number[] }

/** a convex (z, y) outline pushed along x from x0 to x1 */
function prism(to: Shaded, at: ReturnType<typeof frame>, outline: Pt[], x0: number, x1: number) {
  const out = to.tris
  // project each face in metres, darkening the passage and wall feet
  const v = (x: number, [z, y]: Pt, horizontal = false) => {
    const inside = Math.abs(x) <= OPEN_HALF + 0.01 && y <= OPEN_TOP + 0.01 && z >= 0
    const p = at(x, y, z)
    const recess = Math.min(1, z / BACK)
    const shade = (inside ? 0.58 - 0.34 * recess : y < 0 ? (nationalStadium ? 0.85 : 0.49) : y === TOP && z <= 0 ? 1.15 : 0.94) * concreteLight(p.x, p.y, p.z)
    if (horizontal) to.uv.push(x, z)
    else to.uv.push(x + z, y)
    to.color.push(shade, shade, shade)
    return p.toArray()
  }
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length]
    const flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
    const ceiling = a[1] === OPEN_TOP && b[1] === OPEN_TOP && x0 < -OPEN_HALF && x1 > OPEN_HALF
    const spans = ceiling ? [x0, -OPEN_HALF, OPEN_HALF, x1] : [x0, x1]
    for (let j = 1; j < spans.length; j++) {
      const [l, r] = [spans[j - 1], spans[j]]
      out.push(v(l, a, flat), v(r, a, flat), v(r, b, flat), v(l, a, flat), v(r, b, flat), v(l, b, flat))
    }
  })
  for (let i = 1; i < outline.length - 1; i++) {
    for (const x of [x0, x1]) out.push(v(x, outline[0]), v(x, outline[i]), v(x, outline[i + 1]))
  }
}

function labelAtlas(labels: string[]) {
  const cv = document.createElement('canvas')
  cv.width = CELL.w * CELL.cols
  cv.height = CELL.h * Math.ceil(labels.length / CELL.cols)
  const g = cv.getContext('2d')!
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = signFont(800, CELL.h * 0.78)
  labels.forEach((label, i) => {
    const [x, y] = [(i % CELL.cols) * CELL.w, Math.floor(i / CELL.cols) * CELL.h]
    g.fillStyle = nationalStadium ? "#ece9df" : koleja ? '#181a1f' : look.club
    g.fillRect(x, y, CELL.w, CELL.h)
    g.fillStyle = nationalStadium ? '#a72729' : koleja ? '#f0b818' : '#ffffff'
    g.fillText(label, x + CELL.w / 2, y + CELL.h * 0.54)
  })
  const t = new CanvasTexture(cv)
  t.colorSpace = SRGBColorSpace
  t.anisotropy = 8
  return t
}

function build() {
  const concrete: Shaded = { tris: [], uv: [], color: [] }
  const dark: number[][] = []
  const signs: number[][] = []
  const signUv: number[] = []
  const steel: Matrix4[] = []
  const tubes: Matrix4[] = []
  // an open slot is part of the terrace, dressed by the stadium's own scenery
  const boxes = blocks.filter((b) => b.vomitory && !b.profile.portal)
  const labels = [...new Set(boxes.map((b) => b.label))]
  const rows = Math.ceil(labels.length / CELL.cols)

  for (const b of boxes) {
    const t = b.profile
    const row = vomitoryRow(t)
    // the portal row's aisle step: its front edge is the box's front face
    const d = rowDepth(t, row + 1) - t.rowDepth / 4
    const y0 = rowHeight(t, row) + t.rise / 2
    const at = frame(b.slot, b.vomitory === 'middle' ? (b.s0 + b.s1) / 2 : b.s0, d, y0)
    const slope = t.rise / t.rowDepth
    const ground = (z: number) => z * slope
    const flank = VOMITORY.flank * t.rowDepth
    const crown = nationalStadium ? TOP + RAIL : TOP
    const wallOutline: Pt[] = [[-flank, ground(-flank) - 0.3], [BACK, FLOOR], [BACK, crown], [0, crown], [-flank, ground(-flank) + RAIL]]
    if (nationalStadium) prism(concrete, at, [[0, TOP], [0.16, TOP], [0.16, crown], [0, crown]], -OPEN_HALF, OPEN_HALF)
    for (const side of [-1, 1]) prism(concrete, at, wallOutline, side * OPEN_HALF, side * OUTER)
    prism(concrete, at, [[0, OPEN_TOP], [BACK, OPEN_TOP], [BACK, TOP], [0, TOP]], -OUTER, OUTER)

    const dz = 0.6
    const dq = [[-OPEN_HALF, FLOOR], [OPEN_HALF, FLOOR], [OPEN_HALF, OPEN_TOP], [-OPEN_HALF, OPEN_TOP]]
    const [a, bq, c, e] = dq.map(([x, y]) => at(x, y, dz).toArray())
    dark.push(a, bq, c, a, c, e)

    const sx = SIGN.width / 2
    const [s0, s1] = [TOP + SIGN.lift, TOP + SIGN.lift + SIGN.height]
    const corners = [[-sx, s0], [sx, s0], [sx, s1], [-sx, s1]]
    const [p0, p1, p2, p3] = corners.map(([x, y]) => at(x, y, -0.03).toArray())
    signs.push(p1, p0, p3, p1, p3, p2)
    const cell = labels.indexOf(b.label)
    const [u0, u1] = [(cell % CELL.cols) / CELL.cols, ((cell % CELL.cols) + 1) / CELL.cols]
    const [v1, v0] = [1 - Math.floor(cell / CELL.cols) / rows, 1 - (Math.floor(cell / CELL.cols) + 1) / rows]
    // local +x is the viewer's left, so u runs backwards
    signUv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)

    // railings on the sloping tops of the side walls and across the front of the box top
    if (nationalStadium) continue
    for (const side of [-1, 1]) {
      const x = side * (OPEN_HALF + WALL / 2)
      const lowTop = ground(-flank) + RAIL
      const post = (z: number, top: number) => {
        steel.push(beamMatrix(at(x, top, z), at(x, top + RAIL, z), 0.03))
      }
      const slopeTop = (z: number) => TOP + (lowTop - TOP) * (-z / flank)
      tubes.push(beamMatrix(at(x, TOP + RAIL, 0), at(x, lowTop + RAIL, -flank), 0.03))
      tubes.push(beamMatrix(at(x, TOP + RAIL * 0.5, 0), at(x, lowTop + RAIL * 0.5, -flank), 0.022))
      for (const z of [0, -flank / 2, -flank]) post(z, slopeTop(z))
    }
    const front = (x: number, y: number) => at(x, y, 0.03)
    tubes.push(beamMatrix(front(-OUTER, TOP + RAIL), front(OUTER, TOP + RAIL), 0.03))
    tubes.push(beamMatrix(front(-OUTER, TOP + RAIL * 0.5), front(OUTER, TOP + RAIL * 0.5), 0.022))
    tubes.push(beamMatrix(front(-0.027, TOP + RAIL), front(0.027, TOP + RAIL), 0.04))
    for (const x of [-OUTER, 0, OUTER]) steel.push(beamMatrix(front(x, TOP), front(x, TOP + RAIL), 0.03))
  }
  const signGeometry = mesh(signs)
  signGeometry.setAttribute('uv', new Float32BufferAttribute(signUv, 2))
  const body = mesh(concrete.tris)
  body.setAttribute('uv', new Float32BufferAttribute(concrete.uv, 2))
  body.setAttribute('color', new Float32BufferAttribute(concrete.color, 3))
  return { concrete: body, dark: mesh(dark), sign: signGeometry, steel, tubes, atlas: labels.length ? labelAtlas(labels) : null }
}

export function Vomitories() {
  const { concrete, dark, sign, steel, tubes, atlas } = useMemo(build, [])
  const { maps, color } = useConcrete()
  if (!atlas) return null
  return (
    <group>
      <mesh geometry={concrete} raycast={noRaycast} castShadow receiveShadow>
        {nationalStadium
          ? <meshStandardMaterial color="#efe9da" emissive="#3d3a32" vertexColors roughness={0.95} side={2} />
          : <meshStandardMaterial {...maps} color={color} vertexColors roughness={0.95} side={2} />}
      </mesh>
      <mesh geometry={dark} raycast={noRaycast}>
        <meshBasicMaterial color="#05060a" side={2} />
      </mesh>
      <mesh geometry={sign} raycast={noRaycast}>
        <meshBasicMaterial map={atlas} color={[0.9, 0.9, 0.9]} side={nationalStadium ? 0 : 2} />
      </mesh>
      <Members matrices={steel}>
        <meshStandardMaterial color="#c3cad1" metalness={0.2} roughness={0.5} />
      </Members>
      <Handrails matrices={tubes} />
    </group>
  )
}
