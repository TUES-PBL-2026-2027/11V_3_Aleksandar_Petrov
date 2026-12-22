import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { huvepharmaArena } from './huvepharmaArena'

const stadium = buildStadium(huvepharmaArena)
const seats = stadium.blocks.flatMap((b) => b.seats)
const count = (stand: string) => stadium.blocks.filter((b) => b.standId === stand).reduce((n, b) => n + b.seats.length, 0)

describe('„Хювефарма Арена“', () => {
  // the club's own scheme; the VIP and press seats of the main stand are not sold
  it.each([['C', 656], ['A', 727], ['A1', 640], ['B', 2308], ['V', 3392], ['G', 2280]])('stand %s matches the official capacity', (stand, official) => {
    expect(Math.abs(count(stand) / official - 1)).toBeLessThan(0.05)
  })

  it('has unique stable seat ids', () => {
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(buildStadium(huvepharmaArena).blocks.flatMap((b) => b.seats.map((s) => s.id))).toEqual(seats.map((s) => s.id))
  })
})
