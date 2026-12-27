import { rng } from '../rng'
import { AISLE_HALF, VOMITORY, bendEnd, inVomitory, isCorner, nextSlot, overPortal, ownsPortal, pathPoint, rowDepth, rowHeight, slotAt, slotLength, stairAt } from './geometry'
import type { Block, BowlShape, Club, Cutout, Dressing, Edge, Seat, SeatStatus, SlotId, Stadium, Stand, TierProfile } from './types'

/** one block along a slot: stand id, label, width (relative to its neighbours), premium block */
export type Cut = [stand: string, label: number, weight: number, central?: boolean]

/** a run of blocks on one terrace; a slot can stack several (a stand with a hospitality level has two) */
export interface Deck {
  tier: number
  start?: number
  end?: number
  standingCapacity?: number
  entryClearance?: { rows: number; width: number }
  /** a list names the cuts whose start edge has one; the number of cuts stands for the end of the run */
  vomitories?: boolean | 'middle' | number[]
  /** defaults to spec.tiers[tier] */
  profile?: TierProfile
  priceFactor: number
  cuts: Cut[]
  /** metres the lowest rows stop short of the run's two outer ends, front row first */
  endInset?: number[]
  /** metres past the run's start (its end with `insetAt: 'end'`) where the highest rows begin, the lowest of them first; `omitSeat` clears their seats */
  topInset?: number[]
  /** the end a run of one block stops short at */
  insetAt?: 'start' | 'end'
  /** metres of stair at the run's two outer ends, where they differ from the stairs inside it; 0 when the seats run on into the next slot */
  ends?: [number | undefined, number | undefined]
  /** align seat centres across the join between two runs */
  seatJoin?: 'start' | 'end'
  /** an opening in the middle of the run, down to the ground: half widths in metres at the front wall and at the back of its rows */
  notch?: { front: number; back: number; rows: number }
}

/** the stepped strips a diagonal end or a slanted notch takes out of a block's concrete, in slot order */
function cutoutsOf(length: number, s0: number, s1: number, inset: Block['inset'], notch: Deck['notch'], mid: number): Cutout[] | undefined {
  if (inset) {
    const side = inset.at === s0 ? 1 : -1
    const strips = inset.rows.map((far, r) => {
      const [a, b] = [inset.rows[r + 1] ?? 0, far].map((m) => inset.at + side * m / length)
      return { s0: Math.min(a, b), s1: Math.max(a, b), rows: r + 1 }
    })
    return side > 0 ? strips.reverse() : strips
  }
  if (!notch) return
  // each row takes the slanted side's width at its own middle
  const half = Array.from({ length: notch.rows }, (_, r) => (notch.front - (notch.front - notch.back) * (r + 0.5) / notch.rows) / length)
  const side = half.slice(1).map((inner, r) => ({ from: inner, to: half[r], rows: r + 1 }))
  const all = [
    ...side.map((c) => ({ s0: mid - c.to, s1: mid - c.from, rows: c.rows })),
    { s0: mid - half[notch.rows - 1], s1: mid + half[notch.rows - 1], rows: notch.rows, open: true },
    ...side.reverse().map((c) => ({ s0: mid + c.from, s1: mid + c.to, rows: c.rows })),
  ]
  // a block takes the part of the opening that lies in it
  const own = all.filter((c) => c.s0 < s1 && c.s1 > s0).map((c) => ({ ...c, s0: Math.max(c.s0, s0), s1: Math.min(c.s1, s1) }))
  return own.length ? own : undefined
}

/** the stepped strips the highest rows leave out at one end of a run; `side` is 1 at its start and -1 at its end */
const topCutouts = (inset: number[], at: number, side: 1 | -1, length: number): Cutout[] =>
  inset.map((m, i) => {
    const [a, b] = [inset[i - 1] ?? 0, m].map((far) => at + side * far / length)
    return { s0: Math.min(a, b), s1: Math.max(a, b), rows: inset.length - i, top: true }
  })

export interface SeatContext {
  blockId: string
  blockPosition: number
  depth: number
  stand: string
  slot: SlotId
  row: number
  /** metres from the middle of the slot, growing left to right as seen from the pitch */
  along: number
  rand: () => number
}

export interface StadiumSpec {
  id: string
  name: string
  city: string
  seed: number
  shape: BowlShape
  roof: Stadium['roof']
  tiers: TierProfile[]
  seatWidth: number
  /**
   * the sectors. a vip box or visitors' allocation is no sector of its own: `within` keeps it under its parent sector's name,
   * and `guests` moves those block ids out into the visitors' entry (listed clockwise)
   */
  stands: (({ name: string; closed?: boolean } | { within: string; guests?: string[] }) & { id: string; price: number })[]
  ring: Partial<Record<SlotId, Deck[]>>
  soldOut: string[]
  club: Club
  dressing?: Partial<Dressing>
  /** the paint colour of a seat */
  paint: (c: SeatContext) => number
  numberFromFirstSeat?: boolean
  omitSeat?: (seat: Omit<SeatContext, 'rand'>) => boolean
  ticketPrice?: (stand: string, label: number, base: number) => number
}

export function buildStadium(spec: StadiumSpec): Stadium {
  const rand = rng(spec.seed)
  const blocks: Block[] = []
  const guests = spec.stands.find((s) => 'guests' in s && s.guests)
  let admission = 0
  const deckOpens = (deck: Deck, profile: TierProfile) => {
    const standing = deck.standingCapacity !== undefined
    const portals = !standing && deck.vomitories !== false && (profile.portal || profile.rows >= VOMITORY.minRows)
    return deck.cuts.map((_, i) => portals && (
      Array.isArray(deck.vomitories) ? deck.vomitories.includes(i) : deck.vomitories === 'middle' ? 'middle' as const : i % 2 === 1
    ))
  }

  for (const [slot, decks] of Object.entries(spec.ring) as [SlotId, Deck[]][]) {
    const following = spec.ring[nextSlot(spec.shape, slot)] ?? []
    for (const deck of decks) {
      const profile = deck.profile ?? spec.tiers[deck.tier]
      const total = deck.cuts.reduce((sum, cut) => sum + cut[2], 0)
      const start = deck.start ?? 0
      const end = deck.end ?? 1
      let s0 = start
      const standing = deck.standingCapacity !== undefined
      const capacityAt = (s: number) => Math.round((deck.standingCapacity ?? 0) * (s - start) / (end - start))
      const opens = deckOpens(deck, profile)
      const nextHasStartPortal = end >= 1 && following.some((d) =>
        d.tier === deck.tier && (d.start ?? 0) === 0 && deckOpens(d, d.profile ?? spec.tiers[d.tier])[0] === true,
      )
      for (const [index, [cutId, label, weight, central]] of deck.cuts.entries()) {
        const s1 = s0 + (end - start) * weight / total
        const id = `${cutId}-${label}`
        const stand = spec.stands.find((s) => s.id === cutId)!
        const vip = 'within' in stand
        const visiting = !!guests && 'guests' in guests && guests.guests!.includes(id)
        const { price: base } = stand
        const raw = base * deck.priceFactor + (central ? 15 : 0) - (isCorner(slot) ? 5 : 0)
        const places = standing ? { count: capacityAt(s1) - capacityAt(s0), offset: admission } : undefined
        const vomitoryAtEnd = opens[index + 1] === true || (Array.isArray(deck.vomitories) && deck.vomitories.includes(index + 1)) || (index === deck.cuts.length - 1 && nextHasStartPortal)
        const edgeAt = (entrance: boolean): Edge => (entrance ? 'portal' : 'end')
        const edges: [Edge, Edge] = [edgeAt(opens[index] === true), edgeAt(vomitoryAtEnd)]
        const ends: Block['ends'] = deck.ends && [index === 0 ? deck.ends[0] : undefined, index === deck.cuts.length - 1 ? deck.ends[1] : undefined]
        const seats = buildSeats(spec, id, cutId, profile, slot, s0, s1, rand, central ? 0.5 : 0.3,
          opens[index], edges, ends, deck.notch?.rows, deck.entryClearance, places, deck.seatJoin)
        if (places) admission += places.count
        if ((!vip && stand.closed) || spec.soldOut.includes(id)) for (const s of seats) s.status = 'sold'
        const mid = pathPoint(spec.shape, slot, (s0 + s1) / 2, rowDepth(profile, profile.rows / 2))
        blocks.push({
          id,
          label: String(label),
          vip,
          standId: visiting ? guests.id : vip ? stand.within : cutId,
          tier: deck.tier,
          profile,
          price: visiting ? guests.price : spec.ticketPrice?.(cutId, label, base) ?? Math.round(raw / 5) * 5,
          standing,
          vomitory: opens[index],
          edges: profile.portal && edges,
          ends,
          slot,
          s0,
          s1,
          seats,
          rowOffset: spec.numberFromFirstSeat && seats.length ? seats[0].row - 1 : undefined,
          centroid: [mid.x, rowHeight(profile, profile.rows / 2), mid.z],
          normal: [mid.nx, mid.nz],
        })
        const block = blocks[blocks.length - 1]
        const at = index === 0 && deck.insetAt !== 'end' ? block.s0 : index === deck.cuts.length - 1 ? s1 : undefined
        if (deck.endInset && at !== undefined) block.inset = { at, rows: deck.endInset }
        block.cutouts = cutoutsOf(slotLength(spec.shape, slot, profile.d0), block.s0, s1, block.inset, deck.notch, (start + end) / 2)
        if (deck.topInset && at !== undefined) block.cutouts = topCutouts(deck.topInset, at, at === s1 ? -1 : 1, slotLength(spec.shape, slot, profile.d0))
        s0 = s1
      }
    }
  }

  const stands: Stand[] = spec.stands.flatMap((s) => {
    if ('within' in s) {
      if (!s.guests?.length) return []
      const parent = spec.stands.find((p) => p.id === s.within)
      if (!parent || !('name' in parent)) throw new Error(`guests stand ${s.id} must reference a named sector (${s.within})`)
      return [{ id: s.id, name: parent.name, guests: true, blockIds: s.guests }]
    }
    return [{
      id: s.id,
      name: s.name,
      closed: s.closed,
      guests: false,
      blockIds: blocks.filter((b) => b.standId === s.id).map((b) => b.id),
    }]
  }).filter((s) => s.blockIds.length)

  return { id: spec.id, name: spec.name, city: spec.city, shape: spec.shape, tiers: spec.tiers, roof: spec.roof, stands, blocks, club: spec.club, dressing: spec.dressing }
}

function buildSeats(
  spec: StadiumSpec,
  blockId: string,
  stand: string,
  tier: TierProfile,
  slot: SlotId,
  s0: number,
  s1: number,
  rand: () => number,
  demand: number,
  vomitory: Block['vomitory'],
  edges: [Edge, Edge],
  ends: Block['ends'],
  notchRows = 0,
  entryClearance?: Deck['entryClearance'],
  places?: { count: number; offset: number },
  seatJoin?: Deck['seatJoin'],
): Seat[] {
  const seats: Seat[] = []
  const width = tier.seat ?? spec.seatWidth
  let prevSold = false
  const vomitoryAtEnd = edges[1] === 'portal'
  for (let r = 0; r < tier.rows; r++) {
    const d = rowDepth(tier, r) + tier.rowDepth * 0.55
    const whole = slotLength(spec.shape, slot, d)
    const middle = slotAt(spec.shape, slot, 0)
    const len = whole * (s1 - s0)
    const extra = entryClearance && r < entryClearance.rows ? entryClearance.width : 0
    // a notch opens in the middle of its stand
    const [edge, far] = edges.map((at, i) => stairAt(tier, r, at, Math.abs([s0, s1][i] - 0.5) < 1e-6 ? notchRows : 0, ends?.[i])[1] + extra)
    const usable = len - (edge + far)
    // standing tickets only need evenly spaced viewpoints, not a physical chair footprint
    const count = places
      ? Math.round(places.count * (r + 1) / tier.rows) - Math.round(places.count * r / tier.rows)
      : Math.floor(usable / width)
    if (count < 1) continue
    const spacing = places ? usable / count : width
    const spare = usable - count * spacing
    const start = edge + spare * (seatJoin === 'start' ? 0 : seatJoin === 'end' ? 1 : 0.5) + spacing / 2 + (tier.stagger ? (r % 2 - 0.5) * spacing / 2 : 0)
    const rowDemand = demand + 0.25 * (1 - r / tier.rows)
    let number = places ? places.offset + seats.length : 0
    const row = Array.from({ length: count }, (_, i) => start + i * spacing)
    // the seats over an open slot, in metres from the edge the slot is on
    const n = overPortal(tier, r) ? Math.floor(2 * tier.portal!.half / width) : 0
    const over = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * width)
    if (vomitory === true && ownsPortal(s0, false)) row.unshift(...over)
    if (vomitoryAtEnd && ownsPortal(s1, true)) row.push(...over.map((m) => len + m))
    const limit = bendEnd(spec.shape, slot, d)
    for (const along of row) {
      const centre = Math.abs(along - len / 2)
      if (vomitory === 'middle' && (centre < AISLE_HALF + width / 2 || inVomitory(tier, r, centre, width))) continue
      if (!tier.portal && ((vomitory === true && inVomitory(tier, r, along, width)) || (vomitoryAtEnd && inVomitory(tier, r, len - along, width)))) continue
      const s = s0 + (along / len) * (s1 - s0)
      const context = { stand, slot, row: r + 1, along: (s - middle) * whole, blockId, blockPosition: along / len, depth: d }
      if (spec.omitSeat?.(context)) continue
      const p = pathPoint(spec.shape, slot, s, d)
      const roll = rand()
      let status: SeatStatus = 'free'
      if (roll < (prevSold ? 0.6 : rowDemand * 0.55)) status = 'sold'
      else if (roll > 0.985) status = 'held'
      prevSold = status === 'sold'
      const seat: Seat = {
        id: `${blockId}-R${r + 1}-N${++number}`,
        row: r + 1,
        number,
        x: p.x,
        y: rowHeight(tier, r),
        z: p.z,
        rotY: Math.atan2(-p.nx, -p.nz),
        status,
        color: spec.paint({ ...context, rand }),
      }
      if (s + width / (2 * whole) <= limit) seats.push(seat)
    }
  }
  return seats
}
