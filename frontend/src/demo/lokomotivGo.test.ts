import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { lokomotivGo } from './lokomotivGo'

const stadium = buildStadium(lokomotivGo)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!
const row = (id: string, r: number) => block(id).seats.filter((s) => s.row === r)

describe('„Локомотив“, Горна Оряховица', () => {
  it('has unique places', () => {
    const all = stadium.blocks.flatMap((b) => b.seats)
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
  })

  it('steps the terraces down towards the gates', () => {
    const top = (id: string) => Math.max(...block(id).seats.map((s) => s.row))
    expect(['B-1', 'B-2', 'V-1', 'V-2', 'V-3', 'V-4'].map(top)).toEqual([15, 17, 17, 14, 12, 9])
    // the highest rows stay on the side of the main stand
    expect(Math.min(...row('B-2', 17).map((s) => s.x))).toBeCloseTo(-26.9, 0)
    expect(Math.max(...row('V-1', 17).map((s) => s.x))).toBeCloseTo(24.6, 0)
    expect(row('V-4', 9).length).toBeLessThan(row('V-4', 1).length / 2)
  })

  it('keeps black and white blocks in turn', () => {
    const white = (id: string) => (block(id).seats[0].color & 255) > 150
    expect(['B-1', 'B-2', 'A-1', 'A-2', 'V-1', 'V-2', 'V-3', 'V-4'].map(white)).toEqual([true, false, true, false, true, false, true, false])
  })
})
