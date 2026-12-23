import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { pathPoint } from '../stadium/geometry'
import { A_LETTERS, lokomotivSofia, uOf, V_LETTERS, V_PROFILE } from './lokomotivSofia'

const stadium = buildStadium(lokomotivSofia)
const of = (...stands: string[]) => stadium.blocks.filter((b) => stands.includes(b.standId)).flatMap((b) => b.seats)

describe('„Локомотив“ (София)', () => {
  it('holds about the installed seats', () => {
    expect(of('A', 'L', 'VIP').length).toBeGreaterThan(3600)
    expect(of('A', 'L', 'VIP').length).toBeLessThan(4500)
    expect(of('V').length).toBeGreaterThan(6000)
    expect(of('V').length).toBeLessThan(8000)
  })

  it('keeps Сектор В closed and one demo block sold out', () => {
    expect(stadium.stands.filter((s) => s.closed).map((s) => s.id)).toEqual(['V'])
    expect(of('V').every((s) => s.status === 'sold')).toBe(true)
    expect(stadium.blocks.filter((b) => b.standId === 'V')).toHaveLength(10)
    expect(lokomotivSofia.soldOut).toContain('A-6')
  })

  it('is deterministic with unique seat ids', () => {
    const ids = stadium.blocks.flatMap((b) => b.seats.map((s) => s.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(buildStadium(lokomotivSofia)).toEqual(stadium)
  })

  it('spells both stands in dark chairs', () => {
    const dark = (seats: typeof stadium.blocks[number]['seats']) => seats.filter((s) => s.color === 0x22252b).length
    for (const id of ['A-1', 'A-2', 'A-5', 'A-6', 'V-2', 'V-4', 'V-5', 'V-6', 'V-7', 'V-9']) {
      expect(dark(stadium.blocks.find((b) => b.id === id)!.seats), id).toBeGreaterThan(20)
    }
    expect([...A_LETTERS, ...V_LETTERS].map((l) => l.text).join('')).toBe('ЛОКО1929ЛОКОМОТИВ1929')
  })

  it('measures u from the middle of the straight, left to right from the pitch', () => {
    const d = V_PROFILE.d0
    expect(uOf('S', 0, d)).toBeCloseTo(0.25)
    expect(pathPoint(stadium.shape, 'S', 0, d).x).toBeCloseTo(47.3)
  })
})
