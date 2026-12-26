import { Vector2 } from 'three'
import { ROOF, newStand } from '../demo/huvepharmaArena'
import { slotLength } from '../stadium/geometry'
import { stadium } from '../store'
import { FENCE_DOORS } from './huvepharmaShared'
import { COLUMN, type Parts, type Stand, TOP_BACK, axes, h0, rake, rise, rowDepth, rows, tread } from './huvepharmaStandsKit'
import type { Kit } from './standKit'

const portal = newStand.portal!
/** the entrance floor is the tread of row 6, from its front edge */
const FLOOR = { y: h0 + portal.row * rise, front: portal.row * rowDepth }
/** where the rows over the entrance begin, and the underside they hang */
const OVER = { row: portal.row + portal.rows, fascia: rise + 0.25 }
const over = { back: OVER.row * rowDepth, y: h0 + OVER.row * rise - OVER.fascia }
const soffit = (back: number) => over.y + (back - over.back) * ((rows - 1) * rise + h0 - OVER.fascia - over.y) / (TOP_BACK - over.back)
/** the concourse behind: its back wall under the roof edge and its ceiling */
const REAR = { back: ROOF.back - 0.05, ceiling: 8 }
const BOXES_X = [[-50, -43], [-36, -30], [-29.3, -22.5], [-15.5, -2], [5.3, 18], [25.5, 32], [32.7, 38.5], [45.5, 51.5]]
const STREET_BOX = { out: 3.7, from: 4, to: 8 }
const FENCE = { back: -0.12, top: 4.4, bay: 2, doorHigh: 3.2 }
export const SIGN_LABELS = 6

function entrance(k: Kit, p: Parts, centre: number) {
  // cream walls slanting with the rake, then tucked under the rows over the slot
  const outline: [number, number][] = [
    [FLOOR.front, FLOOR.y - 0.02], [FLOOR.front, rake(FLOOR.front) + 1],
    [over.back - 0.03, rake(over.back) + 1], [over.back - 0.02, over.y - 0.02],
    [TOP_BACK, soffit(TOP_BACK) - 0.03], [COLUMN.back, soffit(TOP_BACK) - 0.03], [COLUMN.back, FLOOR.y - 0.02],
  ]
  for (const side of [-1, 1]) {
    p.mesh.cream.push(k.prism(outline, centre + side * (portal.half - 0.08) - 0.1, 0.2))
    p.box.darkRail.push(k.beam([centre + side * (portal.half - 0.08), rake(FLOOR.front) + 1.04, FLOOR.front], [centre + side * (portal.half - 0.08), rake(over.back) + 1.04, over.back - 0.05], 0.14, 0.08))
  }
  p.box.concrete.push(k.box(centre, FLOOR.y - 0.08, (FLOOR.front + 0.02 + COLUMN.back) / 2, 2 * portal.half + 0.02, 0.16, COLUMN.back - FLOOR.front - 0.02))
  p.box.cream.push(k.box(centre, over.y - 0.22, over.back + 0.2, 2 * portal.half - 0.3, 0.46, 0.44))
  // the rail across row 6, one stair wide past the slot on both sides, open in the middle
  const reach = portal.half + portal.stair
  const rail = FLOOR.front + 0.08
  for (const side of [-1, 1]) {
    for (const lift of [0.6, 1.1]) p.box.darkRail.push(k.beam([centre + side * 0.6, FLOOR.y + lift, rail], [centre + side * reach, FLOOR.y + lift, rail], 0.05))
    for (const at of [0.6, 1.7, 2.8, reach]) p.box.darkRail.push(k.box(centre + side * at, FLOOR.y + 0.55, rail, 0.05, 1.12, 0.05))
  }
  p.mesh.door.push(k.card([centre + 0.6, FLOOR.y + 1.15, REAR.back - 0.14], 1.4, 2.3))
  p.box.cream.push(k.box(centre + 0.6, FLOOR.y + 1.2, REAR.back - 0.09, 1.7, 2.45, 0.06))
}

function behindLastRow(k: Kit, p: Parts, { id, half }: Stand) {
  const columns = axes(half)
  if (id === 'G') {
    // open between the columns, with a steel rail
    const y = tread(TOP_BACK)
    for (const lift of [0.6, 1.1]) p.box.galv.push(k.box(0, y + lift, TOP_BACK - 0.05, 2 * half - 0.2, 0.05, 0.05))
    for (let x = -half + 0.15; x < half; x += 1.5) p.box.galv.push(k.box(x, y + 0.55, TOP_BACK - 0.05, 0.05, 1.12, 0.05))
    return
  }
  // a closed wall of panels between the columns: dark on Б, pale on В
  const list = id === 'B' ? p.box.panel : p.box.cream
  const [from, to] = [soffit(TOP_BACK) - 0.05, 12.9]
  const edges = [-half, ...columns, half]
  edges.slice(1).forEach((b, i) => {
    const a = edges[i]
    if (b - a < 0.6) return
    const n = Math.max(1, Math.round((b - a) / 3.4))
    const w = (b - a) / n
    for (let j = 0; j < n; j++) list.push(k.box(a + (j + 0.5) * w, (from + to) / 2, COLUMN.back - 0.2, w - 0.03, to - from, 0.1))
  })
}

function street(k: Kit, p: Parts, { id, half }: Stand) {
  const wall = REAR.back
  const len = 2 * half - 0.04
  // the concourse: floor, ceiling and the wall that closes it
  const depth = wall - TOP_BACK
  for (const y of [FLOOR.y - 0.08, REAR.ceiling]) p.box.concrete.push(k.box(0, y - (y < REAR.ceiling ? 0.01 : 0), TOP_BACK + 0.02 + depth / 2, len, 0.14, depth))
  p.box.dark.push(k.box(0, (FLOOR.y + REAR.ceiling) / 2, wall, len, REAR.ceiling - FLOOR.y + 0.2, 0.1))
  // under the rows both ends are closed down to the ground
  for (const side of [-1, 1]) {
    p.mesh.concrete.push(k.prism([
      [0.05, 0], [wall + 0.04, 0], [wall + 0.04, REAR.ceiling + 0.08], [TOP_BACK, REAR.ceiling + 0.08],
      [TOP_BACK, tread(TOP_BACK) - newStand.fascia],
    ], side * (half - 0.11) - 0.1, 0.2))
  }
  const ground = FLOOR.y - 0.2
  if (id !== 'V') {
    p.box.concrete.push(k.box(0, ground / 2, wall, len, ground, 0.1))
    return
  }
  // the softly lit glass ground floor, the dark skin and band over it, and the white frames on every axis
  p.mesh.lit.push(k.quad(
    [[-half, 0.02, wall + 0.04], [half, 0.02, wall + 0.04], [half, ground, wall + 0.04], [-half, ground, wall + 0.04]],
    [new Vector2(-half, 0), new Vector2(half, 0), new Vector2(half, ground), new Vector2(-half, ground)],
  ))
  p.box.dark.push(k.box(0, 10.6, COLUMN.back + 0.42, len, 5.2, 0.1))
  p.box.dark.push(k.box(0, 12.3, wall, len + 0.1, 2.6, 0.12))
  p.box.white.push(k.box(0, 10.9, wall + 0.02, len + 0.2, 0.22, 0.42))
  p.box.white.push(k.box(0, ground + 0.1, wall + 0.06, len + 0.2, 0.22, 0.3))
  for (const along of axes(half)) p.box.white.push(k.box(along, 6.85, wall + 0.2, 0.34, 13.7, 0.34))
  // the boxes are placed by world x, which runs against `along` on this side
  for (const [from, to] of BOXES_X) {
    const [along, w] = [-(from + to) / 2, to - from]
    const mid = wall + STREET_BOX.out / 2
    p.box.dark.push(k.box(along, (STREET_BOX.from + STREET_BOX.to) / 2, mid, w, STREET_BOX.to - STREET_BOX.from, STREET_BOX.out))
    p.box.white.push(k.box(along, STREET_BOX.to + 0.08, mid + 0.06, w + 0.24, 0.16, STREET_BOX.out + 0.1))
    for (const side of [-1, 1]) p.box.column.push(k.box(along + side * (w / 2 - 0.25), STREET_BOX.from / 2, wall + STREET_BOX.out - 0.25, 0.25, STREET_BOX.from, 0.25))
  }
}

/** glass between steel posts on both end walls, climbing with the rake */
function endRails(k: Kit, p: Parts, half: number) {
  const n = Math.ceil(TOP_BACK / 2)
  for (const side of [-1, 1]) {
    const along = side * (half - 0.08)
    for (let i = 0; i <= n; i++) {
      const back = 0.05 + (i * (TOP_BACK - 0.1)) / n
      const [low, top] = [tread(back), rake(back) + 1.62]
      p.box.galv.push(k.box(along, (low + top) / 2, back, 0.09, top - low, 0.09))
    }
    const [a, b] = [0.05, TOP_BACK - 0.05]
    p.mesh.glass.push(k.quad([[along, rake(a) + 0.08, a], [along, rake(b) + 0.08, b], [along, rake(b) + 1.55, b], [along, rake(a) + 1.55, a]]))
    p.box.galv.push(k.beam([along, rake(a) + 1.6, a], [along, rake(b) + 1.6, b], 0.07))
  }
}

/** the away fans' glass fence with its doors */
function fence(k: Kit, p: Parts, half: number) {
  const { back, top, bay, doorHigh } = FENCE
  const { at: doors, width: door } = FENCE_DOORS
  const pane = (a: number, b: number, low: number) => p.mesh.glass.push(k.quad([[a, low, back], [b, low, back], [b, top, back], [a, top, back]]))
  const n = Math.round((2 * half) / bay)
  const posts = Array.from({ length: n + 1 }, (_, i) => -half + 0.06 + (i * (2 * half - 0.12)) / n)
    .filter((x) => doors.every((c) => Math.abs(x - c) > door / 2 + 0.25))
  const edges = [...posts, ...doors.flatMap((c) => [c - door / 2, c + door / 2])].sort((a, b) => a - b)
  for (const x of posts) {
    p.box.galv.push(k.box(x, (h0 - 0.16 + top + 0.08) / 2, back, 0.05, top + 0.24 - h0, 0.1))
  }
  edges.slice(1).forEach((b, i) => {
    const a = edges[i]
    const isDoor = doors.some((c) => Math.abs((a + b) / 2 - c) < door / 2)
    pane(a + 0.06, b - 0.06, isDoor ? doorHigh + 0.1 : h0 + 0.04)
    p.box.galv.push(k.box((a + b) / 2, top, back, b - a, 0.04, 0.06))
  })
  for (const c of doors) {
    for (const side of [-1, 1]) p.box.galv.push(k.box(c + (side * door) / 2, (top + 0.08) / 2, back, 0.06, top + 0.08, 0.1))
    for (const y of [0.08, 1.1, doorHigh]) p.box.galv.push(k.box(c, y, back, door, 0.05, 0.08))
    p.box.galv.push(k.box(c, doorHigh / 2, back, 0.04, doorHigh, 0.06))
    pane(c - door / 2 + 0.06, c + door / 2 - 0.06, 0.12)
  }
}

/** a block number on the column over the middle of each block */
function signs(k: Kit, p: Parts, { id, slot, half }: Stand) {
  const length = slotLength(stadium.shape, slot, 0)
  const columns = axes(half)
  for (const block of stadium.blocks.filter((b) => b.slot === slot && b.id.startsWith(`${id}-`))) {
    const mid = ((block.s0 + block.s1) / 2 - 0.5) * length
    const along = columns.reduce((best, x) => (Math.abs(x - mid) < Math.abs(best - mid) ? x : best))
    const label = Number(block.label) - 1
    p.mesh.signs.push(k.card([along, 11.9, COLUMN.back - COLUMN.d / 2 - 0.02], 0.7, 1.1, 0, [label / SIGN_LABELS, (label + 1) / SIGN_LABELS]))
  }
}

export function buildBody(k: Kit, p: Parts, stand: Stand) {
  for (const centre of stand.entrances) entrance(k, p, centre)
  behindLastRow(k, p, stand)
  street(k, p, stand)
  endRails(k, p, stand.half)
  signs(k, p, stand)
  if (stand.id === 'G') fence(k, p, stand.half)
}
