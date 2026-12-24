import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { lovech } from './lovech'

const stadium = buildStadium(lovech)
const seats = (id: string) => stadium.blocks.find((b) => b.id === id)!.seats
/** a block's seats as text, highest row first */
const drawn = (id: string) => {
  const rows = [...new Set(seats(id).map((s) => s.row))].sort((a, b) => b - a)
  return rows.map((r) => seats(id).filter((s) => s.row === r).map((s) => ((s.color >> 16 & 255) > 190 ? '#' : '.')).join('')).join('\n')
}

describe('„Градски стадион“, Ловеч', () => {
  it('has unique places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('has about as many seats as the club plan', () => {
    const count = (stand: string) => stadium.blocks.filter((b) => b.standId === stand).reduce((n, b) => n + b.seats.length, 0)
    for (const [stand, plan] of [['V', 3510], ['B', 1290], ['G', 1400], ['L', 280], ['VIP', 256]] as const) {
      expect(Math.abs(count(stand) / plan - 1)).toBeLessThan(0.12)
    }
  })

  it('writes Litex twice in orange seats', () => {
    expect(drawn('V-3')).toBe(drawn('V-5'))
    expect(drawn('V-3')).toMatchInlineSnapshot(`
      "......................................
      ......................................
      ..##.....##..##.......................
      ..##.....##..######...######.##....##.
      ..##.........######..#######.##....##.
      ..##.....##..##.....###...##..##..##..
      ..##.....##..##.....##...###...####...
      ..##.....##..##.....##..###....####...
      ..###....##..###....###.......##..##..
      ...#####.##...#####..#######.##....##.
      ....####.##....####...######.##....##.
      ......................................
      ......................................
      ......................................"
    `)
  })

  it('has no away sector', () => {
    expect(lovech.dressing?.awayBlocks).toEqual([])
  })
})
