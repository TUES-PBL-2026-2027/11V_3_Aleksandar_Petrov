import { describe, expect, it } from 'vitest'
import { PITCH } from '../stadium/geometry'
import { buildScenario, pickScenario, type ScenarioId } from './scenarios'
import { rng } from '../rng'

const IDS: ScenarioId[] = ['penalty', 'kickoff', 'cross', 'buildup', 'celebration']
const SEEDS = [1, 2, 3, 7, 11, 42, 99, 1234]
const SEATS = [
  { x: -6, y: 10, z: 60 },
  { x: 60, y: 12, z: -20 },
  { x: -50, y: 8, z: 45 },
  { x: -48, y: 14, z: -40 },
]
const HL = PITCH.length / 2
const HW = PITCH.width / 2


const cases = IDS.flatMap((id) => SEEDS.map((seed) => ({ id, seed, seat: SEATS[seed % SEATS.length] })))

describe.each(cases)('$id seed $seed', ({ id, seed, seat }) => {
  const s = buildScenario(id, seat, rng(seed))

  it('has 22 players, 11 per team, one keeper each', () => {
    expect(s.players).toHaveLength(22)
    expect(new Set(s.players.map((p) => p.id)).size).toBe(22)
    for (const team of ['home', 'away']) {
      const t = s.players.filter((p) => p.team === team)
      expect(t).toHaveLength(11)
      expect(t.filter((p) => p.role === 'gk')).toHaveLength(1)
      expect(t.find((p) => p.role === 'gk')!.number).toBe(1)
      expect(new Set(t.map((p) => p.number))).toEqual(new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]))
    }
  })

  it('keeps heights and positions in range', () => {
    for (const p of s.players) {
      expect(p.height).toBeGreaterThanOrEqual(1.75)
      expect(p.height).toBeLessThanOrEqual(2)
      expect(Math.abs(p.x)).toBeLessThanOrEqual(HL + 5)
      expect(Math.abs(p.z)).toBeLessThanOrEqual(HW + 5)
    }
  })

  it('is deterministic', () => {
    expect(buildScenario(id, seat, rng(seed))).toEqual(s)
  })
})

describe('penalty', () => {
  it.each(SEEDS)('keeps teammates outside the box (seed %i)', (seed) => {
    const s = buildScenario('penalty', SEATS[0], rng(seed))
    const g = Math.sign(s.ball.x)
    const spot = { x: g * (HL - 11), z: 0 }
    expect(s.players.filter((p) => p.pose === 'kickFollowThrough')).toHaveLength(1)
    expect(s.players.filter((p) => p.pose === 'gkDive')).toHaveLength(1)
    for (const p of s.players.filter((q) => q.role === 'outfield' && q.pose !== 'kickFollowThrough')) {
      const inBox = g * p.x > HL - 16.5 && Math.abs(p.z) < 20.16
      expect(inBox).toBe(false)
      expect(Math.hypot(p.x - spot.x, p.z - spot.z)).toBeGreaterThanOrEqual(9.15)
    }
  })
})

describe('celebration', () => {
  it.each(SEATS.flatMap((seat) => SEEDS.slice(0, 3).map((seed) => ({ seat, seed }))))('uses the corner nearest the seat %#', ({ seat, seed }) => {
    const s = buildScenario('celebration', seat, rng(seed))
    const corner = { x: Math.sign(seat.x) * HL, z: Math.sign(seat.z) * HW }
    expect(Math.sign(s.ball.x)).toBe(Math.sign(corner.x))
    const winner = s.players.find((p) => p.pose === 'celebrateKneeSlide')!.team
    const crowd = s.players.filter((p) => p.role === 'outfield' && p.team === winner)
    expect(crowd).toHaveLength(10)
    for (const p of crowd) {
      expect(Math.sign(p.x)).toBe(Math.sign(corner.x))
      expect(Math.sign(p.z)).toBe(Math.sign(corner.z))
    }
  })
})

describe('pickScenario', () => {
  it('returns a known id', () => {
    const rand = rng(5)
    for (let i = 0; i < 20; i++) expect(IDS).toContain(pickScenario(rand))
  })
})

describe('seat view seeds', () => {
  it.each([
    [1, 'buildup'], [4, 'celebration'], [6, 'cross'], [7, 'penalty'], [12, 'kickoff'],
  ] as const)('picks the expected scenario for seed %i', (seed, expected) => {
    const rand = rng(seed)
    expect(pickScenario(rand)).toBe(expected)
    const { players } = buildScenario(expected, SEATS[0], rand)
    expect(players).toHaveLength(22)
    expect(players.filter((p) => p.role === 'gk')).toHaveLength(2)
  })
})
