import { BoxGeometry, type BufferGeometry, PlaneGeometry, Vector3 } from 'three'
import { LONG_HALF } from '../demo/lauta'
import { beamMatrix } from './band'
import { AREA } from './grass'
import { GROUND } from './lautaParts'
import { BENCH_SIDE, DUGOUTS, FOURTH_OFFICIAL, TECH_AREAS } from './layout'

const NAMES = ['paving', 'gravel', 'white', 'black', 'steel', 'fence', 'emblem'] as const
type Pieces = Record<(typeof NAMES)[number], BufferGeometry[]>

const PARAPET_Z = 43.2
const BENCH_X = 16
const BENCH_Z = 37

export function buildGrounds() {
  const out = Object.fromEntries(NAMES.map((name) => [name, []])) as unknown as Pieces
  const box = (name: keyof Pieces, x: number, y: number, z: number, w: number, h: number, d: number) => out[name].push(new BoxGeometry(w, h, d).translate(x, y, z))
  const beam = (name: keyof Pieces, a: [number, number, number], b: [number, number, number], width: number) =>
    out[name].push(new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), width)))

  // concrete walks in front of the main stand and behind both goals, the strip and gravel in front of Спортклуб.
  // they fill down to the lower grass, so the boards and shelters beyond the pitch stand on something
  const slab = (name: keyof Pieces, x: number, z: number, w: number, d: number, top = 0.015) => box(name, x, (GROUND + top) / 2, z, w, top - GROUND, d)
  slab('paving', 0, -(AREA.z / 2 + PARAPET_Z) / 2, 116.2, PARAPET_Z - AREA.z / 2)
  for (const [side, wall] of [[1, 61.05], [-1, 60.75]]) slab('paving', (side * (AREA.x / 2 + wall)) / 2, 0, wall - AREA.x / 2 - 0.02, AREA.z - 0.02)
  slab('paving', 0, 38.25, 116.2, 3.5, 0.025)
  slab('gravel', 0, 41.09, 116.2, 2.18, 0.012)
  // the technical areas' dashed sides carry on over the strip
  for (const area of TECH_AREAS) for (const [x] of [area[0], area[2]]) for (let z = 36.6; z < 37.9; z += 0.55) box('white', x, 0.03, z, 0.09, 0.006, 0.35)

  // the shelters: the frames between their three bays and the emblem on their backs
  for (const d of DUGOUTS) {
    const at = (x: number, z: number) => BENCH_SIDE!.toWorld(x, z)
    for (let k = 0; k <= 3; k++) {
      const x = d.near + ((d.far - d.near) * k) / 3
      const point = (z: number, y: number): [number, number, number] => {
        const [wx, wz] = at(x, z)
        return [wx, y, wz]
      }
      beam('white', point(d.front + 0.34, 0.03), point(d.front + 0.28, 1.55), 0.09)
      // the crossed braces stand only at the two ends, clear of the seats
      if (k % 3) continue
      beam('white', point(d.front + 0.32, 0.03), point(d.back + 0.1, 1.95), 0.09)
      beam('white', point(d.back + 0.04, 0.03), point(d.front + 0.26, 1.55), 0.09)
    }
    const [x, z] = at(d.centre, d.back - 0.012)
    out.emblem.push(new PlaneGeometry(1.1, 1.1).translate(x, 1.2, z))
  }

  // the officials' little shelter over the fourth official's table
  if (FOURTH_OFFICIAL && BENCH_SIDE) {
    const [x, table] = BENCH_SIDE.toWorld(FOURTH_OFFICIAL.x, FOURTH_OFFICIAL.z)
    const [front, back] = [table - 0.45, table + 1.15]
    for (const side of [-0.92, 0.92]) {
      beam('white', [x + side, 0.03, front], [x + side, 1.75, front + 0.3], 0.07)
      beam('white', [x + side, 0.03, back], [x + side, 1.9, back - 0.1], 0.07)
      beam('white', [x + side, 1.75, front + 0.3], [x + side, 1.9, back - 0.1], 0.07)
    }
    beam('white', [x, 1.79, front + 0.15], [x, 1.93, back], 0.05)
    out.white.push(new BoxGeometry(1.9, 0.04, 1.35).rotateX(-0.1).translate(x, 1.86, table + 0.45))
  }

  // a bench of eight seats beyond each technical area, black and white in turn
  for (const side of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const x = side * BENCH_X + (k - 3.5) * 0.5
      const name = k % 2 ? 'white' : 'black'
      box(name, x, 0.47, BENCH_Z, 0.42, 0.07, 0.4)
      box(name, x, 0.72, BENCH_Z + 0.21, 0.42, 0.42, 0.06)
    }
    for (const dz of [-0.12, 0.2]) box('steel', side * BENCH_X, 0.4, BENCH_Z + dz, 4.05, 0.05, 0.05)
    for (const dx of [-1.95, 0, 1.95]) for (const dz of [-0.12, 0.2]) box('steel', side * BENCH_X + dx, 0.2, BENCH_Z + dz, 0.06, 0.4, 0.06)
  }

  // light sheet fences closing the open corners, a barred gate in the middle of each
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const a = new Vector3(sx * (LONG_HALF + 0.15), 0, sz * 50)
      const b = new Vector3(sx * 69, 0, sz * 37.8)
      const run = b.clone().sub(a)
      const length = run.length()
      const rot = Math.atan2(-run.z, run.x)
      const count = Math.round(length / 2.2)
      for (let k = 0; k <= count; k++) {
        const p = a.clone().addScaledVector(run, k / count)
        box('steel', p.x, (GROUND + 2.1) / 2, p.z, 0.09, 2.1 - GROUND, 0.09)
      }
      for (let k = 0; k < count; k++) {
        const mid = a.clone().addScaledVector(run, (k + 0.5) / count)
        const width = length / count - 0.12
        if (k === count >> 1) {
          for (let i = 0; i <= 12; i++) {
            const p = a.clone().addScaledVector(run, (k + 0.05 + (i * 0.9) / 12) / count)
            box('steel', p.x, GROUND + 1, p.z, 0.04, 1.9, 0.04)
          }
          for (const y of [GROUND + 0.2, GROUND + 1.9]) beam('steel', [a.x + (run.x * k) / count, y, a.z + (run.z * k) / count], [a.x + (run.x * (k + 1)) / count, y, a.z + (run.z * (k + 1)) / count], 0.06)
          continue
        }
        const sheet = new PlaneGeometry(width, 1.9)
        const uv = sheet.getAttribute('uv')
        for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width, uv.getY(i) * 1.9)
        out.fence.push(sheet.rotateY(rot).translate(mid.x, GROUND + 1.05, mid.z))
      }
    }
  }
  return out
}
