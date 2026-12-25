import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { EYE_HEIGHT, PITCH, VOMITORY, pathPoint, slotLength, vomitoryBehind, vomitoryRow } from '../stadium/geometry'
import { vasilLevski } from './vasilLevski'

const stadium = buildStadium(vasilLevski)
const seats = stadium.blocks.flatMap(block => block.seats)
const block = (id: string) => stadium.blocks.find(block => block.id === id)!

describe('vasil levski stadium', () => {
  it('builds numbered public blocks and separate lodges with stable seat ids', () => {
    const publicLabels = stadium.blocks.filter(block => !block.kind).map(block => Number(block.label)).sort((a, b) => a - b)
    expect(publicLabels).toEqual([8, 9, 10, 11, 12, 13, 14, 15, 17, 18, 20, 22, 24, 26, 29, 30, 31, 32, 35, 36, 38, 40, 42, 44])
    expect(block('A-8')).toBeDefined()
    expect(block('A-lodge-2').kind).toBe('lodge')
    expect(new Set(seats.map(seat => seat.id)).size).toBe(seats.length)
    expect(buildStadium(vasilLevski).blocks.flatMap(block => block.seats.map(seat => seat.id))).toEqual(seats.map(seat => seat.id))
    expect(block('B-22').seats.every(seat => seat.status === 'sold')).toBe(true)
  })

  it('fills the main stand upper deck from end to end with seats', () => {
    const upper = stadium.blocks.filter(block => block.slot === 'N' && block.profile.d0 === 18.5).sort((a, b) => a.s0 - b.s0)
    expect(upper[0].s0).toBe(0)
    expect(upper[upper.length - 1].s1).toBeCloseTo(1)
    upper.slice(1).forEach((block, i) => expect(block.s0).toBeCloseTo(upper[i].s1))
    expect(upper.every(block => block.seats.length > 0)).toBe(true)
  })

  it('mirrors the three full-height vip blocks at the same height as block 9', () => {
    const lodges = stadium.blocks.filter(block => block.kind === 'lodge')
    expect(lodges.map(block => Number(block.label)).sort((a, b) => a - b)).toEqual([1, 2, 3])
    const publicSeats = block('A-9').seats
    const rear = publicSeats[publicSeats.length - 1]
    for (const id of [1, 2, 3]) {
      const vip = block(`A-lodge-${id}`)
      const last = vip.seats[vip.seats.length - 1]
      expect(last.row).toBe(vip.profile.rows)
      expect(last.y).toBeCloseTo(rear.y)
      expect(last.z).toBeCloseTo(rear.z)
      expect(vip.seats.some(seat => seat.status === 'free')).toBe(true)
    }
    expect(block('A-lodge-3').s1 - block('A-lodge-3').s0).toBeCloseTo(block('A-lodge-1').s1 - block('A-lodge-1').s0)
    expect(block('A-lodge-3').seats.length).toBe(block('A-lodge-1').seats.length)
    expect(block('A-lodge-2').price).toBeGreaterThan(block('A-lodge-1').price)
    expect(seats.length).toBeGreaterThan(45_000)
  })

  it('aligns the main stand aisles with the tunnel axis and between tiers', () => {
    expect(block('A-13').s1).toBeCloseTo(0.5)
    expect(block('A-12').s0).toBeCloseTo(0.5)
    expect(block('A-14').s1).toBeCloseTo(block('A-8').s1)
    expect(block('A-lodge-3').s0).toBeCloseTo(block('A-8').s1)
    expect(block('A-12').s1).toBeCloseTo(block('A-lodge-1').s1)
    expect(block('A-9').s0).toBeCloseTo(block('A-lodge-1').s1)
    expect(block('A-11').s0).toBeCloseTo(block('A-9').s0)
    expect(block('A-lodge-2').s0 + block('A-lodge-2').s1).toBeCloseTo(1)
    expect(block('A-lodge-3').s0 + block('A-lodge-1').s1).toBeCloseTo(1)
    expect(block('A-8').s1 - block('A-8').s0).toBeCloseTo(block('A-9').s1 - block('A-9').s0)
  })

  it('keeps the end seams continuous and the bowl in the researched orientation', () => {
    const { shape } = stadium
    for (const [first, second, x] of [['NE', 'SE', 92], ['SW', 'NW', -92]] as const) {
      expect(pathPoint(shape, first, 1, 0).x).toBeCloseTo(x)
      expect(pathPoint(shape, second, 0, 0).x).toBeCloseTo(x)
    }
    expect(slotLength(shape, 'E', 0)).toBe(0)
    expect(slotLength(shape, 'W', 0)).toBe(0)
    expect(block('A-12').centroid[2]).toBeLessThan(-PITCH.width / 2)
    expect(block('V-31').centroid[2]).toBeGreaterThan(PITCH.width / 2)
    expect(block('B-22').centroid[0]).toBeLessThan(-PITCH.length / 2)
    expect(block('G-40').centroid[0]).toBeGreaterThan(PITCH.length / 2)
  })

  it('paints gold seats centered in each of the four equal corner lion blocks', () => {
    for (const slot of ['NE', 'SE', 'SW', 'NW'] as const) {
      const quad = stadium.blocks.filter(b => b.slot === slot)
      expect(quad.length).toBe(4)
      for (const b of quad) expect(b.s1 - b.s0).toBeCloseTo(0.25)
    }
    const lions = stadium.blocks.filter(block => block.seats.some(seat => seat.color === 0xeab62c))
    expect(lions.map(block => block.id).sort()).toEqual(['B-17', 'B-26', 'G-35', 'G-44'])
    for (const block of lions) {
      const gold = block.seats.filter(seat => seat.color === 0xeab62c)
      expect(gold.length).toBeGreaterThan(200)
      expect(new Set(gold.map(seat => seat.row)).size).toBeGreaterThanOrEqual(27)
      const rows = gold.map(seat => seat.row)
      // turquoise runs from row 7 to row 40
      expect(Math.abs((40 - Math.max(...rows)) - (Math.min(...rows) - 7))).toBeLessThanOrEqual(1)
      const avg = (list: typeof gold) => list.reduce((sum, s) => sum + Math.atan2(s.z, s.x - Math.sign(s.x) * stadium.shape.a), 0) / list.length
      expect(Math.abs(avg(gold) - avg(block.seats))).toBeLessThan(0.05)
    }
  })

  it('keeps seats clear of access voids, rail extents and the preceding row', () => {
    for (const seat of [...block('V-30').seats, ...block('V-31').seats]) {
      expect(seat.row > 12 || Math.abs(seat.x) >= 7).toBe(true)
    }
    expect(block('V-31').s1).toBeCloseTo(0.5)
    expect(block('V-30').s0).toBeCloseTo(0.5)
    for (const [prevId, portalId] of [['V-32', 'V-31'], ['V-30', 'V-29']] as const) {
      const portal = block(portalId)
      const prev = block(prevId)
      const edge = pathPoint(stadium.shape, portal.slot, portal.s0, 0)
      const row = vomitoryRow(portal.profile)
      const aisleClearance = VOMITORY.opening / 2 + VOMITORY.wall
      for (const b of [prev, portal]) {
        expect(b.seats.some(seat => seat.row - 1 >= row - VOMITORY.flank &&
          seat.row - 1 <= row + vomitoryBehind(portal.profile) && Math.abs(seat.x - edge.x) < aisleClearance)).toBe(false)
      }
    }
    for (const id of ['A-12', 'A-9', 'V-31', 'B-22', 'G-40']) {
      const { seats, profile } = block(id)
      const lastRow = seats.filter(seat => seat.row === profile.rows)
      const sample = lastRow[lastRow.length - 3]
      const alongPitch = Math.abs(sample.z) > Math.abs(sample.x)
      const setback = alongPitch ? Math.abs(sample.z) - PITCH.width / 2 : Math.abs(sample.x) - PITCH.length / 2
      expect(profile.rise - profile.rowDepth * (sample.y + EYE_HEIGHT) / setback).toBeGreaterThan(0.06)
    }
  })
})
