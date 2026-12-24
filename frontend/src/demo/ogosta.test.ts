import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { ogosta } from './ogosta'

const stadium = buildStadium(ogosta)
const seats = (id: string) => stadium.blocks.find((b) => b.id === id)!.seats
const isWhite = (color: number) => (color >> 16 & 255) > 200
/** the white seats of a block as text, highest row first */
const drawn = (id: string) => {
  const rows = [...new Set(seats(id).map((s) => s.row))].sort((a, b) => b - a)
  return rows.map((r) => seats(id).filter((s) => s.row === r).map((s) => (isWhite(s.color) ? '#' : '.')).join(''))
}

describe('„Огоста“', () => {
  it('has unique places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('has fourteen numbered blocks in the main stand', () => {
    expect(stadium.blocks.filter((b) => b.standId === 'A').map((b) => b.label)).toEqual(Array.from({ length: 14 }, (_, i) => String(i + 1)))
  })

  it('writes ФК • МОНТАНА • ФК in white seats', () => {
    expect(['V-3', 'V-4', 'V-5', 'V-6', 'V-7'].map((id) => drawn(id).join('\n')).join('\n\n')).toMatchInlineSnapshot(`
      ".......########..##..##.
      .......##.##.##..##.###.
      .......##.##.##..####...
      .......########..#####..
      ..........##.....##..##.

      .......##...##..######.
      .......###.###..##..##.
      .##....#######..##..##.
      .##....##.#.##..##..##.
      .......##...##..######.

      ..##..##.######...##....
      ..##..##...##....#..#...
      ..##..##...##...##..##..
      ..######...##...######..
      ..##..##...##...##..##..

      .##..##....##...........
      .##..##...#..#..........
      .##..##..##..##...##....
      .######..######...##....
      .##..##..##..##.........

      ########..##..##.......
      ##.##.##..##.###.......
      ##.##.##..####.........
      ########..#####........
      ...##.....##..##......."
    `)
  })

  it('has no away sector', () => {
    expect(ogosta.dressing?.awayBlocks).toEqual([])
  })
})
