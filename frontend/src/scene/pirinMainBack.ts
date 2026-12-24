import { ShapeUtils, BufferGeometry, Float32BufferAttribute, Vector2 } from 'three'
import { STAIRS, TIERS } from '../demo/pirin'
import { pathPoint, rowDepth, rowHeight, tierBack, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import type { Bag, P, V } from './ivayloYardKit'
import { hillHeight } from './pirinYardHill'
import { board, DARK, FRONT, GREEN, hoops, LEFT, PALE, RIGHT, SPANS, WHITE, z } from './pirinMainStand'
import { uvOf, type Picture } from './pirinMainTex'

const { main } = TIERS
const [BACK, TOP] = [tierBack(main), tierTop(main)]
/** the road behind the top row ends here; the bank falls from it to the ground at FOOT */
const ROAD = { end: -68, foot: -70 }
const GRASS = 'land|#4c6136'
const STONE = 'concrete|#a5a29a'
const WALL = 'flat|#a4a79f'
const BANK = 'land|#4d5a30'

interface Step { x0: number; x1: number; rows: number }
/** the first block's highest rows start further along: its concrete steps down to the left */
function steps(): Step[] {
  const block = stadium.blocks.find((b) => b.id === 'A-1')!
  const x = (s: number) => pathPoint(stadium.shape, 'N', s, 0).x
  const cuts = block.cutouts!.map((c) => ({ x0: x(c.s0), x1: x(c.s1), rows: main.rows - c.rows })).sort((a, b) => a.x0 - b.x0)
  return [...cuts, { x0: cuts[cuts.length - 1].x1, x1: RIGHT, rows: main.rows }]
}

/** a flat piece of the plane x, from a (d, y) outline */
function section(bag: Bag, mat: string, x: number, outline: [d: number, y: number][], normal?: V) {
  const tris = ShapeUtils.triangulateShape(outline.map(([d, y]) => new Vector2(d, y)), []).flat()
  // a given normal is for a face seen from -x, so it has to be wound that way too
  if (normal) tris.reverse()
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(tris.flatMap((i) => [x, outline[i][1] + 0.008, z(outline[i][0])]), 3))
  g.setAttribute('uv', new Float32BufferAttribute(tris.flatMap((i) => outline[i]), 2))
  g.computeVertexNormals()
  if (normal) g.getAttribute('normal').array.set(tris.flatMap(() => normal))
  bag.add(mat, g)
}
const FOOT = -ROAD.foot + z(0)
const END = -ROAD.end + z(0)
/** behind the stepped rows the ground climbs to the hill */
const hillAt = (x: number) => hillHeight(x, ROAD.end)
/** how far back the ground behind `rows` rows stays level */
const level = (rows: number) => (rows === main.rows ? -ROAD.end + z(0) : rowDepth(main, rows) + 1.6)

/** the closed end of the stand in the plane x, `rows` rows high */
function side(bag: Bag, x: number, rows: number) {
  const outline: [d: number, y: number][] = [[FRONT - 0.13, 0], [FRONT - 0.13, main.h0]]
  for (let r = 0; r < rows; r++) {
    outline.push([rowDepth(main, r + 1), rowHeight(main, r)])
    if (r < rows - 1) outline.push([rowDepth(main, r + 1), rowHeight(main, r + 1)])
  }
  outline.push([level(rows), rowHeight(main, rows - 1)])
  if (rows < main.rows) outline.push([END, hillAt(x)], [END, 0])
  else outline.push([FOOT, 0])
  section(bag, WALL, x, outline)
  // a white edge up the rows, none along the grass
  for (let i = 2; i < 2 * rows + 2; i++) bag.beam('flat|#c6c8c1', [x, outline[i - 1][1], z(outline[i - 1][0])], [x, outline[i][1], z(outline[i][0])], 0.14)
}

/** the upright end of a step's path over the one below it */
function rise(bag: Bag, x: number, below: number, rows: number) {
  const [y0, y1, d, back] = [rowHeight(main, below - 1), rowHeight(main, rows - 1), rowDepth(main, rows), rows < main.rows ? level(rows) + main.rowDepth : END]
  section(bag, WALL, x, [[rowDepth(main, below), 0], [rowDepth(main, below), y0], [d, y0], [d, y1], [back, y1], [back, 0]])
}

/** a level strip from x0 to x1 between two z */
const strip = (bag: Bag, mat: string, x0: number, x1: number, y: number, z0: number, z1: number) =>
  bag.quad(mat, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1])
const bank = (bag: Bag, x0: number, x1: number, y: number, at: number) =>
  bag.quad(BANK, [x0, 0, ROAD.foot], [x1, 0, ROAD.foot], [x1, y, at], [x0, y, at])

function ground(bag: Bag) {
  const list = steps()
  list.forEach(({ x0, x1, rows }, i) => {
    const from = i ? x0 : LEFT
    const y = rowHeight(main, rows - 1)
    const d = rowDepth(main, rows)
    if (rows < main.rows) {
      // the stair path right behind the steps; the grass comes up through its back in one smooth slope
      strip(bag, STONE, from, x1, y, z(d), z(level(rows) + main.rowDepth))
      bag.quad(BANK, [from, hillAt(from), ROAD.end], [x1, hillAt(x1), ROAD.end], [x1, y, z(level(rows) + main.rowDepth)], [from, i ? y - main.rise : y, z(level(rows))])
      if (i) rise(bag, from, list[i - 1].rows, rows)
    } else {
      strip(bag, 'concrete|#b0ada3', from, x1, y, z(BACK), z(BACK + 1.6))
      strip(bag, 'mark|#8c8375', from, x1, y, z(BACK + 1.6), ROAD.end + 0.8)
      strip(bag, GRASS, from, x1, y, ROAD.end + 0.8, ROAD.end)
      bank(bag, from, x1, y, ROAD.end)
      rise(bag, from, list[i - 1].rows, rows)
    }
  })
  side(bag, LEFT, list[0].rows)
  side(bag, RIGHT, main.rows)
  SPANS.forEach(([x0, x1], i) => {
    const full = list[list.length - 1].x0
    hoops(bag, PALE, i ? x0 : full, x1, TOP, z(BACK - 0.08))
  })
}

/** the stewards' little towers at the head of two stairs, leaning out at the top */
function cabins(bag: Bag) {
  for (const x of [STAIRS.x[1], STAIRS.x[4]]) {
    const at = z(BACK + 0.9)
    const [b, t, y0, y1, y2] = [0.52, 0.65, TOP, TOP + 1, TOP + 2.2]
    const half = (y: number) => b + (t - b) * (y - y0) / (y2 - y0)
    const corner = (sx: number, sz: number, y: number): V => [x + sx * half(y), y, at + sz * half(y)]
    const faces: [number, number][][] = [[[-1, 1], [1, 1]], [[1, 1], [1, -1]], [[1, -1], [-1, -1]], [[-1, -1], [-1, 1]]]
    faces.forEach(([[ax, az], [cx, cz]], i) => {
      bag.quad(i % 2 ? WHITE : GREEN, corner(ax, az, y0), corner(cx, cz, y0), corner(cx, cz, y1), corner(ax, az, y1))
      bag.quad(i ? WHITE : 'glass', corner(ax, az, y1), corner(cx, cz, y1), corner(cx, cz, y2), corner(ax, az, y2))
      bag.beam(GREEN, corner(ax, az, y0), corner(ax, az, y2), 0.06)
    })
    bag.box(GREEN, [x, y2 + 0.05, at], 2 * t + 0.14, 0.1, 2 * t + 0.14)
    for (const s of [-1, 1]) {
      const px = x + s * (half(y1 + 0.6) + 0.03)
      bag.quad('panel', [px, y1 + 0.3, at + s * 0.3], [px, y1 + 0.3, at - s * 0.3], [px, y1 + 0.9, at - s * 0.3], [px, y1 + 0.9, at + s * 0.3], uvOfCrest)
    }
  }
}
const uvOfCrest = uvOf('crest')

/** the media cabin on posts behind the middle block */
function media(bag: Bag) {
  const [floor, front, back] = [TOP + 0.8, -62.4, -67]
  const slab = (x0: number, x1: number, mat: string, y: number, h: number) => bag.box(mat, [(x0 + x1) / 2, y, (front + back) / 2], x1 - x0, h, front - back)
  slab(-10, 3.5, 'flat|#3a403d', floor - 0.1, 0.2)
  for (const x of [-9.8, -6.5, -3, 0.3, 3.3]) for (const at of [front - 0.2, back + 0.2]) bag.box(DARK, [x, (TOP + floor) / 2, at], 0.14, floor - TOP, 0.14)
  // open part: a slanted corrugated roof on steel
  const roof = (x: number, t: number): V => [x, floor + 2.75 - 0.45 * t, front + 0.3 + (back - front - 0.3) * t]
  bag.quad('flat|#dfe3e2', roof(-10.3, 0), roof(-3, 0), roof(-3, 1), roof(-10.3, 1))
  for (let x = -10.2; x <= -3.05; x += 0.6) bag.beam(DARK, drop(roof(x, 0)), drop(roof(x, 1)), 0.06, 0.09)
  for (const t of [0, 0.5, 1]) bag.beam(DARK, drop(roof(-10.3, t), 0.14), drop(roof(-3, t), 0.14), 0.09)
  for (const x of [-9.9, -6.5, -3.1]) for (const t of [0.06, 0.94]) bag.beam(DARK, [x, floor, roof(x, t)[2]], drop(roof(x, t), 0.12), 0.09)
  bag.wall('flat|#8b938f', [[-10, back], [-3, back]], floor, floor + 1.4)
  // glazed box
  const glass: P[] = [[-3, back], [-3, front - 0.1], [0.3, front - 0.1], [0.3, back], [-3, back]]
  bag.wall('glass', glass, floor, floor + 2.3)
  for (const [x, at] of [...glass, [-1.35, front - 0.1]]) bag.box(WHITE, [x, floor + 1.15, at], 0.1, 2.3, 0.1)
  slab(-3.05, 0.35, WHITE, floor + 2.36, 0.12)
  // television: a dark flat roof on posts
  slab(0.3, 3.7, DARK, floor + 2.15, 0.14)
  for (const x of [0.45, 3.4]) for (const at of [front - 0.15, back + 0.15]) bag.box(DARK, [x, floor + 1.05, at], 0.08, 2.1, 0.08)
  bag.wall('flat|#8b938f', [[0.3, back], [3.5, back]], floor, floor + 1.1)
  const boards: [Picture, number, number, number][] = [['crestPanel', -10, -8.6, 1.05], ['media', -8.45, -3.15, 1.05], ['road', -3, 0.3, 0.8], ['tv', 0.3, 3.5, 0.8]]
  for (const [key, x0, x1, h] of boards) {
    const y = floor + 0.95 - h
    board(bag, key, (x0 + x1) / 2, y, front, x1 - x0, h)
    bag.wall(GREEN, [[x0, front - 0.03], [x1, front - 0.03]], y, y + h)
  }
  for (const x of [-8.52, -3.07]) bag.box(WHITE, [x, floor + 0.45, front + 0.03], 0.12, 1.15, 0.1)
  for (const x of [-10, 3.5]) bag.wall(GREEN, [[x, front], [x, back]], floor, floor + 0.95)
}
const drop = ([x, y, at]: V, by = 0.06): V => [x, y - by, at]

function flags(bag: Bag) {
  const at = -67.5
  const cloth: Picture[] = ['flagCrest', 'flagBg', 'flagBlue', 'flagName', 'flagYear']
  const poles = [-13, -11.2, -9.4, -7.6, -5.8, -4.6, 4, 5.75, 7.5, 9.25, 11]
  poles.forEach((x, i) => {
    bag.box('flat|#c9cecd', [x, TOP + 3.5, at], 0.09, 7, 0.09)
    const key = cloth[i]
    if (!key) return
    board(bag, key, x + 0.45, TOP + 3.4, at, 0.72, 3.55)
    bag.wall(WHITE, [[x + 0.09, at - 0.03], [x + 0.81, at - 0.03]], TOP + 3.4, TOP + 6.95)
    bag.box(DARK, [x + 0.45, TOP + 6.98, at], 0.86, 0.05, 0.05)
  })
}

export function buildBack(bag: Bag) {
  ground(bag)
  cabins(bag)
  media(bag)
  flags(bag)
}
