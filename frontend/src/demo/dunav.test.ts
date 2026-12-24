import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { dunav } from './dunav'

const stadium = buildStadium(dunav)
const seats = (id: string) => stadium.blocks.find((b) => b.id === id)!.seats
const isWhite = (color: number) => (color >> 16 & 255) > 200

describe('„Дунав“', () => {
  it('has unique places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('has the 14 numbered blocks the club sells and the sector under the roof', () => {
    const open = stadium.stands.filter((s) => !s.closed).flatMap((s) => s.blockIds)
    expect(open.map((id) => Number(id.slice(2))).filter((_, i) => !open[i].startsWith('S')).sort((a, b) => a - b)).toEqual(Array.from({ length: 14 }, (_, i) => i + 1))
    expect(open).toContain('S-1')
  })

  it('writes РУСЕ in white seats', () => {
    expect(['A-2', 'A-3', 'A-4', 'A-5'].map((id) => seats(id).filter((s) => isWhite(s.color)).length)).toEqual([74, 50, 68, 76])
  })

  it('has no away sector', () => {
    expect(dunav.dressing?.awayBlocks).toEqual([])
  })
})
