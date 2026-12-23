import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { pathPoint, slotLength, SLOTS, tierBack } from '../stadium/geometry'
import { FAR_STAIRS, spartakVarna } from './spartakVarna'

const stadium = buildStadium(spartakVarna)
const { shape } = stadium
const seats = stadium.blocks.flatMap((b) => b.seats)
const block = (id: string) => stadium.blocks.find((b) => b.id === id)!

describe('„Спартак“', () => {
  it('has unique stable seat ids and no empty block', () => {
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
    expect(buildStadium(spartakVarna).blocks.flatMap((b) => b.seats.map((s) => s.id))).toEqual(seats.map((s) => s.id))
    expect(Math.min(...stadium.blocks.map((b) => b.seats.length))).toBeGreaterThan(30)
  })

  it('closes the oval: every slot ends where the next one starts', () => {
    const ring = SLOTS.filter((s) => slotLength(shape, s, 0) > 1e-6)
    for (const [i, slot] of ring.entries()) {
      const next = ring[(i + 1) % ring.length]
      // the front wall steps from one side's distance to the next, along the shared normal
      const [p, q] = [pathPoint(shape, slot, 1, 0), pathPoint(shape, next, 0, 0)]
      const across = Math.abs((p.x - q.x) * p.nz - (p.z - q.z) * p.nx)
      expect(across, `${slot} ${next}`).toBeLessThan(1e-9)
    }
  })

  it('keeps the front wall in line between a bend and the side next to it', () => {
    const front = (id: string, s: number) => { const { slot, profile } = block(id); return pathPoint(shape, slot, s, profile.d0 - (profile.apron ?? 0)) }
    for (const [a, b] of [['A-4', 'A-5'], ['A-6', 'A-7'], ['S-2', 'S-3'], ['S-3', 'S-4'], ['V-1', 'V-2'], ['A-1', 'A-2']]) {
      const [p, q] = [front(a, block(a).s1), front(b, block(b).s0)]
      expect(Math.hypot(p.x - q.x, p.z - q.z), `${a} ${b}`).toBeLessThan(0.01)
    }
  })

  it('leaves no stair where a row runs on into the bend', () => {
    for (const row of new Set(block('V-1').seats.map((s) => s.row))) {
      const seats = block('V-1').seats.filter((s) => s.row === row)
      const last = seats[seats.length - 1]
      const first = block('V-2').seats.find((s) => s.row === row)!
      expect(Math.hypot(last.x - first.x, last.z - first.z)).toBeCloseTo(spartakVarna.seatWidth, 2)
    }
  })

  it('joins the two ends of the standing terrace at the measured rear edge', () => {
    const [sw, nw] = ['A-1', 'A-2'].map(block)
    const p = pathPoint(shape, sw.slot, sw.s1, tierBack(sw.profile))
    const q = pathPoint(shape, nw.slot, nw.s0, tierBack(nw.profile))
    expect(p.x).toBeCloseTo(-95.5, 1)
    expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeLessThan(0.01)
  })

  it('has 8 rows on Сектор В, 9 on the wings and at least 45 seats across the letters', () => {
    const rows = (id: string) => new Set(block(id).seats.map((s) => s.row)).size
    expect([rows('V-3'), rows('A-6'), rows('VIP-1')]).toEqual([8, 9, 8])
    for (const id of ['V-3', 'V-5']) for (let row = 3; row <= 10; row++) expect(block(id).seats.filter((s) => s.row === row).length).toBeGreaterThanOrEqual(45)
    expect(pathPoint(shape, 'S', block('V-3').s0, 0).x).toBeCloseTo(FAR_STAIRS[0], 6)
  })
})
