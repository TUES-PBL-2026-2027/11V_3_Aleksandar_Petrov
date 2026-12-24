import { GATE } from '../demo/beroe'
import { band, type Path } from './band'
import { flatRect, flatShape, FRONT_D, ringPt, samplesOf } from './beroeYardKit'
import type { ClubBag } from './minyorClubKit'

const CX_W = -41.8
const CX_E = 41.5
const R_IN = 36.5
const R_OUT = 46.5
const LANES = 8
const LANE_W = (R_OUT - R_IN) / LANES
const LAWN_X = 55.3
const LAWN_Z = 36.4
const LINE_W = 0.055
const Y_GREEN = -0.006
const Y_TRACK = 0.002
const Y_MARK = 0.009
const Y_LINE = 0.014

function arcPts(cx: number, r: number, a0: number, a1: number, steps = 48): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / steps
    return [cx + r * Math.cos(a), r * Math.sin(a)]
  })
}

/** closed oval path clockwise in xz at radius r */
function oval(r: number, steps = 48): [number, number][] {
  const east = arcPts(CX_E, r, -Math.PI / 2, Math.PI / 2, steps)
  const west = arcPts(CX_W, r, Math.PI / 2, (3 * Math.PI) / 2, steps)
  return [...east, ...west, east[0]]
}

/** lawn outline: ±55.3 x ±36.4 with corners clipped by the r = 36.5 inner track bends */
function lawnHole(): [number, number][] {
  const ae = Math.acos((LAWN_X - CX_E) / R_IN)
  const aw = Math.acos((LAWN_X + CX_W) / R_IN)
  const ze = Math.asin(LAWN_Z / R_IN)
  const zw = Math.asin(LAWN_Z / R_IN)
  return [
    ...arcPts(CX_E, R_IN, -ze, -ae, 12),
    ...arcPts(CX_E, R_IN, ae, ze, 12),
    ...arcPts(CX_W, R_IN, Math.PI - ze, Math.PI - aw, 12),
    ...arcPts(CX_W, R_IN, Math.PI + aw, Math.PI + zw, 12),
  ]
}

/** outer contour of the red track: r = 46.5 oval with the NE sprint straight rectangle extending to x = 71 */
function trackOuter(): [number, number][] {
  const join = Math.asin(-37 / R_OUT)
  return [
    [CX_W, -R_OUT],
    [CX_E, -R_OUT],
    [CX_E, -47],
    [71, -47],
    [71, -37],
    ...arcPts(CX_E, R_OUT, join, Math.PI / 2, 44),
    ...arcPts(CX_W, R_OUT, Math.PI / 2, (3 * Math.PI) / 2, 48),
  ]
}

/** outline inside the front wall all round the bowl for the green rubber surround */
function bowlInside(): [number, number][] {
  const d = FRONT_D + 0.4
  const pts: [number, number][] = []
  const push = (slot: 'NW' | 'NE' | 'SE' | 'SW', s0: number, s1: number) => {
    for (const s of samplesOf(s0, s1, 2.5)) {
      const p = ringPt(slot, s, d, 0)
      pts.push([p[0], p[2]])
    }
  }
  push('NW', 0, 1)
  push('NE', 0, 32.5 / 90)
  // pocket for the sprint cut
  pts.push([72.2, -47.2], [71.5, -40.5])
  push('NE', 38.7 / 90, GATE.north / 90)
  push('SE', GATE.south / 90, 1)
  push('SW', 0, 1)
  return pts
}

function lineSeg(bag: ClubBag, x0: number, z0: number, x1: number, z1: number, w = LINE_W) {
  const dx = x1 - x0
  const dz = z1 - z0
  const len = Math.hypot(dx, dz)
  if (len < 1e-4) return
  const nx = (-dz / len) * (w / 2)
  const nz = (dx / len) * (w / 2)
  bag.quad('line', [x0 - nx, Y_LINE, z0 - nz], [x1 - nx, Y_LINE, z1 - nz], [x1 + nx, Y_LINE, z1 + nz], [x0 + nx, Y_LINE, z0 + nz])
}

function circleMark(bag: ClubBag, cx: number, cz: number, r: number, fill = false) {
  const ring = arcPts(cx, r, 0, Math.PI * 2, 24).map(([x, z]): [number, number] => [x, z + cz])
  if (fill) bag.add('concretePad', flatShape(ring.slice(0, -1), Y_MARK + 0.002, [], [4, 4]))
  for (let i = 1; i < ring.length; i++) lineSeg(bag, ring[i - 1][0], ring[i - 1][1], ring[i][0], ring[i][1], 0.08)
}

export function buildTrack(bag: ClubBag) {
  const hole = lawnHole()

  // green rubber surround behind the outer lane up to the front wall
  bag.add('greenRubber', flatShape(bowlInside(), Y_GREEN, [hole], [80, 50]))

  // dark red rubber track oval + sprint straight extension + D-halves behind the goals
  const trackGeo = flatShape(trackOuter(), Y_TRACK, [hole], [1, 1])
  bag.add('track', trackGeo)

  // eight concentric lanes with thin white lines (r 36.5..46.5)
  const lanePaths: Path[] = []
  for (let i = 0; i <= LANES; i++) lanePaths.push(oval(R_IN + i * LANE_W, 56))
  bag.add('line', band([-1, 1].map((side) => ({
    paths: lanePaths.map((p) => {
      const r = R_IN + lanePaths.indexOf(p) * LANE_W + (side * LINE_W) / 2
      return oval(r, 56) as Path
    }),
    y: Y_LINE,
  }))))

  // sprint straight extension lines: x -59..71, z -46.5..-36.5
  for (let i = 0; i <= LANES; i++) {
    const z = -(R_IN + i * LANE_W)
    // east extension beyond CX_E into the sprint cut
    const xEnd = i === LANES ? 70.6 : 70.6
    lineSeg(bag, CX_E, z, xEnd, z)
    // west extension from CX_W to x = -59 (clamped inside the west bend outer edge)
    const maxW = CX_W - Math.sqrt(Math.max(0, R_OUT * R_OUT - z * z)) + 0.2
    const xStart = Math.max(-59, maxW)
    if (xStart < CX_W) lineSeg(bag, xStart, z, CX_W, z)
  }

  // finish line and sprint start marks
  lineSeg(bag, CX_W, -R_IN, CX_W, -R_OUT, 0.1)
  lineSeg(bag, 58.2, -R_IN, 58.2, -R_OUT, 0.08)
  lineSeg(bag, -58.5, -R_IN, -58.5, -43.2, 0.08)
  // staggered 400 m start ticks round the west bend
  for (let lane = 1; lane < LANES; lane++) {
    const r0 = R_IN + lane * LANE_W
    const r1 = r0 + LANE_W
    const measured = r0 + 0.2
    const angle = (2 * Math.PI * (measured - (R_IN + 0.3))) / measured
    const [p0x, p0z] = [CX_W - r0 * Math.sin(angle), -r0 * Math.cos(angle)]
    const [p1x, p1z] = [CX_W - r1 * Math.sin(angle), -r1 * Math.cos(angle)]
    lineSeg(bag, p0x, p0z, p1x, p1z, 0.07)
  }

  // east grass triangle: (55.5,-29), (56,-5), (71.5,-9) with a curved outer arc
  const aTop = Math.atan2(-29, 55.5 - CX_E)
  const aBot = Math.atan2(-9, 71.5 - CX_E)
  const rTop = Math.hypot(55.5 - CX_E, -29)
  const rBot = Math.hypot(71.5 - CX_E, -9)
  const triArc: [number, number][] = Array.from({ length: 17 }, (_, i) => {
    const t = i / 16
    const a = aTop + (aBot - aTop) * t
    const r = rTop + (rBot - rTop) * t
    return [CX_E + r * Math.cos(a), r * Math.sin(a)]
  })
  bag.add('eastGrass', flatShape([[56, -5], [55.5, -29], ...triArc], Y_MARK, [], [12, 12]))
  // white throwing circle at (57, -30) and sector lines
  circleMark(bag, 57, -30, 1.15, true)
  lineSeg(bag, 57, -30, 56, -5, 0.06)
  lineSeg(bag, 57, -30, 71.5, -9, 0.06)

  // east and west D-half run-ups and white throwing circles
  lineSeg(bag, -60.5, -30, -60.5, 30, 0.05)
  lineSeg(bag, -61.8, -30, -61.8, 30, 0.05)
  lineSeg(bag, -75, 8, -56, 8, 0.05)
  circleMark(bag, -68, 19.5, 1.15, true)
  circleMark(bag, -61.5, -31.5, 0.9, false)
  lineSeg(bag, 62.5, -4, 62.5, 29, 0.05)
  lineSeg(bag, 63.8, -4, 63.8, 29, 0.05)
  circleMark(bag, 65, 18.5, 1.0, false)
  circleMark(bag, 58, 28, 1.0, false)

  // east steeplechase water pit (72..76, -5): sunken rim, blue-green water, white barrier
  flatRect(bag, 'kerb', 71.8, -6.9, 76.2, -3.1, Y_MARK)
  flatRect(bag, 'water', 72.1, -6.6, 75.9, -3.4, Y_MARK + 0.004)
  bag.quad('dark', [72.1, Y_MARK + 0.006, -3.4], [73.4, Y_MARK + 0.006, -3.4], [73.4, Y_MARK + 0.006, -6.6], [72.1, Y_MARK + 0.006, -6.6])
  bag.beam('white', [72.1, 0.9, -6.7], [72.1, 0.9, -3.3], 0.14, 0.14)
  for (const z of [-6.6, -3.4]) bag.beam('white', [72.1, 0, z], [72.1, 0.95, z], 0.09)

  // pole vault mat in a green box (-72..-63.5, z 5..11)
  bag.box('vaultGreen', [-67.75, 0.42, 8], 8.5, 0.84, 6)
  bag.box('white', [-67.75, 0.06, 8], 8.7, 0.12, 6.2)
  bag.box('dark', [-63.5, 0.42, 8], 0.18, 0.86, 2.2)

  // long jump: two red strips in front of both long walls z = ±49.5, x -30..30, with 8x4m sand boxes at x = ±34
  for (const side of [-1, 1]) {
    const z = side * 49.5
    bag.add('track', flatShape([[-30, z - 0.85], [30, z - 0.85], [30, z + 0.85], [-30, z + 0.85]], Y_TRACK, [], [1, 1]))
    lineSeg(bag, -30, z - 0.85, 30, z - 0.85, 0.05)
    lineSeg(bag, -30, z + 0.85, 30, z + 0.85, 0.05)
    for (const sx of [-1, 1]) {
      // white takeoff board and 8 x 4 m sand box at x = ±34
      flatRect(bag, 'line', sx * 29.2, z - 0.82, sx * 29.5, z + 0.82, Y_LINE)
      const [x0, x1] = sx < 0 ? [-38, -30] : [30, 38]
      flatRect(bag, 'kerb', x0 - 0.2, z - 2.2, x1 + 0.2, z + 2.2, Y_MARK)
      flatRect(bag, 'sand', x0, z - 2, x1, z + 2, Y_MARK + 0.004)
    }
  }
}
