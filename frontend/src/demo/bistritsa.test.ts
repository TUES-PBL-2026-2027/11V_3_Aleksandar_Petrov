import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { bistritsa, PIT, VIP } from './bistritsa'

const stadium = buildStadium(bistritsa)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!
const places = (standing: boolean) => stadium.blocks.filter((b) => !!b.standing === standing).flatMap((b) => b.seats)
const inRow = (id: string, row: number) => block(id).seats.filter((s) => s.row === row)
// white paint has a high red channel, green a low one
const white = (color: number) => (color >> 16) > 0xc0

describe('„Бистрица“', () => {
  it('has about 1,610 plastic seats and 300 standing places', () => {
    const seats = places(false)
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(seats.length).toBeGreaterThan(1610 * 0.95)
    expect(seats.length).toBeLessThan(1610 * 1.05)
    expect(places(true)).toHaveLength(300)
  })

  it('spells ВИТОША in white seats', () => {
    for (const [id, count] of [['A-2', 18], ['A-3', 17], ['VIP-4', 22], ['A-5', 17], ['A-6', 16]] as const) {
      expect(inRow(id, 2), id).toHaveLength(count)
      expect(inRow(id, 2).some((s) => white(s.color)), id).toBe(true)
      expect(inRow(id, 1).some((s) => white(s.color)), id).toBe(false)
    }
    // the upright of В, then the gaps of Ш
    expect(inRow('A-2', 6).map((s) => (white(s.color) ? '#' : '.')).join('')).toBe('.........#######..')
    expect(inRow('A-5', 4).map((s) => (white(s.color) ? '#' : '.')).join('')).toBe('...##...##...##..')
  })

  it('leaves the A-1 pit and the ВИП walkway empty', () => {
    for (let row = 1; row <= PIT.rows; row++) expect(inRow('A-1', row)).toHaveLength(2)
    expect(inRow('A-1', PIT.rows + 1)).toHaveLength(PIT.cols)
    expect(inRow('VIP-4', VIP.walkway)).toHaveLength(0)
    expect(inRow('VIP-4', VIP.raised)).toHaveLength(VIP.seats)
  })

  it('names its sectors', () => {
    expect(stadium.stands.map((s) => s.name)).toEqual(['Сектор А', 'Сектор Г', 'Сектор В'])
    expect(stadium.stands.filter((s) => s.guests).map((s) => s.name)).toEqual(['Сектор В'])
  })
})
