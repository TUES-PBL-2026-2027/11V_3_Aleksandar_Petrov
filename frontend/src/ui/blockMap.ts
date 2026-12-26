import { SLOTS, pathPoint, rowDepth, rowHeight, slotLength } from '../stadium/geometry'
import type { Block, Stadium } from '../stadium/types'

export interface StripCell {
  block: Block
  colStart: number
  colEnd: number
  rowStart: number
  rowEnd: number
}

export interface StandMap {
  rows: number
  tracks: number[]
  minWidth: number
  cells: StripCell[]
}

const EPS = 0.5

/** a stand's blocks rolled out into a line: where each one starts and ends in metres, left to right as seen from the pitch */
function unroll(stadium: Stadium, standId: string) {
  const stand = stadium.stands.find((s) => s.id === standId)!
  const byId = new Map(stadium.blocks.map((b) => [b.id, b]))
  const blocks = stand.blockIds.map((id) => byId.get(id)!)

  // cumulative clockwise distance around the bowl midline (left-to-right as seen from the pitch)
  const midD = blocks.reduce((sum, b) => sum + b.profile.d0 + (b.profile.rows * b.profile.rowDepth) / 2, 0) / blocks.length
  const offsets = new Map<typeof SLOTS[number], number>()
  let ring = 0
  for (const slot of SLOTS) {
    offsets.set(slot, ring)
    ring += slotLength(stadium.shape, slot, midD)
  }

  const raw = blocks.map((block) => {
    const base = offsets.get(block.slot)!
    const len = slotLength(stadium.shape, block.slot, midD)
    return { block, u0: base + block.s0 * len, u1: base + block.s1 * len }
  })

  // unwrap across the largest empty gap around the ring so stands crossing NW -> N stay contiguous
  const sorted = [...raw].sort((a, b) => a.u0 - b.u0)
  let maxGap = -1
  let splitAfter = sorted[sorted.length - 1].u1
  for (let i = 0; i < sorted.length; i++) {
    const end = sorted[i].u1
    const nextStart = i + 1 < sorted.length ? sorted[i + 1].u0 : sorted[0].u0 + ring
    const gap = nextStart - end
    if (gap > maxGap) {
      maxGap = gap
      splitAfter = i + 1 < sorted.length ? sorted[i + 1].u0 : sorted[0].u0
    }
  }
  return raw.map(({ block, u0, u1 }) => {
    const shift = u0 + EPS < splitAfter ? ring : 0
    return { block, u0: u0 + shift - splitAfter, u1: u1 + shift - splitAfter }
  })
}

/** the point on the steps halfway along a stand, not counting its gaps, and halfway between its first and last row */
export function standCentre(stadium: Stadium, standId: string): [number, number, number] {
  const items = unroll(stadium, standId)
  const cuts = items.flatMap(({ u0, u1 }) => [u0, u1]).sort((a, b) => a - b)
  const covering = (u: number) => items.filter(({ u0, u1 }) => u0 <= u && u <= u1)
  const parts = cuts.slice(1).map((to, i) => [cuts[i], to]).filter(([from, to]) => to > from && covering((from + to) / 2).length)
  let left = parts.reduce((sum, [from, to]) => sum + to - from, 0) / 2
  const [from, to] = parts.find(([from, to]) => (left -= to - from) <= 1e-6)!
  const here = covering((from + to) / 2)
  const u = to + left
  const back = ({ profile }: Block) => rowDepth(profile, profile.rows)
  const d = (Math.min(...here.map(({ block }) => block.profile.d0)) + Math.max(...here.map(({ block }) => back(block)))) / 2
  const off = ({ block }: typeof here[number]) => Math.max(block.profile.d0 - d, d - back(block), 0)
  const { block, u0, u1 } = here.reduce((best, item) => (off(item) < off(best) ? item : best))
  const { profile, slot, s0, s1 } = block
  const p = pathPoint(stadium.shape, slot, s0 + (s1 - s0) * (u - u0) / (u1 - u0), d)
  return [p.x, rowHeight(profile, Math.max(0, Math.min(profile.rows, (d - profile.d0) / profile.rowDepth))), p.z]
}

/** how much wider than in real life a block may get to close a gap beside it */
const STRETCH = 1.8
/** px a cell needs for its text */
const ROOM = { plain: 56, vip: 64, soldOut: 88 }

/** lays out a stand's blocks into a 2D grid matching their real left-to-right and upper/lower positions */
export function buildStandMap(stadium: Stadium, standId: string): StandMap {
  const items = unroll(stadium, standId)
  // a block that runs a little past its neighbour's start meets it halfway
  for (const a of items) for (const b of items) {
    if (Math.abs(a.block.profile.d0 - b.block.profile.d0) < EPS && a.u0 < b.u0 && b.u0 < a.u1 && a.u1 < b.u1) a.u1 = b.u0 = (a.u1 + b.u0) / 2
  }

  // a block stands one level above the highest one between it and the pitch
  const between = (a: typeof items[number], b: typeof items[number]) =>
    b.block.profile.d0 < a.block.profile.d0 - EPS && Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) > EPS
  const level = (item: typeof items[number]): number =>
    Math.max(-1, ...items.filter((other) => between(item, other)).map(level)) + 1
  const roles = items.map((item) => ({ item, level: level(item), above: items.filter((other) => between(other, item)).map(level) }))
  const rows = Math.max(...roles.map((role) => role.level)) + 1

  // deduplicated horizontal break-points give shared vertical grid lines between upper and lower decks
  const rawCuts = items.flatMap(({ u0, u1 }) => [u0, u1]).sort((a, b) => a - b)
  const cuts: number[] = []
  for (const c of rawCuts) {
    if (!cuts.length || c - cuts[cuts.length - 1] > EPS) cuts.push(c)
  }
  const cutIndex = (u: number) => cuts.reduce((best, c, i) => (Math.abs(c - u) < Math.abs(cuts[best] - u) ? i : best), 0)

  // drop any empty gap track between disconnected slots
  const active: { from: number; to: number; width: number }[] = []
  for (let i = 0; i < cuts.length - 1; i++) {
    const mid = (cuts[i] + cuts[i + 1]) / 2
    if (items.some(({ u0, u1 }) => u0 <= mid && mid <= u1)) {
      active.push({ from: i, to: i + 1, width: cuts[i + 1] - cuts[i] })
    }
  }

  // map original cut indices onto active column numbers (1-based for CSS Grid)
  const colOf = (startCut: number, endCut: number) => {
    const first = active.findIndex((t) => t.from >= startCut)
    let last = first
    for (let i = first; i < active.length && active[i].to <= endCut; i++) last = i
    return [first + 1, last + 2] as const
  }

  // keep single-row tracks gently clamped so narrow corner blocks stay legible alongside wide straight blocks
  const avg = active.reduce((s, t) => s + t.width, 0) / active.length
  const tracks = active.map((t) =>
    rows === 1 ? Math.max(0.75, Math.min(1.45, t.width / avg)) : t.width,
  )
  const totalWeight = tracks.reduce((s, w) => s + w, 0)

  // the pitch is at the bottom; with nothing above it a block reaches the top
  const cells: StripCell[] = roles.map(({ item, level, above }) => {
    const [colStart, colEnd] = colOf(cutIndex(item.u0), cutIndex(item.u1))
    return { block: item.block, colStart, colEnd, rowStart: above.length ? rows - Math.min(...above) + 1 : 1, rowEnd: rows - level + 1 }
  })

  // a block with nothing beside it in its row grows over the gap
  const width = (from: number, to: number) => tracks.slice(from - 1, to - 1).reduce((sum, w) => sum + w, 0)
  for (const cell of cells) {
    const row = cells.filter((other) => other !== cell && other.rowStart < cell.rowEnd && cell.rowStart < other.rowEnd)
    const before = row.filter((other) => other.colEnd <= cell.colStart).reduce((best, other) => (!best || other.colEnd > best.colEnd ? other : best), undefined as StripCell | undefined)
    const after = row.filter((other) => other.colStart >= cell.colEnd).reduce((best, other) => (!best || other.colStart < best.colStart ? other : best), undefined as StripCell | undefined)
    const half = (other?: StripCell) => !!other && other.rowEnd - other.rowStart < rows
    // between two half-height blocks a gap belongs to neither
    const colStart = half(before) ? cell.colStart : before?.colEnd ?? 1
    const colEnd = half(after) ? cell.colEnd : after?.colStart ?? tracks.length + 1
    if (width(colStart, colEnd) <= STRETCH * width(cell.colStart, cell.colEnd)) Object.assign(cell, { colStart, colEnd })
  }

  // size the grid so even the narrowest block stays readable and tappable
  let minWidth = 0
  for (const cell of cells) {
    let span = 0
    for (let c = cell.colStart - 1; c < cell.colEnd - 1; c++) span += tracks[c]
    const need = cell.block.seats.some((s) => s.status === 'free') ? ROOM[cell.block.vip ? 'vip' : 'plain'] : ROOM.soldOut
    minWidth = Math.max(minWidth, Math.ceil((need * totalWeight) / span))
  }

  return { rows, tracks, minWidth, cells }
}
