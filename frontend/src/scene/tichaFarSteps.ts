import { farTerrace, ticha } from '../demo/ticha'
import { pathPoint, rowDepth, rowHeight, slotAt, tierFront } from '../stadium/geometry'
import { blockGeometry } from './extrude'
import { type Bag, type V } from './tichaFarKit'

const { shape } = ticha
const NOSING = 0.13
const LIFT = 0.012

/** point 2: green painted steps on Сектор Б between x -24.7 and -49.1, apron left bare concrete */
export function buildGreenSteps(bag: Bag) {
  const s0 = slotAt(shape, 'S', 24.7)
  const s1 = slotAt(shape, 'S', 49.1)
  const pt = (s: number, d: number, y: number): V => {
    const p = pathPoint(shape, 'S', s, d)
    return [p.x, y, p.z]
  }

  // concrete base shell with vertexColors matching Bowl.tsx so the bare apron matches its neighbours
  const shell = blockGeometry(shape, farTerrace, 'S', s0, s1, null, true)

  const front = tierFront(farTerrace)
  const pA = pathPoint(shape, 'S', s0, farTerrace.d0)
  const pB = pathPoint(shape, 'S', s1, farTerrace.d0)
  const spanM = Math.hypot(pB.x - pA.x, pB.z - pA.z)

  for (let r = 0; r < farTerrace.rows; r++) {
    const d0 = rowDepth(farTerrace, r)
    const d1 = rowDepth(farTerrace, r + 1)
    const y = rowHeight(farTerrace, r)
    const lip = d0 + NOSING

    // tread (worn front edge + main green tread)
    bag.quad('greenEdge', [
      pt(s0, d0 - 0.005, y + LIFT + 0.006),
      pt(s1, d0 - 0.005, y + LIFT + 0.006),
      pt(s1, lip, y + LIFT + 0.006),
      pt(s0, lip, y + LIFT + 0.006),
    ], spanM, 1)
    bag.quad('greenStep', [
      pt(s0, lip, y + LIFT),
      pt(s1, lip, y + LIFT),
      pt(s1, d1, y + LIFT),
      pt(s0, d1, y + LIFT),
    ], spanM, 1)

    // riser below row r (only rows 1..9 have painted risers; row 0 meets the bare concrete apron)
    if (r > 0) {
      const yPrev = rowHeight(farTerrace, r - 1)
      bag.quad('green', [
        pt(s0, d0 - 0.014, yPrev + LIFT),
        pt(s1, d0 - 0.014, yPrev + LIFT),
        pt(s1, d0 - 0.014, y + LIFT + 0.006),
        pt(s0, d0 - 0.014, y + LIFT + 0.006),
      ], spanM, 1)
    }
  }

  // keep the top front edge clean right up to the fascia coping
  bag.quad('concrete', [
    pt(s0, front + 0.02, farTerrace.h0 + 0.004),
    pt(s1, front + 0.02, farTerrace.h0 + 0.004),
    pt(s1, farTerrace.d0 + 0.01, farTerrace.h0 + 0.004),
    pt(s0, farTerrace.d0 + 0.01, farTerrace.h0 + 0.004),
  ], spanM, 1)
  return shell
}
