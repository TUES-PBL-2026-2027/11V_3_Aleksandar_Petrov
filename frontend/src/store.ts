import { create } from 'zustand'
import { catalog } from './catalog'
import { currentVenue, venues } from './venues'
import { buildStadium } from './stadium/build'
import { applySale } from './stadium/sale'
import type { Block, Seat, SeatStatus, Stadium } from './stadium/types'

export const MAX_SEATS = 6

const venue = currentVenue ?? venues[0]
if (!catalog.sale) throw new Error(`the catalog has no sale of ${venue.spec.id}`)
export const sale = catalog.sale
export const onSale = !!sale.match
const bowl = buildStadium(venue.spec)
export const stadium: Stadium = { ...bowl, stands: applySale(bowl, sale), name: venue.name, city: venue.city, club: venue.club }
export const blockById = new Map(stadium.blocks.map((b) => [b.id, b]))
export const standById = new Map(stadium.stands.map((s) => [s.id, s]))
export const seatById = new Map<string, { seat: Seat; block: Block }>()
for (const block of stadium.blocks) for (const seat of block.seats) seatById.set(seat.id, { seat, block })

const hasFree = (block: Block) => block.seats.some((s) => s.status === 'free')
const soldOutBlocks = () => new Set(stadium.blocks.filter((b) => !hasFree(b)).map((b) => b.id))
/** the sectors with nothing left: every block in them is sold out */
export const soldOutStands = (blocks: Block[], soldOut: Set<string>) => {
  const open = new Set(blocks.filter((b) => !soldOut.has(b.id)).map((b) => b.standId))
  return new Set(blocks.map((b) => b.standId).filter((id) => !open.has(id)))
}

/** a sector with a single block opens straight on it */
export const onlyBlock = (standId: string) => {
  const { blockIds } = standById.get(standId)!
  return blockIds.length === 1 ? blockIds[0] : undefined
}

export const minPrice = (standId: string) =>
  Math.min(...standById.get(standId)!.blockIds.map((id) => blockById.get(id)!.price))

export function freePlaces(block: Block, selected: string[], cart: string[]) {
  return block.seats.filter(s => s.status === 'free' && !selected.includes(s.id) && !cart.includes(s.id))
}

export function pickStanding(block: Block, point: { x: number; z: number }) {
  const { selected, cart, selectSeat } = useStore.getState()
  if (!block.standing || selected.length + cart.length >= MAX_SEATS) return
  const distance = (s: Seat) => (s.x - point.x) ** 2 + (s.z - point.z) ** 2
  const nearest = freePlaces(block, selected, cart).reduce<Seat | undefined>(
    (best, s) => !best || distance(s) < distance(best) ? s : best, undefined)
  if (nearest) selectSeat(nearest.id)
}

export type Level = 'overview' | 'stand' | 'block' | 'seat'

export interface Hover {
  kind: 'stand' | 'block' | 'seat'
  id: string
  x: number
  y: number
}

interface State {
  level: Level
  labelsReady: boolean
  standId: string | null
  blockId: string | null
  seatId: string | null
  /** the match on the pitch, rolled when you enter seat view and kept until you leave */
  match: { seed: number; seatId: string } | null
  hover: Hover | null
  selected: string[]
  cart: string[]
  cartOpen: boolean
  soldOut: Set<string>
  standSoldOut: Set<string>
  /** by block id, counted up when a seat in it changes */
  revisions: Record<string, number>
  /** seats taken or freed by others */
  setSeats: (changes: [seatId: string, status: SeatStatus][]) => void
  setCartOpen: (open: boolean) => void
  goOverview: () => void
  goStand: (id: string) => void
  goBlock: (id: string) => void
  selectSeat: (id: string | null) => void
  viewFromSeat: (id?: string) => void
  endMatch: () => void
  back: () => void
  step: (direction: -1 | 1) => void
  trail: { standId: string; blockId: string | null; seatId: string | null } | null
  addSelected: () => void
  removeFromCart: (id: string) => void
  setHover: (h: Hover | null) => void
}

export const useStore = create<State>((set, get) => ({
  level: 'overview',
  labelsReady: false,
  standId: null,
  blockId: null,
  seatId: null,
  match: null,
  hover: null,
  selected: [],
  cart: [],
  cartOpen: false,
  trail: null,
  soldOut: soldOutBlocks(),
  standSoldOut: soldOutStands(stadium.blocks, soldOutBlocks()),
  revisions: {},
  setSeats: (changes) => {
    const touched = new Set<Block>()
    for (const [id, status] of changes) {
      const entry = seatById.get(id)
      if (!entry || entry.seat.status === status) continue
      entry.seat.status = status
      touched.add(entry.block)
    }
    if (!touched.size) return
    const { level, blockId, seatId, selected, hover } = get()
    let { soldOut, standSoldOut } = get()
    if ([...touched].some((b) => soldOut.has(b.id) === hasFree(b))) {
      soldOut = soldOutBlocks()
      standSoldOut = soldOutStands(stadium.blocks, soldOut)
    }
    const revisions = { ...get().revisions }
    for (const { id } of touched) revisions[id] = (revisions[id] ?? 0) + 1
    const isFree = (id: string) => seatById.get(id)!.seat.status === 'free'
    const kept = selected.filter(isFree)
    const lost = level !== 'seat' && !!seatId && selected.includes(seatId) && !isFree(seatId)
    const inBlock = kept.filter((id) => seatById.get(id)!.block.id === blockId)
    set({
      soldOut, standSoldOut, revisions,
      selected: kept.length === selected.length ? selected : kept,
      seatId: lost ? inBlock[inBlock.length - 1] ?? null : seatId,
      hover: hover?.kind === 'seat' && !isFree(hover.id) ? null : hover,
    })
  },
  setCartOpen: (cartOpen) => set({ cartOpen, hover: null }),
  goOverview: () => set({ level: 'overview', standId: null, blockId: null, seatId: null, hover: null }),
  goStand: (id) => {
    if (get().standSoldOut.has(id)) return
    const only = onlyBlock(id)
    if (only) return get().goBlock(only)
    set((s) => ({
      level: 'stand', standId: id, blockId: null, seatId: null, hover: null,
      trail: s.trail?.standId === id ? s.trail : { standId: id, blockId: null, seatId: null },
    }))
  },
  goBlock: (id) => {
    const { blockId, cart, trail, seatId, soldOut } = get()
    const block = blockById.get(id)
    if (!block || soldOut.has(id)) return
    const saved = trail?.blockId === id && trail.seatId && cart.includes(trail.seatId) ? trail.seatId : null
    const next = { standId: block.standId, blockId: id, seatId: blockId === id ? seatId : saved }
    set({ level: 'block', ...next, hover: null, trail: next })
  },
  selectSeat: (id) => {
    const { level, blockId, selected, cart, seatId } = get()
    if (level === 'seat') return
    if (id === null) return set({ selected: [], seatId: null, hover: null })
    if (selected.includes(id)) {
      const next = selected.filter((item) => item !== id)
      const inBlock = next.filter((item) => seatById.get(item)!.block.id === blockId)
      return set({ selected: next, seatId: seatId === id ? inBlock[inBlock.length - 1] ?? null : seatId, hover: null })
    }
    const entry = seatById.get(id)
    if (level !== 'block' || !entry || entry.block.id !== blockId || entry.seat.status !== 'free' || cart.includes(id)) return
    if (selected.length + cart.length >= MAX_SEATS) return
    set({ selected: [...selected, id], seatId: id, hover: null })
  },
  viewFromSeat: (id) => {
    const { seatId: focused, selected, cart } = get()
    const seatId = id ?? focused
    if (!seatId || (!selected.includes(seatId) && !cart.includes(seatId))) return
    const { block } = seatById.get(seatId)!
    const trail = { standId: block.standId, blockId: block.id, seatId }
    set({
      level: 'seat', ...trail, trail,
      cartOpen: false, hover: null, match: { seed: (Math.random() * 2 ** 32) | 0, seatId },
    })
  },
  endMatch: () => get().match && set({ match: null }),
  step: (direction) => {
    const { level, standId, standSoldOut, trail, goOverview, goStand, goBlock, viewFromSeat } = get()
    if (direction === -1) {
      if (level === 'seat') set({ level: 'block', hover: null })
      else if (level === 'block' && standId && !onlyBlock(standId) && !standSoldOut.has(standId)) goStand(standId)
      else goOverview()
    } else if (trail) {
      if (level === 'overview') goStand(trail.standId)
      else if (level === 'stand' && trail.blockId) goBlock(trail.blockId)
      else if (level === 'block') viewFromSeat()
    }
  },
  back: () => {
    const { level, selected, selectSeat, step } = get()
    if (level === 'block' && selected.length) selectSeat(null)
    else step(-1)
  },
  addSelected: () => {
    const { level, selected, cart } = get()
    if (level === 'seat' || !selected.length || cart.length + selected.length > MAX_SEATS) return
    set({ cart: [...cart, ...selected], selected: [], hover: null })
  },
  removeFromCart: (id) => {
    const { cart, level, seatId, selected } = get()
    set({
      cart: cart.filter((item) => item !== id),
      seatId: level === 'block' && seatId === id ? selected[selected.length - 1] ?? null : seatId,
    })
  },
  setHover: (hover) => set({ hover }),
}))
