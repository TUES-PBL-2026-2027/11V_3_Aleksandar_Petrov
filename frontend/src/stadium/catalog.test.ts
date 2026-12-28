import { describe, expect, it } from 'vitest'
import { venues } from '../venues'
import { buildStadium } from './build'
import { seatRuns, type SeatRun } from './seatRuns'

interface Entry { sectors: { blocks: { code: string; seats: SeatRun[] }[] }[] }

const catalog = import.meta.glob<Entry>('../../../backend/src/main/resources/catalog/stadiums/*.json', { eager: true, import: 'default' })
const bySlug = new Map(Object.entries(catalog).map(([path, entry]) => [path.slice(path.lastIndexOf('/') + 1, -'.json'.length), entry]))

describe('seat runs', () => {
  it('splits a row at a gap', () => {
    const seats = [[2, 7], [1, 1], [1, 2], [1, 4], [1, 5], [2, 6]].map(([row, number]) => ({ row, number }))
    expect(seatRuns(seats)).toEqual([[1, 1, 2], [1, 4, 5], [2, 6, 7]])
  })
})

// a failure here after a change of shape: npm run catalog
describe('catalog', () => {
  it('has a file for every stadium and no other', () => {
    expect([...bySlug.keys()].sort()).toEqual(venues.map(({ spec }) => spec.id).sort())
  })

  it.each(venues.map(({ spec }) => [spec.id, spec] as const))('%s has the blocks and seats of the 3d stadium', (id, spec) => {
    const { blocks } = buildStadium(spec)
    const listed = bySlug.get(id)!.sectors.flatMap((sector) => sector.blocks)
    expect(listed.map((block) => block.code).sort()).toEqual(blocks.map((block) => block.id).sort())
    const runs = new Map(listed.map((block) => [block.code, block.seats]))
    for (const block of blocks) expect(runs.get(block.id), block.id).toEqual(seatRuns(block.seats))

    const seatIds = blocks.flatMap((block) => block.seats.map((seat) => `${block.id}-R${seat.row}-N${seat.number}`))
    expect(new Set(seatIds).size).toBe(seatIds.length)
  }, 30_000)
})
