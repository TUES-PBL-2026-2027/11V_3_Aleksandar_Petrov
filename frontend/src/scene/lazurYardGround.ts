import { TURNS } from '../demo/lazur'
import { EAST, flatRect, flatShape, GROUND, polar, stations, tube, WEST, type Curve } from './lazurYardKit'
import type { ClubBag, V } from './minyorClubKit'

/** the strip's outer edge: the two ends and the front walls of the long stands */
const STRIP = { west: -60.5, east: 61, north: -44.2, south: 42.3 }
const LAWN = { x: 57.7, z: 39.2 }

/** the yard between the strip and a curve's front wall, closed to the end of each long stand */
function yard(c: Curve, a0: number, a1: number, inner: number, northEnd: number, southEnd: number): [number, number][] {
  const arc = stations(a0, a1, c.front, 3).map((a): [number, number] => {
    const [x, , z] = polar(c, c.front + 0.1, a, 0)
    return [x, z]
  })
  return [[inner, STRIP.north], [northEnd, STRIP.north], ...arc, [southEnd, STRIP.south], [inner, STRIP.south]]
}

/** a goal on its posts, mouth towards `face` along x or z; `lying` drops it on its back */
function goal(bag: ClubBag, x: number, z: number, width: number, axis: 'x' | 'z', face: 1 | -1, lying = false) {
  const p = (along: number, y: number, back: number): V => {
    const [h, b] = lying ? [0.08, y] : [y, back]
    return axis === 'x' ? [x - face * b, h, z + along] : [x + along, h, z - face * b]
  }
  const w = width / 2
  for (const side of [-w, w]) {
    bag.beam('white', p(side, 0, 0), p(side, 2, 0), 0.1)
    bag.beam('white', p(side, 2, 0), p(side, 2, 0.8), 0.06)
    bag.beam('white', p(side, 2, 0.8), p(side, 0, 1.4), 0.06)
    bag.beam('white', p(side, 0.03, 0), p(side, 0.03, 1.4), 0.06)
  }
  bag.beam('white', p(-w, 2, 0), p(w, 2, 0), 0.1)
  bag.beam('white', p(-w, 0.03, 1.4), p(w, 0.03, 1.4), 0.06)
}

/** a blue steel frame, a clear curved roof and two rows of seats, open to the pitch */
function shelter(bag: ClubBag, x0: number, x1: number) {
  const curve = [[-42.1, 1.62], [-42.6, 1.88], [-43.2, 1.95], [-43.75, 1.75], [-43.95, 1.2]]
  curve.slice(1).forEach(([z, y], i) => {
    const [pz, py] = curve[i]
    bag.quad('clear', [x0, py, pz], [x1, py, pz], [x1, y, z], [x0, y, z])
  })
  for (let x = x0; x <= x1; x += 2) {
    curve.slice(1).forEach(([z, y], i) => bag.beam('frame', [x, curve[i][1], curve[i][0]], [x, y, z], 0.07))
    bag.beam('frame', [x, 0, -43.95], [x, 1.2, -43.95], 0.08)
    bag.beam('frame', [x, 0, -42.1], [x, 1.62, -42.1], 0.08)
  }
  bag.beam('frame', [x0, 1.62, -42.1], [x1, 1.62, -42.1], 0.08)
  for (let x = x0 + 0.4; x < x1 - 0.2; x += 0.62) {
    bag.box('seat', [x, 0.45, -43.3], 0.5, 0.08, 0.45)
    bag.box('seat', [x, 0.75, -43.55], 0.5, 0.55, 0.08)
  }
  bag.box('frame', [(x0 + x1) / 2, 0.22, -43.35], x1 - x0, 0.36, 0.12)
}

export function buildGround(bag: ClubBag) {
  // the pale kerb round the lawn and the red strip outside it
  for (const s of [-1, 1]) {
    flatRect(bag, 'kerb', -LAWN.x - 0.25, s * LAWN.z, LAWN.x + 0.25, s * (LAWN.z + 0.25), -0.006)
    flatRect(bag, 'kerb', s * LAWN.x, -LAWN.z, s * (LAWN.x + 0.25), LAWN.z, -0.006)
  }
  const outline = (y: number, ...p: [number, number][]) => bag.add('strip', flatShape(p, y))
  const [ix, iz] = [LAWN.x + 0.25, LAWN.z + 0.25]
  outline(-0.02, [STRIP.west, STRIP.north], [STRIP.east, STRIP.north], [STRIP.east, -iz], [STRIP.west, -iz])
  outline(-0.02, [STRIP.west, iz], [STRIP.east, iz], [STRIP.east, STRIP.south], [STRIP.west, STRIP.south])
  outline(-0.02, [STRIP.west, -iz], [-ix, -iz], [-ix, iz], [STRIP.west, iz])
  outline(-0.02, [ix, -iz], [STRIP.east, -iz], [STRIP.east, iz], [ix, iz])
  for (const x of [-46, -27, 27, 45]) flatRect(bag, 'line', x, STRIP.north + 0.3, x + 0.08, -iz - 0.2, -0.012)
  for (const x of [-30, 33]) flatRect(bag, 'line', x, iz + 0.2, x + 0.08, STRIP.south - 0.3, -0.012)

  bag.add('gravel', flatShape(yard(WEST, -TURNS.westNorth, TURNS.westSouth, STRIP.west, -64.4, -65.4), -0.032))
  bag.add('gravel', flatShape(yard(EAST, -TURNS.eastNorth, TURNS.eastSouth, STRIP.east, 64.9, 65.4), -0.032))
  // the drive runs on through the gate, then ramps down to the ground outside
  flatRect(bag, 'asphalt', STRIP.east, -8.8, 86.6, 9.4, -0.022)
  flatRect(bag, 'asphalt', 86.6, -2.2, 102, 3, -0.022)
  bag.quad('asphalt', [102, -0.022, 4.5], [105, GROUND + 0.07, 4.5], [105, GROUND + 0.07, -3.8], [102, -0.022, -3.8])
  flatRect(bag, 'asphalt', 105, -5, 110, 6, GROUND + 0.07)

  // grey pavement out to where the shared plaza takes over
  const ring: [number, number][] = [[30, -15, -90], [30, 15, 0], [-30, 15, 90], [-30, -15, 180]].flatMap(([cx, cz, from]) =>
    Array.from({ length: 13 }, (_, i): [number, number] => {
      const a = (from + i * 7.5) * Math.PI / 180
      return [cx + 73.4 * Math.cos(a), cz + 73.4 * Math.sin(a)]
    }))
  bag.add('pavement', flatShape(ring, GROUND + 0.045))

  for (const [x0, x1] of [[-17.6, -5.6], [6, 18]]) {
    flatRect(bag, 'mat', x0, -43.9, x1, -39.4, -0.012)
    shelter(bag, x0, x1)
  }

  // the small artificial pitch and the sand square behind the west goal
  flatRect(bag, 'turf', -82.5, -20.8, -63.5, 19.4, -0.018)
  for (const [x0, z0, x1, z1] of [[-81.8, -20.1, -64.2, -20], [-81.8, 18.6, -64.2, 18.7], [-81.8, -20, -81.7, 18.6], [-64.3, -20, -64.2, 18.6], [-81.7, -0.75, -64.3, -0.65]]) {
    flatRect(bag, 'line', x0, z0, x1, z1, -0.01)
  }
  goal(bag, -73, -19.4, 5, 'z', 1)
  goal(bag, -73, 18, 5, 'z', -1)
  flatRect(bag, 'sand', -74, 23, -69, 28, -0.016)
  // the training goals: one tipped on the gravel, one standing
  goal(bag, -73, -29.5, 7.3, 'z', 1, true)
  goal(bag, 63.2, -20.5, 7.3, 'x', -1)
  // the old white benches heaped by the wall
  for (let i = 0; i < 9; i++) {
    const [x, z, y] = [76.4 + (i % 3) * 1.9, 10.4 + (i % 2) * 0.6 + Math.floor(i / 3) * 1.4, 0.2 + (i % 2) * 0.28]
    bag.beam('white', [x, y, z], [x + 1.2, y + 0.12, z + 2.4], 0.5, 0.08)
    bag.beam('steel', [x + 0.2, 0, z + 0.4], [x + 0.2, y, z + 0.4], 0.08)
  }
  for (const [x, z] of [[-63.8, 38.4], [-63, 40], [-62.2, 41.5]]) {
    tube(bag, 'white', [x, 5.5, z], 0.06, 11, { sides: 6 })
  }
}
