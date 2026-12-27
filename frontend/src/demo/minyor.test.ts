import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { minyor } from './minyor'

const stadium = buildStadium(minyor)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!
const places = (standing: boolean) => stadium.blocks.filter((b) => !!b.standing === standing).flatMap((b) => b.seats)
// yellow paint has a high red channel, black a low one
const picture = (id: string, row: number) => [...block(id).seats.filter((s) => s.row === row)]
  .sort((a, b) => a.number - b.number).map((s) => ((s.color >> 16) > 0x80 ? '#' : '.')).join('')

describe('„Миньор“', () => {
  it('has 5,490 unique seats and 1,670 standing places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
    expect(places(false)).toHaveLength(5490)
    expect(places(true)).toHaveLength(1670)
  })

  it('writes МИНЬОР in black seats', () => {
    // the upright strokes of М, then the slant of И
    expect(picture('A-2', 2)).toBe('...........############...######......######...########')
    expect(picture('A-3', 6)).toBe('#######...#########...######...#######')
    expect(picture('A-4', 5)).toBe('#######........................#######')
    expect(picture('A-5', 9)).toBe('#######...##########################')
    expect(picture('A-6', 5)).toBe('#######...##################...#####')
    expect(picture('A-7', 9)).toBe('############........................##########........')
  })

  it('draws the crossed hammers in yellow seats at both ends', () => {
    expect(picture('A-1', 6)).toBe('#####..........................#..###.###..#............')
    expect(picture('A-8', 7)).toBe('...........#######...#######........#')
  })

  it('names its sectors', () => {
    expect(stadium.stands.map((s) => s.name)).toEqual(['Сектор А', 'Сектор Б', 'Сектор В', 'Сектор В'])
    expect(stadium.stands.filter((s) => s.guests).map((s) => s.name)).toEqual(['Сектор В'])
  })
})
