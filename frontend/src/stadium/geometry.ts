import type { BowlShape, Edge, SlotId, TierProfile } from './types'

export const PITCH = { length: 105, width: 68 }
export const AISLE_HALF = 0.6
export const EYE_HEIGHT = 1.15
// the wall behind a tier's top row
export const PARAPET = { height: 1.1, thick: 0.3 }

/**
 * an entrance at the start edge of every second block: a concrete box built into the terrace, a dark opening facing the pitch,
 * flanked by side walls that step down the rows; seats stay clear of the whole footprint
 */
export const VOMITORY = { opening: 2.5, wall: 0.3, height: 2.2, sink: 1.6, lintel: 0.2, rail: 0.95, flank: 2, clear: 1.2, minRows: 16 }
/** box top above the portal's aisle step, and the top of the rail standing on it */
export const VOMITORY_TOP = VOMITORY.height - VOMITORY.sink + VOMITORY.lintel
export const vomitoryRow = (t: TierProfile) => Math.floor(t.rows / 2)
/** rows behind the portal left empty until a seated eye clears the box rail */
export const vomitoryBehind = (t: TierProfile) => Math.ceil((VOMITORY_TOP + VOMITORY.rail - EYE_HEIGHT + t.rise / 2) / t.rise)
/** seat rows and the distance from the aisle centre that a vomitory takes up, with a clear margin beside it so no seat looks into its side wall */
export const inVomitory = (t: TierProfile, row: number, distance: number, seatWidth: number) => {
  const p = vomitoryRow(t)
  return row >= p - VOMITORY.flank && row <= p + vomitoryBehind(t) && distance < VOMITORY.opening / 2 + VOMITORY.wall + VOMITORY.clear + seatWidth / 2
}

/**
 * the stair a row leaves free beside a block edge, in metres from that edge: [near, far]; at an open slot it splits round it.
 * the lowest `cut` rows are open down to the ground there, so the stair stays split
 */
export const stairAt = (t: TierProfile, row: number, edge: Edge, cut = 0, width?: number): [number, number] => {
  if (!t.portal) return [0, width ?? t.aisle ?? AISLE_HALF]
  const { half, stair, row: first } = t.portal
  if (edge === 'end') return [0, width ?? stair]
  return row >= cut && row < first ? [0, stair / 2] : [half, half + stair]
}
/** rows that run on over the roof of an open slot */
/** the seats over an open slot all belong to one block, the one further from the middle of the stand; `end`: the slot is at that block's end */
export const ownsPortal = (s: number, end: boolean) => (s <= 0.5 + 1e-6) === end
export const overPortal = (t: TierProfile, row: number) => !!t.portal && row >= t.portal.row + t.portal.rows

export const SLOTS: SlotId[] = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']

const CORNER: Partial<Record<SlotId, { cx: 1 | -1; cz: 1 | -1; t0: number }>> = {
  NE: { cx: 1, cz: -1, t0: -Math.PI / 2 },
  SE: { cx: 1, cz: 1, t0: 0 },
  SW: { cx: -1, cz: 1, t0: Math.PI / 2 },
  NW: { cx: -1, cz: -1, t0: Math.PI },
}

export const isCorner = (slot: SlotId) => slot in CORNER

/** next slot around the ring that has non-zero length */
export function nextSlot(shape: BowlShape, slot: SlotId): SlotId {
  let i = (SLOTS.indexOf(slot) + 1) % SLOTS.length
  while (slotLength(shape, SLOTS[i], 0) === 0) i = (i + 1) % SLOTS.length
  return SLOTS[i]
}

/** the z a bend turns round */
const bendZ = ({ b, r0, bends }: BowlShape, slot: SlotId) => CORNER[slot]!.cz * (b + r0 - (bends?.[slot]?.r0 ?? r0))

type Side = 'N' | 'E' | 'S' | 'W'

/** the x a long side and the z a short side start and end at, clockwise; b = 0 means the bends meet without a short side */
const straight = (shape: BowlShape, slot: Side): [number, number] => {
  const { a, b, northHalfLength, bends } = shape
  if (slot === 'E') return b ? [bendZ(shape, 'NE'), bendZ(shape, 'SE')] : [0, 0]
  if (slot === 'W') return b ? [bendZ(shape, 'SW'), bendZ(shape, 'NW')] : [0, 0]
  const h = slot === 'N' ? northHalfLength ?? a : a
  return slot === 'N' ? [bends?.NW?.x ?? -h, bends?.NE?.x ?? h] : [bends?.SE?.x ?? h, bends?.SW?.x ?? -h]
}

/** last fraction of a bend that ends at a straight wall across its rows */
export function bendEnd(shape: BowlShape, slot: SlotId, d: number) {
  const bend = shape.bends?.[slot]
  if (bend?.endX === undefined) return Infinity
  const { t0, cz } = CORNER[slot]!
  const dx = (bend.endX - bend.x) / (bend.r0 + d)
  const angle = cz * Math.acos(Math.max(-1, Math.min(1, dx)))
  return ((angle - t0 + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2)
}

/** point on the bowl ring at distance d behind the front row line; n points away from the pitch */
export function pathPoint(shape: BowlShape, slot: SlotId, s: number, d: number) {
  const { a, b, centerZ = 0 } = shape
  const c = CORNER[slot]
  const bend = shape.bends?.[slot]
  const r0 = bend?.r0 ?? shape.r0
  const R = r0 + d
  if (c) {
    const t = c.t0 + (Math.min(s, bendEnd(shape, slot, d)) * Math.PI) / 2
    const nx = Math.cos(t)
    const nz = Math.sin(t)
    const inset = bend?.backInset
    const scale = inset ? Math.min(1, Math.max(0, (d - inset.from) / (inset.to - inset.from))) : 0
    const x = (bend?.x ?? c.cx * a) + (R - (inset?.metres ?? 0) * scale) * nx
    return { x, z: centerZ + bendZ(shape, slot) + R * nz, nx, nz }
  }
  const [from, to] = straight(shape, slot as Side)
  const m = from + (to - from) * s
  switch (slot) {
    case 'N': return { x: m, z: centerZ - (b + R), nx: 0, nz: -1 }
    case 'E': return { x: a + R, z: centerZ + m, nx: 1, nz: 0 }
    case 'S': return { x: m, z: centerZ + b + R, nx: 0, nz: 1 }
    default: return { x: -(a + R), z: centerZ + m, nx: -1, nz: 0 }
  }
}

export function slotLength(shape: BowlShape, slot: SlotId, d: number) {
  if (isCorner(slot)) return (((shape.bends?.[slot]?.r0 ?? shape.r0) + d) * Math.PI) / 2
  const [from, to] = straight(shape, slot as Side)
  return Math.abs(to - from)
}

/** where on a straight a point lies, given in metres from halfway, left to right as seen from the pitch */
export function slotAt(shape: BowlShape, slot: SlotId, along: number) {
  if (isCorner(slot)) return 0.5 + along / slotLength(shape, slot, 0)
  const [from, to] = straight(shape, slot as Side)
  return ((slot === 'N' || slot === 'E' ? along : -along) - from) / (to - from)
}

/** the front face of a terrace, walkway included */
export const tierFront = (t: TierProfile) => t.d0 - (t.apron ?? 0)

export const rowDepth = (t: TierProfile, r: number) => t.d0 + r * t.rowDepth
export const rowHeight = (t: TierProfile, r: number) => t.h0 + r * t.rise
export const tierBack = (t: TierProfile) => rowDepth(t, t.rows)
export const tierTop = (t: TierProfile) => rowHeight(t, t.rows - 1)

/** sample positions along a slot range: straights need only the ends, corners get a smooth arc */
export function samples(slot: SlotId, s0: number, s1: number) {
  const n = isCorner(slot) ? Math.max(2, Math.ceil((s1 - s0) * 24)) : 1
  return Array.from({ length: n + 1 }, (_, i) => s0 + ((s1 - s0) * i) / n)
}
