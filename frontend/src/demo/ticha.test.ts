import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { pathPoint, tierBack } from '../stadium/geometry'
import { FAR_END_X, MAIN_STAIRS, ticha } from './ticha'

const stadium = buildStadium(ticha)
const seats = stadium.blocks.flatMap((b) => b.seats)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!

describe('„Тича“', () => {
  it('has unique stable seat ids and no empty block', () => {
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(buildStadium(ticha).blocks.flatMap((b) => b.seats.map((s) => s.id))).toEqual(seats.map((s) => s.id))
    expect(Math.min(...stadium.blocks.map((b) => b.seats.length))).toBeGreaterThan(50)
  })

  // 6,250 to 8,250 depending on the source, part of it on steps that are not sold
  it('sells about as many places as the ground holds', () => {
    expect(seats.length).toBeGreaterThan(4500)
    expect(seats.length).toBeLessThan(8250)
  })

  it('ends every side where the next bend starts', () => {
    const { shape } = stadium
    for (const [a, b] of [['NW', 'N'], ['N', 'NE'], ['SE', 'S'], ['S', 'SW']] as const) {
      const [p, q] = [pathPoint(shape, a, 1, 2.4), pathPoint(shape, b, 0, 2.4)]
      expect(Math.hypot(p.x - q.x, p.z - q.z), a).toBeLessThan(1e-9)
    }
  })

  it('puts the main stand stairs where they are measured', () => {
    for (const [i, id] of ['A-2', 'A-3', 'A-4', 'A-5', 'A-6'].entries()) {
      const { slot, s0 } = block(id)
      expect(pathPoint(stadium.shape, slot, s0, 0).x, id).toBeCloseTo(MAIN_STAIRS[i], 6)
    }
  })

  it('cuts the rear of the southwest terrace flush with its side wall', () => {
    const { slot, s1, profile, seats } = block('B-7')
    expect(pathPoint(stadium.shape, slot, s1, tierBack(profile)).x).toBeCloseTo(FAR_END_X, 8)
    expect(seats.every((seat) => seat.x > FAR_END_X)).toBe(true)
  })

  it('spells the club name with 36 seats in every row', () => {
    for (const id of ['A-3', 'A-5']) for (let row = 2; row <= 12; row++) expect(block(id).seats.filter((s) => s.row === row), `${id} ${row}`).toHaveLength(36)
  })
})
