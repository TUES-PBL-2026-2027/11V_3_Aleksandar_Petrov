import { describe, expect, it } from 'vitest'
import { buildStadium } from '../stadium/build'
import { balgarskaArmia } from './balgarskaArmia'

const SECTOR_SEATS = { A: 2841, B: 5340, V: 4742, G: 5617 }

describe('balgarska armia', () => {
  const st = buildStadium(balgarskaArmia)
  const seats = st.blocks.flatMap((b) => b.seats)
  const inStand = (id: string) => st.blocks.filter((b) => b.id.startsWith(`${id}-`)).flatMap((b) => b.seats)

  it('names the stadium, its four sectors and the visitors’ one', () => {
    expect(st).toMatchObject({ name: '„Българска армия“', city: 'София' })
    expect(st.stands.map((s) => s.name)).toEqual(['Сектор А', 'Сектор Б', 'Сектор В', 'Сектор Г', 'Сектор Б'])
    expect(st.stands.filter((s) => s.guests).map((s) => s.name)).toEqual(['Сектор Б'])
  })

  it('matches the real capacity of each sector within 5%', () => {
    for (const [id, target] of Object.entries(SECTOR_SEATS)) {
      expect(Math.abs(inStand(id).length / target - 1), id).toBeLessThan(0.05)
    }
    expect(Math.abs(seats.length / 18540 - 1)).toBeLessThan(0.05)
  })

  it('gives every seat a unique id', () => {
    expect(new Set(seats.map((s) => s.id)).size).toBe(seats.length)
  })

  it('points every seat at the pitch', () => {
    for (const s of seats) {
      const len = Math.hypot(s.x, s.z)
      const dot = (Math.sin(s.rotY) * -s.x + Math.cos(s.rotY) * -s.z) / len
      expect(dot).toBeGreaterThan(0.5)
    }
  })

  it('assigns every block to exactly one stand', () => {
    const ids = st.stands.flatMap((s) => s.blockIds)
    expect(ids.sort()).toEqual(st.blocks.map((b) => b.id).sort())
  })

  it('puts V on the long side opposite A, with B and G at the two ends and B6 and B7 in the A/B corner', () => {
    const slots = (id: string) => [...new Set(st.blocks.filter((b) => b.id.startsWith(`${id}-`)).map((b) => b.slot))]
    expect(slots('A')).toEqual(['S'])
    expect(slots('V')).toContain('N')
    expect(slots('B')).toContain('E')
    expect(slots('G')).toContain('W')
    expect(st.blocks.filter((b) => b.standId === 'GUESTS').map((b) => b.slot)).toEqual(['SE', 'SE'])
  })

  it('paints white seats only in sector V, spelling the club name', () => {
    const white = (id: string) => inStand(id).filter((s) => s.color === 0xe6e6e2)
    expect(white('V').length).toBeGreaterThan(300)
    for (const id of ['A', 'B', 'G']) expect(white(id)).toHaveLength(0)
  })

  it('centres each letter in its own block of the V side', () => {
    const middle = st.blocks.filter((b) => b.standId === 'V' && b.slot === 'N' && ['3', '4', '5', '6'].includes(b.label))
    for (const b of middle) {
      const white = b.seats.filter((s) => s.color === 0xe6e6e2).map((s) => s.x)
      const centre = (Math.min(...white) + Math.max(...white)) / 2
      expect(centre, b.id).toBeCloseTo(b.centroid[0], 0)
    }
  })

  it('never thins a letter stroke: every white run is at least 3 seats wide', () => {
    const north = st.blocks.filter((b) => b.slot === 'N').flatMap((b) => b.seats)
    for (let row = 1; row <= 26; row++) {
      let run = 0
      const flush = () => {
        if (run) expect(run).toBeGreaterThanOrEqual(3)
        run = 0
      }
      for (const s of north.filter((x) => x.row === row).sort((a, b) => a.x - b.x)) {
        if (s.color === 0xe6e6e2) run++
        else flush()
      }
      flush()
    }
  })

  it('keeps a few blocks sold out for the demo', () => {
    const closed = st.blocks.filter((b) => b.seats.every((s) => s.status === 'sold'))
    expect(closed.map((b) => b.id).sort()).toEqual([...balgarskaArmia.soldOut].sort())
  })

  it('is the same on every build', () => {
    expect(buildStadium(balgarskaArmia).blocks[5].seats[40]).toEqual(st.blocks[5].seats[40])
  })
})
