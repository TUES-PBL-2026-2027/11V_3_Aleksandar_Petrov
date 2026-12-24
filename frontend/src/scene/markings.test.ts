import { describe, expect, it } from 'vitest'
import { PITCH } from '../stadium/geometry'
import { LINE, corners, dashed, fieldMarkings, linesGeometry } from './markings'

const [hl, hv] = [PITCH.length / 2, PITCH.width / 2]
const { strokes, spots } = fieldMarkings()
const near = (c: [number, number], r: number) => strokes.filter((s) => s.points.every(([x, z]) => Math.hypot(x - c[0], z - c[1]) <= r + 1e-9))

describe('pitch markings (Law 1)', () => {
  it('puts the flags and the corner arcs on the four pitch corners', () => {
    expect(corners()).toEqual([[hl, hv], [hl, -hv], [-hl, -hv], [-hl, hv]])
    for (const c of corners()) {
      const [arc] = near(c, 1)
      expect(near(c, 1)).toHaveLength(1)
      expect(arc.points.every(([x, z]) => Math.abs(x) <= hl && Math.abs(z) <= hv)).toBe(true)
      expect(Math.max(...arc.points.map(([x, z]) => Math.hypot(x - c[0], z - c[1])))).toBeCloseTo(1 - LINE / 2)
    }
  })

  it('draws the penalty arc outside the box, 9.15 m round the spot', () => {
    const spot: [number, number] = [hl - 11, 0]
    const [arc] = strokes.filter((s) => s.points.every(([x, z]) => Math.abs(Math.hypot(x - spot[0], z - spot[1]) - (9.15 - LINE / 2)) < 1e-9))
    expect(arc.points.every(([x]) => x <= hl - 16.5 + LINE)).toBe(true)
    expect(spots.map((s) => s.at)).toContainEqual(spot)
  })

  it('measures the areas to the outer edge of the line', () => {
    const box = strokes.find((s) => s.points[1][0] === hl - 16.5 + LINE / 2)!
    expect(box.points[1][1]).toBeCloseTo(-(40.32 / 2 - LINE / 2))
    const goal = strokes.find((s) => s.points[1][0] === hl - 5.5 + LINE / 2)!
    expect(goal.points[2][1]).toBeCloseTo(18.32 / 2 - LINE / 2)
  })

  it('builds triangles that all face up, dashes included', () => {
    const g = linesGeometry([...strokes, ...dashed([[0, 0], [5, 0], [5, 3]], 0.04)], spots)
    const [p, s] = [g.getAttribute('position'), g.getAttribute('aSide')]
    for (let i = 0; i < p.count; i += 3) {
      const at = (k: number) => [p.getX(i + k) + s.getX(i + k), p.getZ(i + k) + s.getY(i + k)]
      const [a, b, c] = [at(0), at(1), at(2)]
      expect((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])).toBeGreaterThanOrEqual(0)
    }
  })
})
