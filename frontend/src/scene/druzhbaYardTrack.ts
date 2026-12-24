import {
  arcPts, COV_WALL_Z, flatRect, flatShape, FRONT_D, INFIELD, lineSeg, ovalPts, PASS_NE, PASS_SE,
  R_IN, ringPt, samplesOf, trackShape, WEST_SEATS,
} from './druzhbaYardKit'
import type { ClubBag } from './minyorClubKit'

const Y_GRASS = -0.008
const Y_TRACK = 0.002
const Y_TECH = 0.008
const Y_LINE = 0.014

/** inset version of the shared LAWN outline (x = 40, r = 37) so infill grass overlaps cleanly underneath */
function lawnHole(): [number, number][] {
  const r = 36.8
  const north = arcPts(40, 0, r, -Math.PI / 2, Math.PI / 2, 24)
  const south = arcPts(-40, 0, r, Math.PI / 2, (3 * Math.PI) / 2, 24)
  return [...north, ...south]
}

/** outer boundary of the track tucked just behind the front wall and open into the NE/SE passage */
function bowlInside(): [number, number][] {
  const d = FRONT_D + 0.35
  const pts: [number, number][] = []
  const push = (slot: 'NW' | 'NE' | 'SE' | 'SW', s0: number, s1: number) => {
    for (const s of samplesOf(s0, s1, 2.2)) {
      const p = ringPt(slot, s, d, 0)
      pts.push([p[0], p[2]])
    }
  }
  push('NW', 0, 1)
  push('NE', 0, PASS_NE)
  // straight bridge across the mouth of the NE scoreboard passage
  const pN = ringPt('NE', PASS_NE, d + 0.6, 0)
  const pS = ringPt('SE', PASS_SE, d + 0.6, 0)
  pts.push([pN[0], pN[2]], [pS[0], pS[2]])
  push('SE', PASS_SE, 1)
  push('SW', 0, 1)
  return pts
}

/** white technical area outlines in front of each team shelter, stopping 1 m short of the touchline */
function technicalLines(bag: ClubBag) {
  const zTouch = -35.0
  const zBack = -44.6
  for (const [x0, x1] of [[-16.8, -6.8], [6.2, 16.8]] as const) {
    lineSeg(bag, 'line', x0, zTouch, x1, zTouch, 0.08, Y_LINE)
    lineSeg(bag, 'line', x0, zBack, x0, zTouch, 0.08, Y_LINE)
    lineSeg(bag, 'line', x1, zBack, x1, zTouch, 0.08, Y_LINE)
    lineSeg(bag, 'line', x0, zBack, x1, zBack, 0.07, Y_LINE)
  }
}

export function buildTrack(bag: ClubBag) {
  // continue grass behind both goals and along the straights out to the track inner curve
  const innerOval = ovalPts(R_IN + 0.25, 44)
  bag.add('infieldGrass', flatShape(innerOval, Y_GRASS, [lawnHole()], [28, 28]))

  // worn brown-grey cinder track oval with dusty NE end and ragged grassy fringes
  const trackHole = ovalPts(R_IN - 0.15, 44)
  bag.add('track', trackShape(bowlInside(), Y_TRACK, [trackHole]))

  // green synthetic technical zone turf between tunnel/shelters and the west touchline lawn
  const { x: [tx0, tx1], z: [tz0, tz1] } = INFIELD.technical
  flatRect(bag, 'techTurf', tx0, tz0 - 1.2, tx1, tz1 + 0.15, Y_TECH, [14, 14])
  // grass between the shelters and the covered stand's wall, and paved ways up both sides of that stand
  const wall = COV_WALL_Z - 0.3
  const [south, north] = [WEST_SEATS[0][1], WEST_SEATS[3][0]]
  flatRect(bag, 'infieldGrass', south, wall, north, -47.8, Y_GRASS, [28, 28])
  flatRect(bag, 'plaza', south, -60, WEST_SEATS[1][0], wall, Y_GRASS, [20, 20])
  flatRect(bag, 'plaza', WEST_SEATS[2][1], -60, north, wall, Y_GRASS, [20, 20])
  // narrow pale concrete apron tucked cleanly behind the shelters against the west stand wall
  flatRect(bag, 'concretePad', tx0 - 0.2, -48, tx1 + 0.2, tz0 - 0.8, Y_TECH - 0.002)

  technicalLines(bag)
}
