import { BufferGeometry, Float32BufferAttribute } from 'three'
import { BENDS, ticha } from '../demo/ticha'
import { pathPoint } from '../stadium/geometry'
import { band, type Path } from './band'
import { LAWN_WALL, LEFT, leftAt, rightDepth, rightGround } from './tichaMainEnds'
import { type Bag, BACK, FOOT, type V, WALK } from './tichaMainKit'

const { shape } = ticha

/** the back of the stand at one point: where the ground starts, which way is out, how high it is and how wide the asphalt */
interface Station { x: number; z: number; nx: number; nz: number; h: number; wide: number }

function stations(): Station[] {
  const list: Station[] = []
  const bend = (slot: 'NW' | 'N' | 'NE', s: number, d: number, h: number, wide: number) => {
    const p = pathPoint(shape, slot, s, d)
    list.push({ x: p.x, z: p.z, nx: p.nx, nz: p.nz, h, wide })
  }
  const n = pathPoint(shape, 'NW', BENDS.mainLeft, 0)
  for (const u of [LEFT.end + 0.25, 0]) {
    const [x, z] = leftAt(u, BACK)
    list.push({ x, z, nx: n.nx, nz: n.nz, h: WALK, wide: 5 })
  }
  for (let i = 0; i <= 8; i++) bend('NW', BENDS.mainLeft + ((1 - BENDS.mainLeft) * i) / 8, BACK, WALK, 5)
  bend('N', 0.5, BACK, WALK, 5)
  for (let i = 0; i <= 4; i++) bend('NE', (BENDS.mainRightTop * i) / 4, BACK, WALK, 5)
  // behind the white wall the ground starts where the wall ends, keeping its outer edge
  const wide = (s: number) => Math.max(4, BACK + 5 - rightDepth(s) - 0.3 - 4 * Math.max(0, (s - BENDS.mainRight) / (1 - BENDS.mainRight)))
  const s0 = BENDS.mainRightTop + 0.014
  for (let i = 0; i <= 24; i++) {
    const s = s0 + ((1 - s0) * i) / 24
    bend('NE', s, rightDepth(s) + 0.3, rightGround(s), wide(s))
  }
  LAWN_WALL.slice(1).forEach(([x, z], i, rest) => {
    const [a, b] = [LAWN_WALL[i], rest[Math.min(rest.length - 1, i + 1)]]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    const [nx, nz] = [(b[1] - a[1]) / length, -(b[0] - a[0]) / length]
    list.push({ x: x + 0.3 * nx, z: z + 0.3 * nz, nx, nz, h: 1.45 - (0.25 * i) / (rest.length - 1), wide: 4 })
  })
  return list
}

/** the embankment: asphalt at the height of the stand's back, then a grass slope down to the ground */
export function buildYard(bag: Bag) {
  const all = stations()
  const run = (s: Station) => s.wide + (s.h - FOOT) * 1.2
  const line = (out: (s: Station) => number, y: (s: Station) => number): Path => all.map((s) => [s.x + s.nx * out(s), s.z + s.nz * out(s), y(s)])
  const strip = (a: Path, b: Path) => band([{ paths: [a], y: 0 }, { paths: [b], y: 0 }])
  const edge = line((s) => s.wide, (s) => s.h)
  bag.add('asphalt', strip(line(() => 0, (s) => s.h), edge))
  bag.add('grass', strip(edge, line(run, () => FOOT)))
  // the face under the asphalt's inner edge, so the stand is never a thin shell
  bag.add('concrete', strip(line(() => 0.02, () => FOOT), line(() => 0.02, (s) => s.h - 0.01)))
  for (const [s, turn] of [[all[0], 1], [all[all.length - 1], -1]] as const) {
    const at = (out: number, y: number): V => [s.x + s.nx * out, y, s.z + s.nz * out]
    const corners = [at(0, FOOT), at(run(s), FOOT), at(s.wide, s.h), at(0, s.h)]
    if (turn < 0) corners.reverse()
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((i) => corners[i]), 3))
    g.setAttribute('uv', new Float32BufferAttribute(new Array(12).fill(0), 2))
    g.computeVertexNormals()
    bag.add('grass', g)
  }
}
