import { BENDS, mainTerrace, ticha } from '../demo/ticha'
import { pathPoint, rowDepth, rowHeight, tierFront } from '../stadium/geometry'
import { band, type Path } from './band'
import { type Bag, BACK, railing, TOP, type V, WALK } from './tichaMainKit'

const { shape } = ticha
const FRONT = tierFront(mainTerrace)
const THICK = 0.3

/** a point of one of the two ends: `u` along it, `d` metres behind the ring line */
type At = (u: number, d: number) => [x: number, z: number]

/** the terrace's own steps from u0 to u1, never deeper than `depth(u)` nor higher than the last row that fits in it */
function steps(at: At, us: number[], depth: (u: number) => number) {
  const last = (u: number) => Math.ceil((depth(u) - mainTerrace.d0) / mainTerrace.rowDepth - 1e-6) - 1
  const line = (d: number, row: number) => ({
    paths: [us.map((u): [number, number, number] => [...at(u, Math.min(d, depth(u))), rowHeight(mainTerrace, Math.min(row, last(u)))])],
    y: 0,
  })
  const foot = { paths: [us.map((u) => at(u, FRONT))], y: 0 }
  const rows = [foot, line(FRONT, 0)]
  for (let r = 0; r < mainTerrace.rows; r++) {
    rows.push(line(rowDepth(mainTerrace, r + 1), r))
    if (r < mainTerrace.rows - 1) rows.push(line(rowDepth(mainTerrace, r + 1), r + 1))
  }
  return band(rows)
}

/** a wall between two floor lines, both faces and the top */
export function wall(bag: Bag, inner: [number, number][], outer: [number, number][], base: (i: number) => number, top: (i: number) => number) {
  const line = (p: [number, number][], y: (i: number) => number): Path => p.map(([x, z], i) => [x, z, y(i)])
  const rows = [line(inner, base), line(inner, top), line(outer, top), line(outer, base)]
  bag.add('white', band(rows.map((paths) => ({ paths: [paths], y: 0 }))))
}

/** the white half steps of a stair over `rows` rows, `width` wide round u */
function stair(bag: Bag, at: At, u: number, width: number, rows: number) {
  for (let r = 0; r < rows - 1; r++) {
    const [a, b] = [at(u, rowDepth(mainTerrace, r + 1) - 0.19), at(u, rowDepth(mainTerrace, r + 1) + 0.01)]
    const y = rowHeight(mainTerrace, r) + mainTerrace.rise / 4
    bag.beam('white', [a[0], y, a[1]], [b[0], y, b[1]], width, mainTerrace.rise / 2)
  }
}

// past the last seats on the right: bare steps narrowing towards the lawn wall
const at: At = (s, d) => {
  const p = pathPoint(shape, 'NE', s, d)
  return [p.x, p.z]
}
const span = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n)
/** the white wall steps in by three rows where the top rows stop */
const STEP = rowDepth(mainTerrace, 9)
const END = rowDepth(mainTerrace, 5)
const eased = (s: number) => Math.max(0, (s - BENDS.mainRight) / (1 - BENDS.mainRight))
export const rightDepth = (s: number) => STEP + (END - STEP) * eased(s)
/** the height of the ground behind the white wall */
export const rightGround = (s: number) => WALK + (2.2 - WALK) * eased(s)

function right(bag: Bag) {
  const bare = span(BENDS.mainRight, 1, 20)
  bag.add('bare', steps(at, bare, rightDepth))
  const ss = [...span(BENDS.mainRightTop, BENDS.mainRight, 4), ...bare.slice(1)]
  const inner = ss.map((s) => at(s, rightDepth(s)))
  const top = (i: number) => rightGround(ss[i]) + 0.45
  // the wall stands on the last row under it
  wall(bag, inner, ss.map((s) => at(s, rightDepth(s) + THICK)), () => 0, top)
  const coping = ss.map((s, i): V => { const [x, z] = at(s, rightDepth(s) + THICK / 2); return [x, top(i), z] })
  railing(bag, 'white', coping.slice(0, 5))
  railing(bag, 'green', coping.slice(4).filter((_, i) => i % 4 === 0))
  // the face where the three top rows end, and the railing across the top of it
  const side = (d: number) => at(BENDS.mainRightTop, d)
  const across: [number, number][] = [side(STEP), side(BACK)]
  const beyond = [STEP, BACK].map((d) => at(BENDS.mainRightTop + 0.014, d))
  wall(bag, across, beyond, () => 3.4, () => WALK + 0.45)
  railing(bag, 'white', across.map(([x, z]): V => [x, WALK + 0.45, z]))
  // the end of the bare steps: its side face, a white stair and a small gate at the foot
  const profile: [number, number][] = [[FRONT, mainTerrace.h0]]
  for (let r = 0; r < 5; r++) profile.push([rowDepth(mainTerrace, r), rowHeight(mainTerrace, r)], [rowDepth(mainTerrace, r + 1), rowHeight(mainTerrace, r)])
  const face = (y: (p: [number, number]) => number): Path => profile.map((p) => [...at(1, p[0]), y(p)])
  bag.add('white', band([{ paths: [face(() => 0)], y: 0 }, { paths: [face((p) => p[1])], y: 0 }]))
  stair(bag, at, 0.95, 1.6, 6)
  const gate = (d: number, up: number): V => { const [x, z] = at(1.02, d); return [x, up, z] }
  for (const d of [FRONT - 0.1, FRONT + 1.6]) bag.beam('white', gate(d, 0), gate(d, 2), 0.14)
  for (const y of [0.3, 1.1, 1.8]) bag.beam('white', gate(FRONT - 0.1, y), gate(FRONT + 1.6, y), 0.06)
  for (let k = 1; k < 9; k++) bag.beam('white', gate(FRONT - 0.1 + k * 0.19, 0.3), gate(FRONT - 0.1 + k * 0.19, 1.8), 0.025)
  // the outer stair down beside the wall, with its green railing
  const out = (s: number, d: number): V => { const [x, z] = at(s, rightDepth(s) + d); return [x, rightGround(s) + 0.03, z] }
  const flights = span(BENDS.mainRight, 1, 44)
  for (const s of flights) bag.beam('concrete', out(s, 2.1), out(s, 3.7), 0.3, 0.07)
  railing(bag, 'green', flights.filter((_, i) => i % 4 === 0).map((s) => out(s, 3.8)))
}

/** the white wall along the edge of the lawn, on to the visitors' terrace */
export const LAWN_WALL: [number, number][] = [[74.8, -28.4], [76, -27], [78, -23], [80.5, -17], [82, -11], [83, -6], [84, 0], [83.5, 9]]
/** the line `d` metres outside it */
const outside = (d: number) => LAWN_WALL.map(([x, z], i): [number, number] => {
  const [a, b] = [LAWN_WALL[Math.max(0, i - 1)], LAWN_WALL[Math.min(LAWN_WALL.length - 1, i + 1)]]
  const length = Math.hypot(b[0] - a[0], b[1] - a[1])
  return [x + (d * (b[1] - a[1])) / length, z - (d * (b[0] - a[0])) / length]
})
const LAWN_HIGH = 1.6

function lawnWall(bag: Bag) {
  wall(bag, LAWN_WALL, outside(THICK), () => 0, () => LAWN_HIGH)
  railing(bag, 'white', outside(THICK / 2).map(([x, z]): V => [x, LAWN_HIGH, z]))
  // the club's board on the stretch the photos show a banner on
  const face = outside(-0.02).slice(1, 6)
  const line = (y: number): Path => face.map(([x, z]) => [x, z, y])
  const g = band([{ paths: [line(0.25)], y: 0 }, { paths: [line(1.4)], y: 0 }])
  const uv = g.getAttribute('uv')
  let long = 0
  for (let i = 0; i < uv.count; i++) long = Math.max(long, uv.getX(i))
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / long, uv.getY(i) > 0.01 ? 1 : 0)
  bag.add('banner', g)
}

// past the seats on the left the terrace runs straight on: green steps, a white stair and its side wall
const corner = pathPoint(shape, 'NW', BENDS.mainLeft, 0)
/** u metres along the tangent from where the seats end */
export const leftAt: At = (u, d) => [corner.x + corner.nx * d + corner.nz * u, corner.z + corner.nz * d - corner.nx * u]
export const LEFT = { green: 7.5, end: 9.3 }

function left(bag: Bag) {
  bag.add('paint', steps(leftAt, [0, LEFT.green], () => BACK))
  bag.add('white', steps(leftAt, [LEFT.green, LEFT.end], () => BACK))
  stair(bag, leftAt, (LEFT.green + LEFT.end) / 2, LEFT.end - LEFT.green - 0.2, mainTerrace.rows)
  const d = [FRONT, BACK]
  wall(bag, d.map((x) => leftAt(LEFT.end, x)), d.map((x) => leftAt(LEFT.end + 0.25, x)), () => 0, (i) => (i ? TOP + 0.9 : mainTerrace.h0 + 0.9))
  const rail = d.map((x, i): V => { const [a, b] = leftAt(LEFT.end + 0.12, x); return [a, i ? TOP + 0.9 : mainTerrace.h0 + 0.9, b] })
  railing(bag, 'green', rail)
}

export function buildEnds(bag: Bag) {
  right(bag)
  lawnWall(bag)
  left(bag)
}
