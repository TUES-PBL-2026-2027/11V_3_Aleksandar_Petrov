import { CylinderGeometry, Matrix4, Vector3 } from 'three'
import { CLUBHOUSE, MASTS, TIERS } from '../demo/druzhba'
import { rowHeight, tierBack } from '../stadium/geometry'
import { boxMatrix } from './band'
import { block, C, type MainPiles, v, westZ } from './druzhbaMainKit'

export const POLE = new CylinderGeometry(0.26, 0.53, 1, 16).translate(0, 0.5, 0)

function cameraTowers({ solid, wall, roof }: MainPiles) {
  const tier = TIERS.seated
  const z = westZ(tierBack(tier)) - 1.24
  const foot = rowHeight(tier, tier.rows - 1) - 0.15
  const top = foot + CLUBHOUSE.towerHeight
  for (const x of CLUBHOUSE.cameraTowers) {
    const corners = (w: number, d: number, y: number) => [
      v(x - w, y, z - d), v(x + w, y, z - d), v(x + w, y, z + d), v(x - w, y, z + d),
    ]
    const level = (i: number) => corners(1.34 - i * 0.062, 1.01 - i * 0.047, foot + (top - foot - 1.52) * i / 4)
    const base = level(0)
    const deck = level(4)
    block(wall, x - 1.47, x + 1.47, foot - 0.42, foot, z - 1.16, z + 1.16, C.concrete)
    block(solid, x - 1.13, x + 1.13, deck[0].y - 0.1, deck[0].y, z - 0.89, z + 0.89, C.steel)
    block(roof, x - 1.27, x + 1.27, top, top + 0.12, z - 1.02, z + 1.02, '#575d5c')
    for (let i = 0; i < base.length; i++) {
      const n = (i + 1) % base.length
      solid.beam(base[i], deck[i].clone().setY(top), 0.086, 0.086, C.steel)
      for (let k = 0; k < 4; k++) {
        const low = level(k)
        const high = level(k + 1)
        solid.beam(low[i], low[n], 0.06, 0.06, C.steel)
        solid.beam(low[i], high[n], 0.043, 0.043, C.steel)
        solid.beam(low[n], high[i], 0.043, 0.043, C.steel)
      }
      for (const h of [0.09, 0.58, 1.08]) {
        solid.beam(deck[i].clone().setY(deck[i].y + h), deck[n].clone().setY(deck[n].y + h), 0.062, 0.062, C.steel)
      }
    }
    const end = x + Math.sign(x) * 4.65
    for (let i = 0; i < 17; i++) {
      const u = i / 17
      const px = end + (x - end) * u
      const y = foot + (deck[0].y - foot) * u
      block(solid, px - 0.14, px + 0.14, y, y + 0.061, z - 0.39, z + 0.39, C.steel)
    }
    for (const dz of [-0.39, 0.39]) {
      solid.beam(v(end, foot, z + dz), v(x, deck[0].y, z + dz), 0.068, 0.12, C.steel)
      solid.beam(v(end, foot + 0.9, z + dz), v(x, deck[0].y + 0.9, z + dz), 0.047, 0.047, C.steel)
      for (const u of [0, 0.25, 0.5, 0.75, 1]) {
        const px = end + (x - end) * u
        const y = foot + (deck[0].y - foot) * u
        solid.beam(v(px, y, z + dz), v(px, y + 0.9, z + dz), 0.047, 0.047, C.steel)
      }
    }
  }
}

export function buildMasts(p: MainPiles) {
  const { wall, solid } = p
  const poles: Matrix4[] = []
  const housings: Matrix4[] = []
  const lamps: Matrix4[] = []
  const wash: Matrix4[] = []
  for (const [x, z] of MASTS.feet) {
    const rot = Math.atan2(-x, -z)
    const base = new Matrix4().makeRotationY(rot).setPosition(x, 0, z)
    const at = (u: number, y: number, w: number) => new Vector3(u, y, w).applyMatrix4(base)
    const foot = 0.32
    block(wall, x - 0.74, x + 0.74, -0.07, foot, z - 0.74, z + 0.74, C.concrete)
    poles.push(new Matrix4().makeScale(1, MASTS.lamps - foot + 0.48, 1).setPosition(x, foot, z))
    for (const y of [5.1, 11.6, 18.3, 23.7]) {
      const radius = 0.53 - y / MASTS.lamps * 0.27
      solid.beam(at(0, y - 0.078, 0), at(0, y + 0.078, 0), radius * 2.03, radius * 2.03, '#8e9795')
    }
    const rack = (lenses: Matrix4[], y: number, cols: number, rows: number, gapX: number, gapY: number, tilt: number) => {
      const frame = base.clone().multiply(new Matrix4().makeTranslation(0, y, 0.43))
      const head = frame.clone().multiply(new Matrix4().makeRotationX(tilt))
      const headAt = (u: number, h: number, w: number) => new Vector3(u, h, w).applyMatrix4(head)
      const half = cols * gapX / 2
      const rowSpan = (rows - 1) * gapY / 2
      for (const u of [-half + 0.12, 0, half - 0.12]) {
        solid.beam(headAt(u, -rowSpan - 0.22, -0.23), headAt(u, rowSpan + 0.22, -0.23), 0.062, 0.075, C.steel)
      }
      for (let r = 0; r < rows; r++) {
        const h = r * gapY - rowSpan
        solid.beam(headAt(-half, h, -0.21), headAt(half, h, -0.21), 0.086, 0.074, C.steel)
        for (let c = 0; c < cols; c++) {
          const u = (c - (cols - 1) / 2) * gapX
          const w = gapX * 0.83
          housings.push(head.clone().multiply(boxMatrix(u, h, 0, 0, w, 0.32, 0.32)))
          lenses.push(head.clone().multiply(boxMatrix(u, h, 0.169, 0, w - 0.06, 0.263, 0.025)))
        }
      }
    }
    rack(lamps, MASTS.lamps, MASTS.lampsAcross, MASTS.lampRows, 0.77, 0.67, 0.35)
    rack(wash, MASTS.washHeight, 3, 1, 0.52, 0.3, 0.58)
    for (const sign of [-1, 1]) {
      const a = at(sign * 0.49, foot + 0.08, 0.21)
      const b = at(sign * 0.46, foot + 0.12, 0.32)
      solid.beam(a, b, 0.13, 0.12, '#64ad72')
    }
  }
  cameraTowers(p)
  return { poles, housings, lamps, wash }
}
