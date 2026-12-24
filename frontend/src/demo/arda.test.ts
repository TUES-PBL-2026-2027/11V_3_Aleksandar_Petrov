import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { arda } from './arda'

const stadium = buildStadium(arda)
const seats = (id: string) => stadium.blocks.find((b) => b.id === id)!.seats
const isWhite = (color: number) => (color >> 16 & 255) > 200

/** places in each numbered block on the club's own chart */
const CHART: Record<string, number> = {
  'A-1': 394, 'A-2': 645, 'A-3': 657, 'L-4': 104, 'L-5': 158, 'L-6': 190, 'L-7': 204, 'A-8': 405, 'A-9': 431, 'A-10': 622,
  'B-11': 623, 'B-12': 305, 'B-13': 463, 'B-14': 629, 'V-15': 637, 'V-16': 588, 'V-17': 540, 'V-18': 540, 'V-19': 585, 'V-20': 619, 'V-21': 395,
}

describe('„Арена Арда“', () => {
  it('has unique places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it.each(Object.entries(CHART))('%s is within 5%% of the club chart', (id, places) => {
    expect(Math.abs(seats(id).length / places - 1)).toBeLessThan(0.05)
  })

  it('holds about 11 114 people', () => {
    expect(Math.abs(stadium.blocks.reduce((n, b) => n + b.seats.length, 0) / 11114 - 1)).toBeLessThan(0.01)
  })

  it('writes ПФК АРДА 1924 in white seats', () => {
    expect(['V-19', 'V-18', 'V-17', 'V-16'].map((id) => seats(id).filter((s) => isWhite(s.color)).length)).toMatchInlineSnapshot(`
      [
        132,
        102,
        106,
        135,
      ]
    `)
  })

  it('has no away sector', () => {
    expect(arda.dressing?.awayBlocks).toEqual([])
  })
})
