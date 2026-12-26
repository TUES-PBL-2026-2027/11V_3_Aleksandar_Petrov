import { CURVES, ENTRANCE_ROWS, FAR_STAIRS, RING, TIERS } from '../demo/ogosta'
import { pathPoint, rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import { stadium } from '../store'
import { type Bag, type P, polar, steps, type V } from './ivayloYardKit'
import { cheek, face, fence } from './ogostaYardKit'
import { badge, BLUE, board, CLUB, crestBoard, type Draw, euFlag, flag, RED, type Sheet, WHITE, write } from './ogostaYardTex'

const CONCRETE = 'concrete|#aaa69c'
const OLD = 'concrete|#8d897f'
/** outer walls glow a little, so they read at dusk */
const BACK = 'flat|#b0aca0'
const SHADOW = 'flat|#7a766c'
const FRAME = 'flat|#59606b'

const zAt = (d: number) => pathPoint(stadium.shape, 'S', 0.5, d).z

/** the real panels of the far wall, measured on the photo in its pixels, left to right from the pitch; companies are the club in their colours */
const UPPER: [string, number, number, Draw][] = [
  ['black', 42, 162, (g, w, h, crest, marks) => {
    board('МОНТАНА', WHITE, '#1c1e22', false, 'tall', 700)(g, w, h, crest, marks)
    g.fillStyle = '#f0c419'
    g.fillRect(0, h * 0.78, w, h * 0.22)
  }],
  ['amber', 163, 283, crestBoard('#e8a81c')],
  ['grey', 284, 408, board('1921', WHITE, '#5a5e66', false, 'serif', 700)],
  ['green', 409, 537, board('ПФК\nМОНТАНА', WHITE, '#1f8a44', false, 'soft')],
  ['wide', 538, 775, board('МОНТАНА', WHITE, '#b3232b', false, 'plain')],
  ['town', 856, 1122, (g, w, h, _, [arms]) => {
    g.fillStyle = WHITE
    g.fillRect(0, 0, w, h)
    badge(g, arms, w / 2, h * 0.36, h * 0.62)
    write(g, 'ОБЩИНА МОНТАНА', w / 2, h * 0.82, h * 0.19, w * 0.94, '#15171c', 'serif', 700)
  }],
  ['eu', 1123, 1207, euFlag],
  ['slate', 1208, 1480, board('МОНТАНА 1921', WHITE, '#2b2f36', false, 'condensed', 700)],
  ['plum', 1481, 1638, board('ФК\nМОНТАНА', WHITE, '#7a4a86', false, 'round', 700)],
  ['ring', 1639, 1798, crestBoard(WHITE)],
  ['teal', 1800, 1965, board('ПФК', WHITE, '#2c6f86', false, 'plain')],
  ['lime', 1968, 2135, board('1921', '#dfeec0', '#3e8a2a', false, 'round', 700)],
]
const LOWER: [string, number, number, Draw][] = [
  ['net', 42, 280, board('МОНТАНА', WHITE, '#45607a', false, 'round', 500)],
  ['pride', 281, 533, board('ГОРДОСТ НА\nСЕВЕРОЗАПАДА', RED, WHITE, false, 'soft', 700)],
  ['night', 535, 770, board('МОНТАНА 1921', '#17181c', WHITE, false, 'serif', 700)],
  ['fed', 856, 1118, (g, w, h, _, [, bfu]) => {
    g.fillStyle = '#131a33'
    g.fillRect(0, 0, w, h)
    badge(g, bfu, h * 0.55, h / 2, h * 0.76)
    const x = h + (w - h) / 2
    write(g, 'БЪЛГАРСКИ', x, h * 0.32, h * 0.3, w - h * 1.15, WHITE, 'condensed', 700)
    write(g, 'ФУТБОЛЕН СЪЮЗ', x, h * 0.71, h * 0.3, w - h * 1.15, WHITE, 'condensed', 700)
  }],
  ['small', 1121, 1204, crestBoard(WHITE)],
  ['field', 1207, 1474, board('ПФК МОНТАНА', '#cfe6b0', '#2f6b24', false, 'condensed', 700)],
  ['script', 1477, 1787, board('ФК МОНТАНА', '#17181c', WHITE, false, 'tall', 500)],
  ['depot', 1790, 2135, board('РЕГИОНАЛНО ДЕПО\nЗА ОТПАДЪЦИ · МОНТАНА', '#d8ecc4', '#2c3b26', false, 'condensed', 700)],
]
/** photo pixels to x in metres: the left end of the tall wall is at +30 */
const wallX = (px: number) => 30 - (px - 42) * 64 / 2093

export function buildFar(bag: Bag, boards: Sheet) {
  const t = TIERS.far
  // the stand's own frame runs from +x to -x
  const [x1, x0] = [FAR_STAIRS[0], FAR_STAIRS[FAR_STAIRS.length - 1]]
  const front = zAt(tierFront(t))
  const back = zAt(tierBack(t)) + 0.12
  face(bag, CONCRETE, [x0, front - 0.06], [x1, front - 0.06], -0.02, t.h0)
  for (let x = x1, i = 0; x > x0 + 1; i++) {
    const w = Math.min(4.6, x - x0)
    const [key, draw] = CLUB[i % CLUB.length]
    boards.put(bag, `f${key}`, [x - 0.03, 0.05, front - 0.1], [x - w + 0.03, 0.05, front - 0.1], 0.8, draw)
    x -= w
  }
  for (const x of [x0, x1]) cheek(bag, CONCRETE, (d) => [x, zAt(d)], t)
  face(bag, BACK, [x0, back], [x1, back], -0.05, tierTop(t) + 0.15)

  // the wall of boards: low along the whole length, two rows high in the middle
  const z = back + 0.3
  const put = (key: string, from: number, to: number, y: number, h: number, draw: Draw) =>
    boards.put(bag, `w${key}`, [from - 0.02, y, z], [to + 0.02, y, z], h, draw, 40)
  const sheetBack = (a: number, b: number, top: number) => {
    face(bag, 'flat|#8b9098', [a, z + 0.03], [b, z + 0.03], 1.6, top)
    for (let x = a + 0.1; x <= b; x += 3.2) {
      bag.box(FRAME, [x, top / 2, z + 0.18], 0.14, top, 0.14)
      bag.beam(FRAME, [x, top * 0.75, z + 0.2], [x, 0, z + 1.6], 0.09)
    }
  }
  for (const [a, b] of [[x0, -34], [30, x1]]) {
    sheetBack(a, b, 3.7)
    const n = Math.round((b - a) / 5.2)
    const w = (b - a) / n
    for (let i = 0; i < n; i++) put(`side${i % 2}`, a + w * (i + 1), a + w * i, 2.5, 1.15, board('ФК МОНТАНА', i % 2 ? WHITE : BLUE, i % 2 ? BLUE : WHITE, true))
  }
  sheetBack(-34, 30, 7.45)
  for (const [list, y, h] of [[LOWER, 2.75, 1.8], [UPPER, 4.6, 2.8]] as const) {
    for (const [key, from, to, draw] of list) put(key, wallX(from), wallX(to), y, h, draw)
  }
  put('flag', wallX(778), wallX(854), 2.75, 4.65, flag)
  // the dark strip with yellow words under the panels
  for (let x = 30; x > -33; x -= 8) put('strip', x, x - 8, 2.08, 0.62, board('МОНТАНА 1921 · МОНТАНА 1921', '#131416', '#f2c21a', false, 'plain'))

  // the pale blue camera cabin on legs, a steep little stair before it
  const [cx, cz] = [-7, z - 0.75]
  for (const dx of [-0.8, 0.8]) for (const dz of [-0.45, 0.45]) bag.box('flat|#7fa9c4', [cx + dx, 1.6, cz + dz], 0.1, 3.2, 0.1)
  bag.box('flat|#bcd5e2', [cx, 4.3, cz], 1.9, 2.2, 1.2)
  bag.box('flat|#7fa9c4', [cx, 5.47, cz - 0.15], 2.2, 0.12, 1.6)
  bag.box('glass', [cx, 4.6, cz - 0.62], 1.4, 0.8, 0.03)
  for (const dx of [1.1, 1.8]) {
    bag.beam('flat|#7fa9c4', [cx + dx, 3.2, cz - 0.3], [cx + dx, 1.8, cz - 1.8], 0.08)
    bag.beam('flat|#7fa9c4', [cx + dx, 4.1, cz - 0.3], [cx + dx, 2.7, cz - 1.8], 0.05)
  }
  for (let i = 0; i < 6; i++) bag.box('flat|#7fa9c4', [cx + 1.45, 3.15 - i * 0.26, cz - 0.4 - i * 0.26], 0.7, 0.05, 0.22)
  bag.box('flat|#7fa9c4', [cx + 1.2, 3.18, cz], 1, 0.08, 0.8)
}

/** the club banner lying over the bare steps */
const banner: Draw = (g, w, h, crest) => {
  g.fillStyle = '#77787c'
  g.fillRect(0, 0, w, h)
  badge(g, crest, w / 2, h * 0.3, w * 0.5)
  g.letterSpacing = `${w * 0.008}px`
  write(g, 'ФУТБОЛЕН КЛУБ', w / 2, h * 0.64, w * 0.088, w * 0.9, WHITE, 'round', 600)
  write(g, 'МОНТАНА 1921', w / 2, h * 0.8, w * 0.11, w * 0.92, WHITE, 'round', 600)
  g.letterSpacing = '0px'
}

const xyz = (deg: number, d: number, y: number): V => {
  const [x, z] = polar(deg, RING + d)
  return [x, y, z]
}
const ground = (d: number) => (deg: number): P => polar(deg, RING + d)

/** a wall round a bend, `d` metres behind the first row's circle */
function curved(bag: Bag, name: string, from: number, to: number, d: number, y0: number, y1: number) {
  const list = steps(from, to).map(ground(d))
  for (let i = 1; i < list.length; i++) face(bag, name, list[i - 1], list[i], y0, y1)
}

export function buildBend(bag: Bag, boards: Sheet) {
  const t = TIERS.bend
  const [from, to] = [CURVES.northWest[0], CURVES.bareEnd]
  const back = tierBack(t)
  const top = tierTop(t)
  // dark walls well inside, so the columns and slanted beams stand free before them
  curved(bag, SHADOW, from, to, back - 0.7, -0.05, top - 0.25)
  curved(bag, BACK, from, to, back + 0.08, top - 0.45, top + 0.05)
  for (const deg of steps(from, to, 4.2)) {
    bag.beam(BACK, xyz(deg, back, 0), xyz(deg, back, top - 0.3), 0.45)
    bag.beam(BACK, xyz(deg, back - 0.1, 2), xyz(deg, back - 2.2, top - 0.6), 0.3)
  }
  // ragged end wall at the bare end, a plain one at the other
  for (const [deg, lip] of [[from, 0.1], [to, 0.45]]) cheek(bag, BACK, (d) => polar(deg, RING + d), t, lip)
  for (let i = 0; i < 7; i++) {
    const d = rowDepth(t, i + 3.4)
    bag.box(OLD, xyz(to, d, rowHeight(t, i + 3) + 0.55), 0.35, 0.35 + (i * 37 % 5) / 10, 0.35)
  }
  // white mesh railing behind the last row, club panels instead along the bare part
  const rail = steps(from, CURVES.northWest[4], 5)
  for (let i = 1; i < rail.length; i++) fence(bag, xyz(rail[i - 1], back, top), xyz(rail[i], back, top), 1.2, WHITE, 1.6)
  const bare = steps(CURVES.northWest[4], to, 4.4)
  for (let i = 1; i < bare.length; i++) {
    const [a, b] = [xyz(bare[i - 1], back - 0.02, top), xyz(bare[i], back - 0.02, top)]
    const [key, draw] = CLUB[i % CLUB.length]
    boards.put(bag, `b${key}`, a, b, 1.2, draw)
    fence(bag, xyz(bare[i - 1], back + 0.06, top), xyz(bare[i], back + 0.06, top), 1.2, '#8d939c', 2)
  }

  // the banner, a touch above the step noses
  const lift = (d: number) => t.h0 + d / t.rowDepth * t.rise + 0.1
  const [c0, c1] = CURVES.cover
  const length = Math.hypot(back, lift(back) - lift(0))
  const width = (c1 - c0) * Math.PI / 180 * (RING + back / 2)
  const [u0, v0, u1, v1] = boards.uv('banner', width, length, banner, 64)
  const list = steps(c0, c1, 1)
  for (let i = 1; i < list.length; i++) {
    const u = (k: number) => u0 + (u1 - u0) * k / (list.length - 1)
    bag.quad('panel', xyz(list[i - 1], 0, lift(0)), xyz(list[i], 0, lift(0)), xyz(list[i], back, lift(back)), xyz(list[i - 1], back, lift(back)), [u(i - 1), v0, u(i), v1])
  }

  // the old way in: dark treads between two concrete side walls, and its mouth in the front wall
  const [e0, e1] = CURVES.entrance
  const wide = steps(e0, e1, 2)
  for (let r = 0; r < ENTRANCE_ROWS; r++) {
    const [d0, d1, y] = [rowDepth(t, r), rowDepth(t, r + 1), rowHeight(t, r) + 0.02]
    for (let i = 1; i < wide.length; i++) {
      bag.quad(SHADOW, xyz(wide[i - 1], d0, y), xyz(wide[i], d0, y), xyz(wide[i], d1, y), xyz(wide[i - 1], d1, y))
      bag.quad(SHADOW, xyz(wide[i - 1], d0 - 0.02, y - t.rise), xyz(wide[i], d0 - 0.02, y - t.rise), xyz(wide[i], d0 - 0.02, y), xyz(wide[i - 1], d0 - 0.02, y))
    }
    for (const deg of [e0, e1]) bag.beam(CONCRETE, xyz(deg, d0, y + 0.2), xyz(deg, d1, y + 0.2), 0.28, 0.6)
  }
  curved(bag, SHADOW, e0, e1, tierFront(t) - 0.1, 0.6, t.h0)
  curved(bag, CONCRETE, e0, e1, tierFront(t) - 0.14, -0.02, 0.6)

  // yellow tube barriers low on the bare steps and yellow rails up the end
  const yellow = 'flat|#d8b52a'
  for (let deg = c1 + 3; deg < to - 3; deg += 6) {
    const [a, b] = [deg, deg + 3.2]
    const y = rowHeight(t, 1)
    for (const s of [a, b]) bag.beam(yellow, xyz(s, rowDepth(t, 1.5), y), xyz(s, rowDepth(t, 1.5), y + 1), 0.09)
    bag.beam(yellow, xyz(a, rowDepth(t, 1.5), y + 1), xyz(b, rowDepth(t, 1.5), y + 1), 0.09)
  }
  for (const deg of [to - 1.2, to - 5]) {
    bag.beam(yellow, xyz(deg, 0.3, t.h0 + 1), xyz(deg, back - 0.3, top + 1), 0.08)
    for (let r = 0; r < t.rows; r += 2) bag.beam(yellow, xyz(deg, rowDepth(t, r + 0.3), rowHeight(t, r)), xyz(deg, rowDepth(t, r + 0.3), rowHeight(t, r) + 1.1), 0.08)
  }
}

export function buildSteel(bag: Bag) {
  const t = TIERS.steel
  const [from, to] = [CURVES.south[0], CURVES.south[3]]
  const back = tierBack(t)
  const top = tierTop(t)
  curved(bag, 'flat|#5a6274', from, to, back - 0.8, -0.05, top - 0.3)
  const posts = steps(from, to, 3.2)
  posts.forEach((deg, i) => {
    bag.beam(FRAME, xyz(deg, back, 0), xyz(deg, back, top), 0.14)
    bag.beam(FRAME, xyz(deg, back, top - 0.3), xyz(deg, back - 0.8, top - 1.4), 0.09)
    if (i) {
      bag.beam(FRAME, xyz(posts[i - 1], back, 0), xyz(deg, back, top - 0.4), 0.07)
      bag.beam(FRAME, xyz(posts[i - 1], back, top * 0.5), xyz(deg, back, top * 0.5), 0.07)
      fence(bag, xyz(posts[i - 1], back, top), xyz(deg, back, top), 1.1, '#aab0ba', 1.6)
    }
  })
  for (const deg of [from, to]) {
    cheek(bag, 'flat|#5a6274', (d) => polar(deg, RING + d), t, -0.05)
    for (let r = 0; r < t.rows; r += 3) bag.beam(FRAME, xyz(deg, rowDepth(t, r), 0), xyz(deg, rowDepth(t, r), rowHeight(t, r) + 1), 0.09)
    bag.beam(FRAME, xyz(deg, 0, t.h0 + 1), xyz(deg, back, top + 1), 0.07)
  }
  // the first block has only bare grey benches
  const benches = steps(CURVES.south[0] + 0.5, CURVES.south[1] - 0.9, 2.5)
  for (let r = 0; r < t.rows; r++) {
    for (let i = 1; i < benches.length; i++) {
      const [d, y] = [rowDepth(t, r) + 0.55, rowHeight(t, r) + 0.42]
      bag.beam('flat|#8f9298', xyz(benches[i - 1], d, y), xyz(benches[i], d, y), 0.26, 0.06)
      bag.beam(FRAME, xyz(benches[i], d, y - 0.42), xyz(benches[i], d, y), 0.06)
    }
  }
}
