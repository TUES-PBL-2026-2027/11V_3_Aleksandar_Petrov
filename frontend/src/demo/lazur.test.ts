import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { rowHeight } from '../stadium/geometry'
import { lazur, TIERS, TUNNEL_ROWS } from './lazur'

const stadium = buildStadium(lazur)
const places = (standing: boolean) => stadium.blocks.filter((b) => !!b.standing === standing).flatMap((b) => b.seats)

describe('„Лазур“', () => {
  it('has unique places and 850 of them standing', () => {
    const all = [...places(false), ...places(true)]
    expect(new Set(all.map((s) => s.id)).size).toBe(all.length)
    expect(places(true)).toHaveLength(850)
  })

  it('has the measured seat total', () => {
    expect(places(false)).toHaveLength(15154)
  })

  it('leaves the lowest five rows free over the way out', () => {
    const seats = stadium.blocks.find((b) => b.id === 'A-5')!.seats
    expect(Math.min(...seats.map((s) => s.y))).toBeGreaterThanOrEqual(rowHeight(TIERS.main, TUNNEL_ROWS) - 1e-6)
  })

  it('has no away sector', () => {
    expect(lazur.dressing?.awayBlocks).toEqual([])
  })
})
