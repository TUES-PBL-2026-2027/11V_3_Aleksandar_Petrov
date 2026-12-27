import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { pathPoint, slotLength, SLOTS } from '../stadium/geometry'
import { aleksandarShalamanov, SLAVIA_MAIN } from './aleksandarShalamanov'

const stadium = buildStadium(aleksandarShalamanov)
const places = stadium.blocks.flatMap((block) => block.seats)
const publishedCapacity = 15992

describe('„Александър Шаламанов“', () => {
  it('has a stable inventory across both home sectors and no empty blocks', () => {
    expect(stadium.stands.map((stand) => stand.name)).toEqual(['Сектор А', 'Сектор В', 'Сектор Б'])
    expect(stadium.stands.find((stand) => stand.guests)?.name).toBe('Сектор Б')
    expect(new Set(places.map((seat) => seat.id)).size).toBe(places.length)
    expect(buildStadium(aleksandarShalamanov).blocks.flatMap((block) => block.seats.map((seat) => seat.id))).toEqual(places.map((seat) => seat.id))
    expect(stadium.blocks.every((block) => block.seats.length > 0)).toBe(true)
    expect(Math.abs(places.length - publishedCapacity) / publishedCapacity, `built ${places.length} places`).toBeLessThan(0.05)
  })

  it('places the two long stands around the same off-centre bowl', () => {
    const { shape } = stadium
    const ring = SLOTS.filter((slot) => slotLength(shape, slot, 0) > 0)
    for (const [index, slot] of ring.entries()) {
      const next = ring[(index + 1) % ring.length]
      const point = pathPoint(shape, slot, 1, 0)
      const join = pathPoint(shape, next, 0, 0)
      expect(Math.hypot(point.x - join.x, point.z - join.z), `${slot} → ${next}`).toBeLessThan(0.01)
    }
    expect(pathPoint(shape, 'N', 0.5, 0).z).toBeCloseTo(-54.5, 1)
    expect(pathPoint(shape, 'S', 0.5, 0).z).toBeCloseTo(45.5, 1)
  })

  it('keeps the lower tunnel open and the two levels selectable', () => {
    const main = stadium.blocks.filter((block) => block.slot === 'N')
    const [left, right] = SLAVIA_MAIN.lowerTunnel
    const lower = main.filter((block) => block.tier === 0)
    expect(lower.every((block) => block.seats.every((seat) => seat.x <= left || seat.x >= right))).toBe(true)
    expect(main.filter((block) => block.tier === 1)).toHaveLength(2)
    expect(stadium.blocks.some((block) => block.standing)).toBe(true)
  })
})
