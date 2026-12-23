import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { lauta } from './lauta'

const stadium = buildStadium(lauta)
const seats = stadium.blocks.flatMap((b) => b.seats)
const count = (...stands: string[]) => stadium.blocks.filter((b) => stands.includes(b.standId)).reduce((n, b) => n + b.seats.length, 0)

describe('„Христо Бонев“', () => {
  // the numbers the city gave for each finished stand
  it.each([[['S'], 4390], [['B'], 2846], [['Y'], 2846]])('stand %s matches the official capacity', (stands, official) => {
    expect(Math.abs(count(...stands) / official - 1)).toBeLessThan(0.05)
  })

  // the main stand's 3400 also counts the boxes and the presidential rows, which are not sold
  it('main stand has most of its official capacity', () => {
    expect(count('C')).toBeGreaterThan(3000)
    expect(count('C')).toBeLessThan(3400)
  })

  it('has unique stable seat ids and no empty block', () => {
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(buildStadium(lauta).blocks.flatMap((b) => b.seats.map((s) => s.id))).toEqual(seats.map((s) => s.id))
    expect(Math.min(...stadium.blocks.map((b) => b.seats.length))).toBeGreaterThan(50)
  })

  it('sells every block at the price of its stand', () => {
    for (const { id, standId, price } of stadium.blocks) expect(price, id).toBe(lauta.stands.find((s) => s.id === standId)!.price)
  })

  it('leaves no two seats of a row on top of each other', () => {
    for (const block of stadium.blocks) for (const [i, s] of block.seats.entries()) {
      const next = block.seats[i + 1]
      if (next?.row === s.row) expect(Math.hypot(next.x - s.x, next.z - s.z)).toBeGreaterThan(0.5)
    }
  })
})
