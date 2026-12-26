import { band, type Path } from './band'
import {
  arcPts, flatRect, flatShape, FRONT_D, LANE_W, LANES, LAWN_X, lineSeg, notchCut,
  ovalPts, R_IN, R_OUT, ringPt, samplesOf, TRK_N, TRK_S, tube,
} from './dunavYardKit'
import type { ClubBag } from './minyorClubKit'
import { clearOfBend } from './paintLines'

const LINE_W = 0.055
const Y_TRACK = 0.004
const Y_LAYER = 0.008
const Y_MARK = 0.012
const Y_LINE = 0.016

/** pitch grass hole clipped by the inner kerb oval R_IN */
function lawnHole(): [number, number][] {
  const aN = Math.acos((LAWN_X - TRK_N) / R_IN)
  const aS = Math.acos((LAWN_X + TRK_S) / R_IN)
  return [
    ...arcPts(TRK_N, R_IN, -Math.PI / 2, -aN, 12),
    ...arcPts(TRK_N, R_IN, aN, Math.PI / 2, 12),
    ...arcPts(TRK_S, R_IN, Math.PI / 2, Math.PI - aS, 12),
    ...arcPts(TRK_S, R_IN, Math.PI + aS, 1.5 * Math.PI, 12),
  ]
}

/** outer boundary of the brick-red track tucked slightly under the front wall and sprint pocket */
function bowlInside(): [number, number][] {
  const d = FRONT_D + 0.35
  const cut = notchCut()
  const pts: [number, number][] = []
  const push = (slot: 'NW' | 'NE' | 'SE' | 'SW', s0: number, s1: number, depth = d) => {
    for (const s of samplesOf(s0, s1, 2.4)) {
      const p = ringPt(slot, s, depth, 0)
      pts.push([p[0], p[2]])
    }
  }
  push('NW', 0, 1)
  push('NE', 0, cut.sOuter0)
  // sprint pocket floor extending into the NE terrace notch out to about (71, -46)
  for (const s of samplesOf(cut.sInner0, cut.sInner1, 2.0)) {
    const p = ringPt('NE', s, cut.dCut + 0.2, 0)
    pts.push([p[0], p[2]])
  }
  push('NE', cut.sOuter1, 1)
  push('SE', 0, 1)
  push('SW', 0, 1)
  return pts
}

function circleMark(bag: ClubBag, cx: number, cz: number, r: number, pad = true) {
  const ring = arcPts(cx, r, 0, Math.PI * 2, 24).map(([x, z]): [number, number] => [x, z + cz])
  if (pad) bag.add('concretePad', flatShape(ring.slice(0, -1), Y_MARK, [], [4, 4]))
  for (let i = 1; i < ring.length; i++) lineSeg(bag, 'line', ring[i - 1][0], ring[i - 1][1], ring[i][0], ring[i][1], 0.08, Y_LINE)
}

/** throwing cage around (65, 19): green steel poles and translucent green wire net, open towards the pitch */
function throwingCage(bag: ClubBag) {
  const [cx, cz, r] = [65, 19, 3.85]
  // open mouth faces south-west (-x, -z) towards the pitch centre
  const openAngle = Math.atan2(-19, -65)
  const start = openAngle + 0.62
  const end = openAngle + Math.PI * 2 - 0.62
  const posts = 7
  const pts: [number, number][] = []
  for (let i = 0; i <= posts; i++) {
    const a = start + ((end - start) * i) / posts
    pts.push([cx + r * Math.cos(a), cz + r * Math.sin(a)])
  }
  // two taller movable gate wings flanking the mouth
  const gateL: [number, number] = [pts[0][0] - 2.3, pts[0][1] - 0.4]
  const gateR: [number, number] = [pts[posts][0] - 2.1, pts[posts][1] + 0.8]
  const chain = [gateL, ...pts, gateR]
  for (let i = 0; i < chain.length; i++) {
    const h = i === 0 || i === chain.length - 1 ? 8.2 : 7.2
    const [x, z] = chain[i]
    tube(bag, 'cagePole', [x, h / 2, z], 0.055, h, { sides: 8 })
    if (i > 0) {
      const [px, pz] = chain[i - 1]
      const ph = i - 1 === 0 ? 8.2 : 7.2
      const segLen = Math.hypot(x - px, z - pz)
      bag.beam('cagePole', [px, ph - 0.1, pz], [x, h - 0.1, z], 0.04)
      bag.quad('meshGreen', [px, 0.15, pz], [x, 0.15, z], [x, h - 0.15, z], [px, ph - 0.15, pz], [0, 0, segLen / 1.4, (h - 0.3) / 1.4])
    }
  }
}

/** south D-end athletics mats: blue high-jump by z 0, big pole-vault near z -26, grey covered mat near (-58, 24) */
function southMats(bag: ClubBag) {
  // high jump mat near (-60.5, -1.8)
  bag.box('matRed', [-60.6, 0.16, -1.8], 2.7, 0.32, 4.5)
  bag.box('matBlue', [-60.6, 0.48, -1.8], 2.74, 0.34, 4.54)
  for (const z of [-4.1, 0.5]) {
    tube(bag, 'white', [-58.8, 1.2, z], 0.035, 2.4, { sides: 6 })
    bag.box('white', [-58.8, 0.04, z], 0.45, 0.08, 0.45)
  }

  // big pole vault landing mat near (-56.8, -25.8)
  bag.box('matRed', [-56.8, 0.24, -25.8], 4.5, 0.48, 5.8)
  bag.box('matBlue', [-56.8, 0.68, -25.8], 4.56, 0.42, 5.86)
  for (const x of [-58.8, -54.8]) {
    tube(bag, 'white', [x, 2.4, -22.6], 0.04, 4.8, { sides: 6 })
    bag.box('white', [x, 0.05, -22.6], 0.5, 0.1, 0.5)
  }

  // grey covered pole vault mat near (-57.6, 23.8) and dark runway from the blue strip
  flatRect(bag, 'runwayDark', -57.3, 9.0, -56.1, 20.6, Y_MARK)
  bag.box('matGreyDark', [-57.6, 0.22, 23.8], 5.1, 0.44, 6.2)
  bag.box('matGrey', [-57.6, 0.62, 23.8], 5.16, 0.38, 6.26)
  bag.box('matGrey', [-56.0, 0.44, 27.2], 2.2, 0.8, 1.2)
}

/** light-blue long jump strips along both straights with kerbed sand pits and takeoff boards */
function longJumps(bag: ClubBag) {
  // west straight: light-blue strip z = -52.8..-48.8 (under shelters to front wall), sand pits at both ends
  flatRect(bag, 'blueRubber', -26, -52.8, 30, -48.8, Y_LAYER, [26, 26])
  for (const [x0, x1, bx] of [[-36, -26, -24.8], [30, 38, 28.8]] as const) {
    flatRect(bag, 'kerb', x0 - 0.18, -52.58, x1 + 0.18, -48.62, Y_MARK)
    flatRect(bag, 'sand', x0, -52.4, x1, -48.8, Y_LINE - 0.002)
    flatRect(bag, 'line', bx - 0.12, -51.1, bx + 0.12, -49.9, Y_LINE)
  }

  // east straight: light-blue strip z = 47.6..49.5, sand pits at both ends
  flatRect(bag, 'blueRubber', -29, 47.6, 29, 49.5, Y_LAYER, [26, 26])
  for (const [x0, x1, bx] of [[-37, -29, -27.8], [29, 37, 27.8]] as const) {
    flatRect(bag, 'kerb', x0 - 0.18, 46.62, x1 + 0.18, 50.58, Y_MARK)
    flatRect(bag, 'sand', x0, 46.8, x1, 50.4, Y_LINE - 0.002)
    flatRect(bag, 'line', bx - 0.12, 47.9, bx + 0.12, 49.2, Y_LINE)
  }
}

export function buildTrack(bag: ClubBag) {
  const hole = lawnHole()

  // brick-red track oval + sprint pocket + D-end bases (uses rubber surface, world metres UV)
  bag.add('track', flatShape(bowlInside(), Y_TRACK, [hole], [1, 1]))

  // 8 concentric lane lines + white inner kerb
  bag.add('line', band([-1, 1].map((side) => ({
    paths: Array.from({ length: LANES + 1 }, (_, i) => {
      const w = i === 0 ? 0.11 : LINE_W
      return ovalPts(R_IN + i * LANE_W + (side * w) / 2, 56) as Path
    }),
    y: Y_LINE,
  }))))

  // the sprint straight runs on to the 100 m start line in the pocket, drawn from where it leaves the bend so the lanes never cross
  for (let i = 0; i <= LANES; i++) {
    const r = R_IN + i * LANE_W
    const from = TRK_N + clearOfBend(r, R_OUT)
    if (from < 67.3) lineSeg(bag, 'line', from, -r, 67.3, -r, LINE_W, Y_LINE)
  }
  // finish line (-32.7), 100 m start line (67.3), and staggered 400 m start ticks on the south curve
  lineSeg(bag, 'line', -32.7, -R_IN, -32.7, -R_OUT, 0.1, Y_LINE)
  lineSeg(bag, 'line', 67.3, -R_IN, 67.3, -R_OUT, 0.09, Y_LINE)
  for (let lane = 1; lane < LANES; lane++) {
    const r0 = R_IN + lane * LANE_W
    const r1 = r0 + LANE_W
    const measured = r0 + 0.2
    const angle = (2 * Math.PI * (measured - (R_IN + 0.3))) / measured
    lineSeg(bag, 'line', TRK_S - r0 * Math.sin(angle), -r0 * Math.cos(angle), TRK_S - r1 * Math.sin(angle), -r1 * Math.cos(angle), 0.06, Y_LINE)
  }

  // south D-end light-blue run-up strip at z = 4.5..9
  const sBlue0 = TRK_S - Math.sqrt(R_IN * R_IN - 4.5 * 4.5)
  const sBlue1 = TRK_S - Math.sqrt(R_IN * R_IN - 9 * 9)
  bag.add('blueRubber', flatShape([[-LAWN_X, 4.5], [sBlue0, 4.5], [sBlue1, 9], [-LAWN_X, 9]], Y_LAYER, [], [24, 24]))
  southMats(bag)

  // north D-end light-blue ground (z = 9..34) with a rounded hole for the red throwing apron around (65, 19)
  const aNorth = Math.acos((LAWN_X - TRK_N) / R_IN)
  const aEdge = Math.asin(10.6 / R_IN)
  const blueNorthOuter: [number, number][] = [
    [LAWN_X, 8.8],
    ...arcPts(TRK_N, R_IN - 0.08, aEdge, aNorth, 18),
    [LAWN_X, Math.sqrt(R_IN * R_IN - (LAWN_X - TRK_N) ** 2)],
  ]
  const throwHole: [number, number][] = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2
    return [65 + 5.2 * Math.cos(a), 19 + 4.4 * Math.sin(a)]
  })
  bag.add('blueRubber', flatShape(blueNorthOuter, Y_LAYER, [throwHole], [24, 24]))
  circleMark(bag, 65, 19, 1.35, true)
  throwingCage(bag)

  // north D-end two grass triangles with the brick-red path curving between them
  bag.add('infieldGrass', flatShape([
    [LAWN_X, -30.5], [69.0, -11.6], [63.2, -5.6], [LAWN_X, -2.2],
  ], Y_LAYER, [], [24, 24]))
  bag.add('infieldGrass', flatShape([
    [56.4, 6.2], [66.2, -2.5], [71.4, 8.0],
  ], Y_LAYER, [], [24, 24]))

  // two white shot-put rings in the north D-end
  circleMark(bag, 55.8, -29.5, 1.2, true)
  circleMark(bag, 55.8, 7.6, 1.2, true)

  // steeplechase water pit inside the north inner kerb near (75.6, 2)
  flatRect(bag, 'kerb', 73.6, 0.0, 77.6, 3.8, Y_MARK)
  flatRect(bag, 'water', 73.9, 0.3, 77.3, 3.5, Y_LINE - 0.002)
  flatRect(bag, 'waterDeep', 73.9, 0.3, 75.3, 3.5, Y_LINE - 0.001)
  bag.beam('white', [74.0, 0.91, 0.25], [74.0, 0.91, 3.55], 0.13, 0.13)
  for (const z of [0.3, 3.5]) bag.beam('white', [74.0, 0, z], [74.0, 0.96, z], 0.08)

  longJumps(bag)
}
