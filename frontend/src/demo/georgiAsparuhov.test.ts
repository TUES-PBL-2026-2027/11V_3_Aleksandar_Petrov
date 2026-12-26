import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { pathPoint, slotLength, tierBack } from '../stadium/geometry'
import { PLAYER_BANNERS, PLAYER_NOTCH, crestBanners, georgiAsparuhov, mainStandInset } from './georgiAsparuhov'

describe('georgi asparuhov', () => {
  const stadium = buildStadium(georgiAsparuhov)
  const blocks = (id: string) => stadium.blocks.filter((b) => b.standId === id)
  const block = (id: string) => stadium.blocks.find((b) => b.id === id)!
  const places = (id: string) => blocks(id).flatMap((b) => b.seats)
  const width = (id: string) => slotLength(stadium.shape, block(id).slot, 0) * (block(id).s1 - block(id).s0)

  it('sells a, b, v and the visitors’ corner, with the tunnel opposite the main stand', () => {
    expect(stadium.stands.map((s) => s.id)).toEqual(['A', 'B', 'V', 'GUESTS'])
    expect(blocks('GUESTS').map((b) => b.id)).toEqual(['G-43', 'G-44', 'G-45'])
    expect(stadium.dressing).toMatchObject({ openAir: true, tunnelSlot: 'S', boxStand: 'A', ribbonSlots: [], videoCorners: [] })
    expect(blocks('A').every((b) => b.slot === 'N')).toBe(true)
    const all = stadium.blocks.flatMap((b) => b.seats.map((s) => s.id))
    expect(new Set(all).size).toBe(all.length)
  })

  it('separates the long main stand from the old oval and keeps the cross aisle clear', () => {
    const [lower, upper] = stadium.tiers
    expect(slotLength(stadium.shape, 'N', 0)).toBe(122)
    expect(slotLength(stadium.shape, 'S', 0)).toBe(42)
    expect(pathPoint(stadium.shape, 'N', 0.5, lower.d0).z).toBe(-42.5)
    expect(upper.d0 - tierBack(lower)).toBeCloseTo(1.2)
  })

  it('runs the ends of the main stand in diagonally over its lowest rows', () => {
    const half = stadium.shape.northHalfLength!
    expect(places('A').every((s) => blocks('A').find((b) => b.seats.includes(s))!.tier === 1
      || Math.abs(s.x) <= half - mainStandInset(s.row))).toBe(true)
    for (const id of ['A-7', 'A-8']) {
      expect(block(id).inset?.rows).toHaveLength(10)
      expect(block(id).cutouts!.map((c) => c.rows).sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    }
    expect(Math.abs(places('A').length / 5752 - 1)).toBeLessThan(0.05)
    expect(block('A-1914').price).toBe(25)
  })

  it('splits b into two equal seated blocks around three equal standing ones', () => {
    expect(blocks('B').map((b) => b.id)).toEqual(['B-5', 'B-4', 'B-3', 'B-2', 'B-1'])
    expect(blocks('B').map((b) => !!b.standing)).toEqual([false, true, true, true, false])
    expect(width('B-1')).toBeCloseTo(width('B-5'))
    expect(block('B-1').seats.length).toBe(block('B-5').seats.length)
    expect(width('B-4')).toBeCloseTo(width('B-3'))
    expect(width('B-2')).toBeCloseTo(width('B-3'))
    const standing = blocks('B').filter((b) => b.standing).flatMap((b) => b.seats)
    expect(standing).toHaveLength(3694)
    expect(standing.every((s, i) => s.number === i + 1 && Number.isFinite(s.y))).toBe(true)
    expect(blocks('B').every((b) => b.price === 9)).toBe(true)
  })

  it('mirrors the two sides of v and leaves the banners and the players notch without seats', () => {
    expect(blocks('V').map((b) => b.id)).toEqual(['V-22', 'V-14', 'V-17', 'V-21', 'V-23'])
    for (const [a, b] of [['V-23', 'V-22'], ['V-21', 'V-14']]) {
      expect(width(a)).toBeCloseTo(width(b))
      expect(block(a).seats.length).toBe(block(b).seats.length)
    }
    expect(places('V').filter((s) => Math.abs(s.x) < PLAYER_BANNERS.outer && s.z > 0).every((s) => s.row > PLAYER_BANNERS.rows)).toBe(true)
    for (const { slot, s0, s1 } of crestBanners) {
      expect(blocks('V').every((b) => b.slot !== slot || b.s1 <= s0 + 1e-9 || b.s0 >= s1 - 1e-9)).toBe(true)
    }
    const { cutouts } = block('V-17')
    const open = cutouts!.filter((c) => c.open)
    expect(open).toHaveLength(1)
    expect(open[0].rows).toBe(PLAYER_NOTCH.rows)
    expect((cutouts![cutouts!.length - 1].s1 - cutouts![0].s0) * slotLength(stadium.shape, 'S', 0)).toBeCloseTo(2 * PLAYER_NOTCH.front, 0)
    expect(blocks('V').every((b) => b.price === 13 && !b.standing)).toBe(true)
  })

  it('paints v blue, then a yellow band, then mostly blue', () => {
    const corners = blocks('V').filter((b) => b.slot !== 'S').flatMap((b) => b.seats)
    const yellow = (s: { color: number }) => s.color === 0xf2c300
    expect(corners.filter((s) => s.row <= 5).some(yellow)).toBe(false)
    expect(corners.filter((s) => s.row > 5 && s.row <= 12).every(yellow)).toBe(true)
    const rest = corners.filter((s) => s.row > 12)
    expect(rest.filter(yellow).length / rest.length).toBeLessThan(0.3)
  })
})
