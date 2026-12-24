import { expect, it } from 'vitest'
import { spartakVarna } from '../demo/spartakVarna'
import { ticha } from '../demo/ticha'
import { buildStadium } from './build'

it('labels the first occupied row as one while keeping the terrace rows, seat IDs and colours', () => {
  for (const spec of [ticha, spartakVarna]) {
    const { blocks } = buildStadium(spec)
    const previous = buildStadium({ ...spec, numberFromFirstSeat: false })
    const ids = blocks.flatMap((block) => block.seats.map((seat) => seat.id))
    expect(new Set(ids).size).toBe(ids.length)
    for (const [i, block] of blocks.entries()) {
      const { seats, standing, rowOffset } = block
      expect(seats).toEqual(previous.blocks[i].seats)
      expect(previous.blocks[i].rowOffset).toBeUndefined()
      if (!standing) expect(seats[0].row - (rowOffset ?? 0)).toBe(1)
    }
  }
})
