import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { EYE_HEIGHT, PITCH } from '../stadium/geometry'
import { hristoBotev } from './hristoBotev'

const stadium = buildStadium(hristoBotev)
const seats = stadium.blocks.flatMap((b) => b.seats)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!

describe('stadion hristo botev (koleja)', () => {
  it('matches the real 18,777 capacity within 5% with unique stable seat ids', () => {
    expect(seats.length).toBeGreaterThanOrEqual(Math.round(18_777 * 0.95))
    expect(seats.length).toBeLessThanOrEqual(Math.round(18_777 * 1.05))
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(buildStadium(hristoBotev).blocks.flatMap((b) => b.seats.map((s) => s.id))).toEqual(seats.map((s) => s.id))
  })

  it('builds Central Stand blocks 1-7, upper 8/9 and three VIP lodges aligned with the lower deck', () => {
    const lodges = stadium.blocks.filter((b) => b.kind === 'lodge')
    expect(lodges.map((b) => Number(b.label)).sort((a, b) => a - b)).toEqual([1, 2, 3])
    expect(block('A-8').s1).toBeCloseTo(block('A-1').s1)
    expect(block('A-9').s0).toBeCloseTo(block('A-7').s0)
    expect(block('A-lodge-2').s0 + block('A-lodge-2').s1).toBeCloseTo(1)
    expect(block('A-lodge-2').price).toBe(75)
    expect(block('A-lodge-1').price).toBe(50)
    expect(block('A-1').seats.every((s) => s.status === 'sold')).toBe(true)
  })

  it('paints the East БОТЕВ 1912 text, South Bultras crest, and North vertical stripes', () => {
    const eastBlack = stadium.blocks.filter((b) => b.slot === 'S').flatMap((b) => b.seats).filter((s) => s.color === 0x1a1c20)
    const southBlack = stadium.blocks.filter((b) => b.slot === 'W').flatMap((b) => b.seats).filter((s) => s.color === 0x1a1c20)
    const southRed = stadium.blocks.filter((b) => b.slot === 'W').flatMap((b) => b.seats).filter((s) => s.color === 0xa81d22)
    const northBlack = stadium.blocks.filter((b) => b.slot === 'E').flatMap((b) => b.seats).filter((s) => s.color === 0x1a1c20)
    expect(eastBlack.length).toBeGreaterThan(400)
    expect(southBlack.length).toBeGreaterThan(500)
    expect(southRed.length).toBeGreaterThan(25)
    expect(northBlack.length).toBeGreaterThan(400)
  })

  it('maintains clear sightlines from top rows on all four stands', () => {
    for (const id of ['A-4', 'A-lodge-2', 'V-3', 'B-3', 'G-4']) {
      const { seats: blockSeats, profile } = block(id)
      const top = blockSeats.filter((s) => s.row === profile.rows)
      const sample = top[Math.floor(top.length / 2)]
      const alongSide = Math.abs(sample.z) > Math.abs(sample.x)
      const setback = alongSide ? Math.abs(sample.z) - PITCH.width / 2 : Math.abs(sample.x) - PITCH.length / 2
      expect(profile.rise - profile.rowDepth * (sample.y + EYE_HEIGHT) / setback).toBeGreaterThan(0.06)
    }
  })
})
