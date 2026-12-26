import { BOX, PLATFORM_ROWS, TUNNEL } from '../demo/ogosta'
import { pathPoint, rowDepth, rowHeight, tierBack, tierFront } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { type Bag, type P, steps } from './ivayloYardKit'
import { cheek, face, fence } from './ogostaYardKit'
import { badge, BLUE, board, CLUB, RED, type Sheet, WHITE, write, type Draw } from './ogostaYardTex'

/** z of a point `d` metres behind the main stand's first row */
export const mainZ = (d: number) => pathPoint(stadium.shape, 'N', 0.5, d).z
const xAt = (s: number) => pathPoint(stadium.shape, 'N', s, 0).x
const BLOCKS = stadium.blocks.filter((b) => b.slot === 'N').map((b) => ({ x0: xAt(b.s0), x1: xAt(b.s1), t: b.profile, label: b.label, id: b.id })).sort((a, b) => a.x0 - b.x0)
const [WEST, EAST] = [BLOCKS[0], BLOCKS[BLOCKS.length - 1]]
const FRONT = mainZ(tierFront(WEST.t))
const WALL = WEST.t.h0
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV']
const CONCRETE = 'concrete|#bdbab1'
const DARKBLUE = 'flat|#1d3566'

function frontage(bag: Bag, boards: Sheet) {
  const [x0, x1] = [WEST.x0, EAST.x1]
  for (const [a, b] of [[x0, TUNNEL[0]], [TUNNEL[1], x1]]) {
    face(bag, CONCRETE, [a, FRONT + 0.1], [b, FRONT + 0.1], -0.02, WALL)
    bag.box(CONCRETE, [(a + b) / 2, WALL, FRONT], b - a, 0.08, 0.3)
    fence(bag, [a, WALL, FRONT + 0.02], [b, WALL, FRONT + 0.02], 1.3)
    const n = Math.round((b - a) / 4.4)
    const w = (b - a) / n
    for (let i = 0; i < n; i++) {
      const [key, draw] = i % 2 ? CLUB[0] : CLUB[1 + (i >> 1) % (CLUB.length - 1)]
      boards.put(bag, `m${key}`, [a + w * i + 0.03, 0.14, FRONT + 0.14], [a + w * (i + 1) - 0.03, 0.14, FRONT + 0.14], 0.92, draw)
    }
  }
  for (const block of BLOCKS) {
    const text = block.id.startsWith('A-') ? `Сектор А · Блок ${ROMAN[Number(block.label) - 1]}` : block.id === 'VIPS-1' ? 'ВИП Юг' : 'ВИП Север'
    const x = (block.x0 + block.x1) / 2
    boards.put(bag, text, [x - 0.8, 1.42, FRONT + 0.09], [x + 0.8, 1.42, FRONT + 0.09], 0.32, board(text, WHITE, '#1a2c55', false, 'plain', 700), 130)
  }
  // thin rails up both ends of the stand
  for (const [x, t] of [[x0 + 0.1, WEST.t], [x1 - 0.1, EAST.t]] as const) {
    fence(bag, [x, t.h0, mainZ(t.d0)], [x, rowHeight(t, t.rows), mainZ(tierBack(t))], 1, '#c9ccd2', 1.8)
  }
}

/** back walls, end walls and the grass bank behind */
function closing(bag: Bag) {
  cheek(bag, CONCRETE, (d) => [WEST.x0, mainZ(d)], WEST.t)
  cheek(bag, CONCRETE, (d) => [EAST.x1, mainZ(d)], EAST.t)
  const bank = (a: number, b: number, t: TierProfile) => {
    const back = mainZ(tierBack(t)) - 0.15
    const top = rowHeight(t, t.rows - 1) + 0.6
    face(bag, 'flat|#97938a', [a, back], [b, back], -0.05, top)
    bag.quad('land|#55683f', [a, 3, back - 0.02], [b, 3, back - 0.02], [b, -0.03, -62.6], [a, -0.03, -62.6])
    for (const x of [a, b]) bag.quad('land|#4c5c39', [x, -0.05, back - 0.02], [x, 3, back - 0.02], [x, -0.03, -62.6], [x, -0.05, -62.6])
  }
  for (const block of BLOCKS) {
    // the box covers the middle
    for (const [a, b] of [[block.x0, Math.min(block.x1, BOX.x[0])], [Math.max(block.x0, BOX.x[1]), block.x1]]) if (b - a > 0.2) bank(a, b, block.t)
  }
  // the blocks run past one another by a row: close the step, and the stair slots between them
  for (let i = 1; i < BLOCKS.length; i++) {
    const [a, b] = [BLOCKS[i - 1], BLOCKS[i]]
    const deep = a.t.rows > b.t.rows ? a.t : b.t
    if (a.t.rows !== b.t.rows) face(bag, CONCRETE, [b.x0, mainZ(tierBack(a.t)) - 0.15], [b.x0, mainZ(tierBack(b.t)) - 0.15], -0.05, rowHeight(deep, deep.rows - 1) + 0.6)
  }
  // the platform beside the way out
  const vip = BLOCKS.find((b) => b.id === 'VIPN-2')!
  const z = mainZ(rowDepth(vip.t, PLATFORM_ROWS))
  fence(bag, [TUNNEL[1], rowHeight(vip.t, PLATFORM_ROWS - 1), z], [BOX.x[1], rowHeight(vip.t, PLATFORM_ROWS - 1), z], 0.9)

  // plain quarter-round steps past the north end
  const [cx, cz] = [EAST.x1 + 0.1, mainZ(0)]
  const ring = (r: number, deg: number): P => [cx + r * Math.cos(deg * Math.PI / 180), cz + r * Math.sin(deg * Math.PI / 180)]
  for (let i = 0; i < 10; i++) {
    const [r0, r1, y] = [0.8 + i * 0.77, 0.8 + (i + 1) * 0.77, WALL + i * 0.3]
    const list = steps(-90, 0, 9)
    for (let k = 1; k < list.length; k++) {
      const [a, b] = [ring(r0, list[k - 1]), ring(r0, list[k])]
      const [c, d] = [ring(r1, list[k]), ring(r1, list[k - 1])]
      face(bag, CONCRETE, a, b, -0.05, y)
      bag.quad(CONCRETE, [a[0], y, a[1]], [b[0], y, b[1]], [c[0], y, c[1]], [d[0], y, d[1]])
      if (i === 9) face(bag, 'flat|#b0aca0', d, c, -0.05, y)
    }
    for (const deg of [-90, 0]) face(bag, CONCRETE, ring(r0, deg), ring(r1, deg), -0.05, y)
  }
}

function tunnel(bag: Bag) {
  const [a, b] = TUNNEL
  const sides = BLOCKS.filter((x) => !x.id.startsWith('A-'))
  cheek(bag, CONCRETE, (d) => [a, mainZ(d)], sides[0].t)
  cheek(bag, CONCRETE, (d) => [b, mainZ(d)], sides[1].t)
  const back = mainZ(tierBack(sides[0].t))
  const x = (a + b) / 2
  bag.box(CONCRETE, [x, 0, (back + FRONT + 1.4) / 2], b - a, 0.06, FRONT + 1.4 - back)
  // dark blue cover out to the front wall, a short drop at its mouth
  bag.box(DARKBLUE, [x, 2.45, FRONT - 1.9], b - a + 0.3, 0.14, 4.4)
  bag.box(DARKBLUE, [x, 2.25, FRONT + 0.27], b - a + 0.3, 0.3, 0.06)
  for (const px of [a + 0.05, b - 0.05]) bag.box(DARKBLUE, [px, 1.2, FRONT + 0.2], 0.1, 2.4, 0.1)
  for (let i = 0; i < 6; i++) bag.box(CONCRETE, [x, (i + 1) * 0.1, back + 3 - i * 0.4 - 0.2], b - a - 0.05, (i + 1) * 0.2, 0.4)
  face(bag, 'flat|#d9d7cf', [a, back + 0.6], [b, back + 0.6], -0.05, 3.6)
  face(bag, 'flat|#33466b', [x - 0.7, back + 0.62], [x + 0.7, back + 0.62], 1.2, 3.2)
}

const sign: Draw = (g, w, h, crest) => {
  g.fillStyle = WHITE
  g.fillRect(0, 0, w, h)
  for (const side of [0, 1]) {
    for (const [colour, y] of [[RED, 0.34], [BLUE, 0.54]] as const) {
      g.fillStyle = colour
      g.fillRect(side ? w * 0.84 : 0, h * y, w * 0.16, h * 0.14)
    }
    badge(g, crest, side ? w * 0.82 : w * 0.18, h / 2, h * 0.92)
  }
  write(g, 'ФУТБОЛЕН КЛУБ', w / 2, h * 0.23, h * 0.27, w * 0.5, '#1a2c55')
  write(g, 'МОНТАНА', w / 2, h * 0.67, h * 0.62, w * 0.54, BLUE)
}

function box(bag: Bag, boards: Sheet) {
  const [x0, x1] = BOX.x
  const [zb, zf] = BOX.z
  const [cx, w] = [(x0 + x1) / 2, x1 - x0]
  const white = 'flat|#e6e7ea'
  bag.box(white, [cx, 3.5, (zb + zf) / 2], w, 0.2, zf - zb)
  face(bag, white, [x0, zf], [x1, zf], 3.6, 4.55)
  face(bag, 'glass', [x0, zf - 0.45], [x1, zf - 0.45], 4.55, 6.45)
  bag.box(white, [cx, 4.56, zf - 0.22], w, 0.06, 0.5)
  for (let i = 0; i <= 10; i++) bag.box(white, [x0 + 0.04 + (w - 0.08) * i / 10, 5.5, zf - 0.4], 0.08, 1.9, 0.08)
  bag.box(white, [cx, 5.9, zf - 0.41], w, 0.06, 0.04)
  face(bag, white, [x0, zf - 0.45], [x1, zf - 0.45], 6.45, 7.35)
  face(bag, white, [x0, zb], [x1, zb], -0.05, 7.35)
  for (const x of [x0, x1]) {
    face(bag, white, [x, zb], [x, zf - 0.45], -0.05, 7.35)
    face(bag, white, [x, zf - 0.45], [x, zf], 3.6, 4.55)
    face(bag, 'glass', [x + (x === x0 ? -0.02 : 0.02), zf - 3], [x + (x === x0 ? -0.02 : 0.02), zf - 0.9], 4.8, 6.3)
  }
  // posts down to the rows
  for (const x of [x0 + 0.1, x0 + w / 3, x1 - w / 3, x1 - 0.1]) {
    if (x > TUNNEL[0] && x < TUNNEL[1]) continue
    bag.box(white, [x, 1.8, zf - 0.08], 0.14, 3.6, 0.14)
  }
  for (const x of [x0 + 0.1, x1 - 0.1]) bag.box(white, [x, 5.5, zf - 0.08], 0.12, 3.8, 0.12)
  // rusty sheet roof out to the front, and the club's board along it
  const front = zf + 1.1
  bag.box('flat|#8a5a43', [cx, 7.45, (zb - 0.2 + front) / 2], w + 0.6, 0.14, front - zb + 0.2)
  for (let x = x0; x <= x1; x += 0.8) bag.box('flat|#74482f', [x, 7.54, (zb - 0.2 + front) / 2], 0.08, 0.05, front - zb + 0.2)
  boards.put(bag, 'box', [x0 - 0.3, 6.27, front + 0.02], [x1 + 0.3, 6.27, front + 0.02], 1.25, sign, 96)
  face(bag, white, [x0 - 0.3, front - 0.01], [x1 + 0.3, front - 0.01], 6.27, 7.52)
}

function shelters(bag: Bag, boards: Sheet) {
  const blue = 'flat|#1b3a7c'
  for (const [x0, x1, word] of [[-8.5, TUNNEL[0] - 0.05, 'ДОМАКИНИ'], [TUNNEL[1] + 0.05, 10, 'ГОСТИ']] as const) {
    const [zb, zf, cx] = [FRONT + 0.22, FRONT + 1.5, (x0 + x1) / 2]
    face(bag, blue, [x0, zb], [x1, zb], 0, 1.75)
    bag.quad(blue, [x0, 1.78, zb], [x1, 1.78, zb], [x1, 1.55, zf + 0.15], [x0, 1.55, zf + 0.15])
    bag.box('flat|#2a3550', [cx, 0.45, zb + 0.4], x1 - x0 - 0.3, 0.1, 0.45)
    for (const [x, out] of [[x0, -1], [x1, 1]] as const) {
      bag.quad(blue, [x, 0, zb], [x, 0, zf], [x, 1.55, zf], [x, 1.75, zb])
      const px = x + out * 0.02
      boards.put(bag, word, [px, 1.05, out > 0 ? zf - 0.1 : zb + 0.1], [px, 1.05, out > 0 ? zb + 0.1 : zf - 0.1], 0.28, board(word, WHITE, '#1b3a7c', false, 'plain', 700), 130)
    }
  }
}

export function buildStand(bag: Bag, boards: Sheet) {
  frontage(bag, boards)
  closing(bag)
  tunnel(bag)
  box(bag, boards)
  shelters(bag, boards)
}
