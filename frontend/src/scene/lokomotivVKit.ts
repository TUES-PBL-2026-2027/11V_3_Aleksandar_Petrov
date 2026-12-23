import { Matrix4, Vector3 } from 'three'
import { lokomotivSofia, V_ENDS, V_FINS, V_PROFILE, V_ROOF } from '../demo/lokomotivSofia'
import { pathPoint, samples, tierBack } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { type Path, type Seg } from './band'

export const V_SHAPE = lokomotivSofia.shape
export const V_SLOTS: SlotId[] = ['SE', 'S', 'SW']
export const V_BACK_D = tierBack(V_PROFILE)

/** the continuous angular/straight span of Сектор В, from SE 11° to SW 169° */
export const V_SEGS: Seg[] = [
  { slot: 'SE', s0: V_ENDS.SE.from / 90, s1: 1 },
  { slot: 'S', s0: 0, s1: 1 },
  { slot: 'SW', s0: 0, s1: (V_ENDS.SW.to - 90) / 90 },
]

export const vPoint = (slot: SlotId, s: number, d: number) => pathPoint(V_SHAPE, slot, s, d)

/** continuous ring samples for SE -> S -> SW at depth d (with optional y offset) */
export function vContinuousPath(d: number, y = 0, segs: Seg[] = V_SEGS): Path {
  const pts: Path = []
  for (let i = 0; i < segs.length; i++) {
    const { slot, s0, s1 } = segs[i]
    const ss = samples(slot, s0, s1)
    const start = i > 0 ? 1 : 0
    for (let k = start; k < ss.length; k++) {
      const p = vPoint(slot, ss[k], d)
      pts.push([p.x, p.z, y])
    }
  }
  return pts
}

/** continuous sampled frames along SE -> S -> SW at depth d */
export interface RingFrame {
  slot: SlotId
  s: number
  x: number
  z: number
  nx: number
  nz: number
}

export function vRingFrames(d: number, segs: Seg[] = V_SEGS): RingFrame[] {
  const out: RingFrame[] = []
  for (let i = 0; i < segs.length; i++) {
    const { slot, s0, s1 } = segs[i]
    const ss = samples(slot, s0, s1)
    const start = i > 0 ? 1 : 0
    for (let k = start; k < ss.length; k++) {
      const p = vPoint(slot, ss[k], d)
      out.push({ slot, s: ss[k], x: p.x, z: p.z, nx: p.nx, nz: p.nz })
    }
  }
  return out
}

export interface FinStation {
  index: number
  tipX: number
  tipZ: number
  slot: SlotId
  s: number
  nx: number
  nz: number
  tx: number
  tz: number
  depth: number
  at: (d: number, y: number, offsetAlong?: number) => Vector3
}

/** projects each ground-corrected fin tip [x, z] onto the nearest station on the Сектор В curve */
function projectFin(index: number, tipX: number, tipZ: number): FinStation {
  let best = { slot: 'S' as SlotId, s: 0.5, dist2: Infinity, nx: 0, nz: 1, depth: V_ROOF.back }
  for (const seg of V_SEGS) {
    const steps = seg.slot === 'S' ? 96 : 64
    for (let i = 0; i <= steps; i++) {
      const s = seg.s0 + (seg.s1 - seg.s0) * (i / steps)
      const p = vPoint(seg.slot, s, V_ROOF.back)
      const dx = tipX - p.x
      const dz = tipZ - p.z
      const d2 = dx * dx + dz * dz
      if (d2 < best.dist2) {
        best = { slot: seg.slot, s, dist2: d2, nx: p.nx, nz: p.nz, depth: V_ROOF.back + dx * p.nx + dz * p.nz }
      }
    }
  }
  const { slot, s, nx, nz, depth } = best
  // tangent pointing clockwise (from +x end toward -x end)
  const tx = -nz
  const tz = nx
  const at = (d: number, y: number, offsetAlong = 0) => {
    const p = vPoint(slot, s, d)
    return new Vector3(p.x + tx * offsetAlong, y, p.z + tz * offsetAlong)
  }
  return { index, tipX, tipZ, slot, s, nx, nz, tx, tz, depth, at }
}

export const V_FIN_STATIONS: FinStation[] = V_FINS.map(([x, z], i) => projectFin(i, x, z))

/** oriented box transform in a right-handed radial (tangent, up, normal) basis */
export function radialBoxMatrix(center: Vector3, nx: number, nz: number, widthAlong: number, height: number, depthRadial: number) {
  const m = new Matrix4().makeBasis(
    new Vector3(nz, 0, -nx),
    new Vector3(0, 1, 0),
    new Vector3(nx, 0, nz),
  )
  m.scale(new Vector3(widthAlong, height, depthRadial))
  m.setPosition(center)
  return m
}

/** builds a clean outward-facing quad from 4 world-space corners (a, b, c, d) */
export function pushQuad(pos: number[], uv: number[], a: Vector3, b: Vector3, c: Vector3, d: Vector3, u0 = 0, v0 = 0, u1 = 1, v1 = 1) {
  pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z)
  uv.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1)
}

/** builds a local frame helper at a given (slot, s) on the V ring */
export function vLocalFrame(slot: SlotId, s: number, baseD: number, baseY: number) {
  const p = vPoint(slot, s, baseD)
  const tx = -p.nz
  const tz = p.nx
  return (along: number, y: number, depth: number) =>
    new Vector3(p.x + tx * along + p.nx * depth, baseY + y, p.z + tz * along + p.nz * depth)
}
