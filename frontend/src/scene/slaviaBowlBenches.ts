import { rng } from '../rng'
import { pathPoint, rowDepth, rowHeight } from '../stadium/geometry'
import type { Block } from '../stadium/types'
import { stadium } from '../store'
import { boxMatrix } from './band'
import { type MatrixBag, isCurveSlot, shape, terrace } from './slaviaBowlKit'

const PLATE_W = 0.44
const PLATE_D = 0.34
const PLATE_THICK = 0.035
const PLATE_STEP = 0.56
const PLATE_LIFT = 0.44
const RAIL_DROP = 0.06
const LEG_H = PLATE_LIFT - RAIL_DROP
const LEG_W = 0.045
const AISLE_MARGIN = 0.52

/**
 * weathered grey metal bench plates on rusty brown steel supports across the curved standing terraces
 * (NE, SE, SW, NW), matching euro-06 with realistic missing-plate gaps and clear radial aisles
 */
export function buildCurveBenches(bag: MatrixBag) {
  const rand = rng(1958)
  const curveStanding = stadium.blocks.filter((b: Block) => b.standing && isCurveSlot(b.slot))

  for (const b of curveStanding) {
    const t = b.profile ?? terrace
    for (let r = 0; r < t.rows; r++) {
      const d = rowDepth(t, r) + t.rowDepth * 0.42
      const y = rowHeight(t, r)
      const radius = shape.r0 + d
      const slotLen = (radius * Math.PI) / 2
      const sMargin = AISLE_MARGIN / slotLen
      const sStart = b.s0 + sMargin
      const sEnd = b.s1 - sMargin
      if (sEnd <= sStart) continue
      const span = (sEnd - sStart) * slotLen
      const count = Math.max(2, Math.floor(span / PLATE_STEP))

      // continuous steel support rails every few plates along the row (euro-06)
      for (let i = 0; i < count; i++) {
        const s = sStart + ((i + 0.5) / count) * (sEnd - sStart)
        const p = pathPoint(shape, b.slot, s, d)
        const rot = Math.atan2(p.nx, p.nz)
        const cos = Math.cos(rot)
        const sin = Math.sin(rot)
        // missing plates happen in small scattered spots like in euro-06
        const missing = rand() < 0.075
        if (!missing) {
          bag.plate.push(boxMatrix(p.x, y + PLATE_LIFT, p.z, rot, PLATE_W, PLATE_THICK, PLATE_D))
        }
        // horizontal twin rusty steel rail bars running behind each plate bay
        if (i < count - 1) {
          const sNext = sStart + ((i + 1.5) / count) * (sEnd - sStart)
          const pNext = pathPoint(shape, b.slot, sNext, d)
          const mx = (p.x + pNext.x) / 2
          const mz = (p.z + pNext.z) / 2
          const segLen = Math.hypot(pNext.x - p.x, pNext.z - p.z)
          for (const rz of [-0.1, 0.1]) {
            bag.rust.push(boxMatrix(mx + sin * rz, y + PLATE_LIFT - RAIL_DROP, mz + cos * rz, rot, segLen + 0.02, 0.032, 0.032))
          }
        }
        // vertical rusty support legs roughly every third plate
        if (i % 3 === 0 || i === count - 1) {
          for (const rz of [-0.1, 0.1]) {
            bag.rust.push(boxMatrix(p.x + sin * rz, y + LEG_H / 2, p.z + cos * rz, rot, LEG_W, LEG_H, LEG_W))
          }
        }
      }
    }
  }
}
