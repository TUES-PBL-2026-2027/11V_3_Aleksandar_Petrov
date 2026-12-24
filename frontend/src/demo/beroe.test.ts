import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { rowHeight } from '../stadium/geometry'
import { beroe, PIT_ROWS, TIERS, TUNNEL } from './beroe'

const stadium = buildStadium(beroe)
const places = (standing: boolean) => stadium.blocks.filter((b) => !!b.standing === standing).flatMap((b) => b.seats)

describe('„Берое“', () => {
  it('has unique places and 960 of them standing', () => {
    const all = [...places(false), ...places(true)]
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
    expect(places(true)).toHaveLength(960)
  })

  it('stays within 5% of the official 12,128 places', () => {
    expect(Math.abs(places(false).length / 12128 - 1)).toBeLessThan(0.05)
  })

  it('leaves the lowest five rows free at halfway', () => {
    for (const id of ['A-3', 'A-4', 'A-5']) {
      const seats = stadium.blocks.find((b) => b.id === id)!.seats
      expect(Math.min(...seats.map((s) => s.y))).toBeGreaterThanOrEqual(rowHeight(TIERS.ring, PIT_ROWS) - 1e-6)
    }
  })

  it('writes „БЕРОЕ“ on whole letters, also where the lowest rows are missing', () => {
    // Б on A-2, then Е Р О on the blocks over the press pits, Е on A-6: the rows of the ring that carry white
    const white = ['A-2', 'A-3', 'A-4', 'A-5', 'A-6'].map((id) => {
      const seats = stadium.blocks.find((b) => b.id === id)!.seats.filter((s) => (s.color >> 16 & 255) > 200)
      return Math.round(Math.min(...seats.map((s) => s.y)) * 100) / 100
    })
    expect(new Set(white).size).toBe(1)
  })

  it('keeps the players tunnel free of seats', () => {
    const top = rowHeight(TIERS.ring, PIT_ROWS + TUNNEL.rows)
    const over = stadium.blocks.find((b) => b.id === 'A-4')!.seats.filter((s) => s.y < top - 1e-6 && Math.abs(s.x - TUNNEL.x) < TUNNEL.half)
    expect(over).toEqual([])
  })

  it('has no away sector', () => {
    expect(beroe.dressing?.awayBlocks).toEqual([])
  })
})
