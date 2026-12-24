import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { druzhba, SEAT_COLOURS } from './druzhba'

const stadium = buildStadium(druzhba)
const seats = stadium.blocks.flatMap((block) => block.seats)

describe('„Дружба“', () => {
  it('creates unique seats only in the fitted terraces and the covered box', () => {
    expect(new Set(seats.map((seat) => seat.id)).size).toBe(seats.length)
    expect(seats.length).toBe(3161)
    expect(stadium.blocks.filter((block) => !block.standing).every((block) => block.seats.length > 0)).toBe(true)
    expect(stadium.blocks.filter((block) => block.standing).every((block) => block.seats.length === 0)).toBe(true)
  })

  it('keeps the alternating eastern blocks and their empty front steps', () => {
    const east = stadium.blocks.filter((block) => block.slot === 'S')
    expect(east.map((block) => block.seats[0].color)).toEqual([
      SEAT_COLOURS.yellow, SEAT_COLOURS.green, SEAT_COLOURS.yellow, SEAT_COLOURS.green,
    ])
    expect(east.map((block) => block.rowOffset)).toEqual([5, 5, 5, 5])
  })

  it('keeps seating clear of the tunnel and prices the box separately', () => {
    const west = stadium.blocks.filter((block) => ['A-3', 'A-4', 'A-5', 'A-6'].includes(block.id))
    expect(west).toHaveLength(4)
    expect(west.every((block) => block.seats.every((seat) => Math.abs(seat.x) > 1.6))).toBe(true)
    expect(stadium.blocks.find((block) => block.standId === 'VIP')?.price).toBe(20)
  })

  it('uses the stadium’s own scoreboard and merges away seating into the home stands', () => {
    expect(druzhba.dressing?.videoCorners).toEqual([])
    expect(druzhba.dressing?.awayBlocks).toEqual([])
  })
})
