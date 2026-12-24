import { SLOTS, slotLength } from '../stadium/geometry'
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

/** lays out a stand's blocks into a 2D grid matching their real left-to-right and upper/lower positions */
export function buildStandMap(stadium: Stadium, standId: string): StandMap {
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
  const items = raw.map(({ block, u0, u1 }) => {
    const shift = u0 + EPS < splitAfter ? ring : 0
    return { block, u0: u0 + shift - splitAfter, u1: u1 + shift - splitAfter }
  })

  // detect vertical stacking: a block is upper if another horizontally overlapping block sits closer to the pitch
  const overlaps = (a: typeof items[number], b: typeof items[number]) =>
    Math.min(a.u1, b.u1) - Math.max(a.u0, b.u0) > EPS
  let stacked = false
  const roles = items.map((item) => {
    let hasBelow = false
    let hasAbove = false
    for (const other of items) {
      if (other === item || !overlaps(item, other)) continue
      if (other.block.profile.d0 < item.block.profile.d0 - EPS) hasBelow = true
      if (other.block.profile.d0 > item.block.profile.d0 + EPS) hasAbove = true
    }
    if (hasBelow || hasAbove) stacked = true
    return { item, hasBelow, hasAbove }
  })
  const rows = stacked ? 2 : 1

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

  const cells: StripCell[] = roles.map(({ item, hasBelow, hasAbove }) => {
    const [colStart, colEnd] = colOf(cutIndex(item.u0), cutIndex(item.u1))
    const rowStart = !stacked ? 1 : hasBelow ? 1 : hasAbove ? 2 : 1
    const rowEnd = !stacked ? 2 : hasBelow ? 2 : hasAbove ? 3 : 3
    return { block: item.block, colStart, colEnd, rowStart, rowEnd }
  })

  // size the grid so even the narrowest block stays readable and tappable (min 56px, 64px for VIP)
  let minWidth = 0
  for (const cell of cells) {
    let span = 0
    for (let c = cell.colStart - 1; c < cell.colEnd - 1; c++) span += tracks[c]
    const need = cell.block.kind === 'lodge' ? 64 : 56
    minWidth = Math.max(minWidth, Math.ceil((need * totalWeight) / span))
  }

  return { rows, tracks, minWidth, cells }
}
