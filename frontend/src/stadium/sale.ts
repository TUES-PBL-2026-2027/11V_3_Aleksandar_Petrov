import type { Sale } from '../catalog'
import type { Bowl } from './build'
import type { Block, Seat, Stand } from './types'

/** whether the shop has a seat taken: nothing on sale, its sector closed, or held or sold */
export function takenIn({ match, sectors, taken }: Sale) {
  const closed = new Set(sectors.filter((s) => s.closed).map((s) => s.code))
  return (block: Block, seat: Seat) => !match || closed.has(block.standId)
    || !!taken[block.id]?.some(([row, from, to]) => seat.row === row && seat.number >= from && seat.number <= to)
}

/** lays the shop's sectors, prices and taken seats over the 3d stadium, and returns its sectors */
export function applySale(bowl: Bowl, sale: Sale): Stand[] {
  const byId = new Map(bowl.blocks.map((b) => [b.id, b]))
  const stands = sale.sectors.map(({ code, name, closed, guests, blocks }) => ({
    id: code,
    name,
    closed,
    guests,
    blockIds: blocks.map(({ code: id, price = 0, vip, standing }) => {
      const block = byId.get(id)
      if (!block) throw new Error(`${bowl.id} has no block ${id}`)
      Object.assign(block, { standId: code, price, vip, standing })
      return id
    }),
  })).filter((s) => s.blockIds.length)
  const unsold = bowl.blocks.find((b) => !stands.some((s) => s.blockIds.includes(b.id)))
  if (unsold) throw new Error(`${bowl.id} has no sector for block ${unsold.id}`)
  const taken = takenIn(sale)
  for (const block of bowl.blocks) for (const seat of block.seats) seat.status = taken(block, seat) ? 'sold' : 'free'
  return stands
}
