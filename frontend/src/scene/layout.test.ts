import { describe, expect, it } from 'vitest'
import { PITCH, pathPoint } from '../stadium/geometry'
import { stadium } from '../store'
import { BOARDS, awayBlocks,BOARD_GAPS, DUGOUT, DUGOUTS, GATES, SIDE, TECH_AREAS, TUNNEL_OPENING, tunnelHole } from './layout'

const [hl, hv] = [PITCH.length / 2, PITCH.width / 2]

describe('pitch side layout', () => {
  it('puts the tunnel side on the main stand with a dugout each side of halfway', () => {
    expect(SIDE).not.toBeNull()
    expect(DUGOUTS).toHaveLength(2)
    const [a, b] = DUGOUTS
    expect(a.centre).toBeCloseTo(-b.centre)
    expect(a.front).toBeCloseTo(SIDE!.toBoards)
    expect(Math.abs(a.near)).toBe(DUGOUT.from)
  })

  it('marks each technical area 1 m beyond the bench and 1 m from the touchline', () => {
    DUGOUTS.forEach(({ near, far, front }, i) => {
      const area = TECH_AREAS[i]
      const local = (p: number[]) => [(p[0] - SIDE!.p.x) * Math.cos(SIDE!.rot) - (p[1] - SIDE!.p.z) * Math.sin(SIDE!.rot), (p[0] - SIDE!.p.x) * Math.sin(SIDE!.rot) + (p[1] - SIDE!.p.z) * Math.cos(SIDE!.rot)]
      const [p0, p1, p2, p3] = area.map(local)
      expect(Math.abs(p0[0])).toBeCloseTo(Math.abs(near) - 1)
      expect(Math.abs(p3[0])).toBeCloseTo(Math.abs(far) + 1)
      expect(p0[1]).toBeCloseTo(front)
      expect(p1[1]).toBeCloseTo(SIDE!.toLine - 1)
      expect(p2[1]).toBeCloseTo(SIDE!.toLine - 1)
      expect(Math.abs(area[1][1])).toBeCloseTo(hv + 1)
    })
  })

  it('cuts the tunnel opening in the front wall of the first terrace at halfway only', () => {
    const holes = stadium.blocks.map((b) => [b.id, tunnelHole(b)] as const).filter(([, h]) => h)
    expect(holes.length).toBe(2)
    for (const [, h] of holes) {
      expect(h!.s0).toBeLessThanOrEqual(0.5)
      expect(h!.s1).toBeGreaterThanOrEqual(0.5)
      expect(h!.top).toBe(TUNNEL_OPENING!.height)
    }
  })

  it('keeps the gates on the V stand opposite the tunnel and the away fence on B6 and B7', () => {
    const gateStands = GATES.map((g) => stadium.blocks.find((b) => b.slot === g.slot && b.s0 <= g.s && g.s <= b.s1)!.standId)
    expect(gateStands).toEqual(['V', 'V'])
    expect(awayBlocks.map((b) => b.id)).toEqual(['B-6', 'B-7'])
  })

  it('opens the boards where each gate stands', () => {
    const [hx, hz] = [hl + BOARDS.off, hv + BOARDS.off]
    for (const gate of GATES) {
      const p = pathPoint(stadium.shape, gate.slot, gate.s, 0)
      const cut = BOARD_GAPS.filter((c) => c.slot === gate.slot && c.width > gate.width).sort((a, b) => Math.abs(a.s - gate.s) - Math.abs(b.s - gate.s))[0]
      const x = gate.slot === 'N' ? -hx + cut.s * 2 * hx : gate.slot === 'S' ? hx - cut.s * 2 * hx : gate.slot === 'E' ? -hz + cut.s * 2 * hz : hz - cut.s * 2 * hz
      expect(x).toBeCloseTo(gate.slot === 'N' || gate.slot === 'S' ? p.x : p.z)
    }
  })
})
