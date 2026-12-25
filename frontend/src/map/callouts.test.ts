import { describe, expect, it } from 'vitest'
import { solveCallouts, type Callout, type CalloutAnchor, type CalloutBadge, type SafeRect } from './callouts'

const badge: CalloutBadge = { top: 23, bottom: 50, radius: 23, leader: 16 }
const rect: SafeRect = { minX: 8, maxX: 1432, minY: 80, maxY: 876 }
const phone: SafeRect = { minX: 8, maxX: 382, minY: 71, maxY: 780 }
const at = (id: string, x: number, y: number, halfW = 62): CalloutAnchor => ({ id, x, y, halfW })
const offset = (c: Callout) => Math.hypot(c.badgeX - c.anchorX, c.badgeY - c.anchorY)

function expectNoOverlap(anchors: CalloutAnchor[], out: Callout[]) {
  for (let i = 0; i < out.length; i++) {
    for (let j = i + 1; j < out.length; j++) {
      const clear = Math.abs(out[i].badgeX - out[j].badgeX) >= anchors[i].halfW + anchors[j].halfW
        || Math.abs(out[i].badgeY - out[j].badgeY) >= badge.top + badge.bottom
      expect(clear, `${out[i].id} / ${out[j].id}`).toBe(true)
    }
  }
}
function expectInside(anchors: CalloutAnchor[], out: Callout[], r: SafeRect) {
  for (const [i, c] of out.entries()) {
    expect(c.badgeX - anchors[i].halfW).toBeGreaterThanOrEqual(r.minX - 1e-6)
    expect(c.badgeX + anchors[i].halfW).toBeLessThanOrEqual(r.maxX + 1e-6)
    expect(c.badgeY - badge.top).toBeGreaterThanOrEqual(r.minY - 1e-6)
    expect(c.badgeY + badge.bottom).toBeLessThanOrEqual(r.maxY + 1e-6)
  }
}

// „Васил Левски“ sits north-west of „Българска армия“
const sofia = (distance: number, x = 700, y = 450) => [
  at('balgarska-armia', x + distance * 0.35, y + distance * 0.357),
  at('vasil-levski', x - distance * 0.35, y - distance * 0.357),
]

describe('solveCallouts', () => {
  it('leaves separated crests exactly on their anchors', () => {
    const anchors = [at('a', 200, 300), at('b', 700, 300), at('c', 700, 600)]
    for (const c of solveCallouts(anchors, badge, rect)) {
      expect([c.badgeX, c.badgeY, c.hasLeader]).toEqual([c.anchorX, c.anchorY, false])
    }
    expect(solveCallouts([], badge, rect)).toEqual([])
  })

  it.each([18, 22, 26, 40, 80])('separates the Borisova Gradina pair at %i px', (distance) => {
    const anchors = sofia(distance)
    const out = solveCallouts(anchors, badge, rect)
    expectNoOverlap(anchors, out)
    const [armia, vasil] = out
    expect(armia.badgeX).toBeGreaterThan(armia.anchorX)
    expect(armia.badgeY).toBeGreaterThan(armia.anchorY)
    expect(vasil.badgeX).toBeLessThan(vasil.anchorX)
    expect(vasil.badgeY).toBeLessThan(vasil.anchorY)
    for (const c of out) {
      expect(c.hasLeader).toBe(true)
      expect(Math.hypot(c.lineEndX - c.anchorX, c.lineEndY - c.anchorY)).toBeGreaterThan(10)
      // the line stays outside the crest circle and the caption
      expect(Math.hypot(c.lineEndX - c.badgeX, c.lineEndY - c.badgeY)).toBeGreaterThanOrEqual(badge.radius - 1e-6)
      const cross = (c.lineEndX - c.anchorX) * (c.badgeY - c.anchorY) - (c.lineEndY - c.anchorY) * (c.badgeX - c.anchorX)
      expect(cross).toBeCloseTo(0, 4)
    }
    expect(vasil.lineEndY - vasil.badgeY).toBeCloseTo(badge.bottom, 4)
  })

  it.each([3, 5, 10])('resolves a tight cluster of %i on desktop and phone', (count) => {
    for (const r of [rect, phone]) {
      const cx = (r.minX + r.maxX) / 2
      const anchors = Array.from({ length: count }, (_, i) =>
        at(`s${i}`, cx + Math.cos(i * 2.4) * (6 + i * 3), 400 + Math.sin(i * 2.4) * (6 + i * 3)))
      const out = solveCallouts(anchors, badge, r)
      expectNoOverlap(anchors, out)
      expectInside(anchors, out, r)
    }
  })

  it('splits identical anchors the same way whatever the input order', () => {
    const anchors = [at('a', 500, 400), at('b', 500, 400), at('c', 500, 400)]
    const out = solveCallouts(anchors, badge, rect)
    expectNoOverlap(anchors, out)
    const reversed = solveCallouts([...anchors].reverse(), badge, rect).reverse()
    expect(reversed).toEqual(out)
  })

  it('keeps crests inside the safe rect without new overlaps', () => {
    for (const [x, y] of [[12, 90], [1428, 90], [12, 870], [1428, 870]]) {
      const anchors = sofia(10, x, y)
      const out = solveCallouts(anchors, badge, rect)
      expectInside(anchors, out, rect)
      expectNoOverlap(anchors, out)
    }
  })

  it('only slides badges the shorter way apart without a leader', () => {
    const anchors = [at('plovdiv', 153, 477, 40), at('sofia', 72, 434, 57)]
    const out = solveCallouts(anchors, { ...badge, leader: 0 }, phone)
    expectNoOverlap(anchors, out)
    expect(out.map((c) => c.badgeY)).toEqual([477, 434])
  })

  it('lets a crest leave the screen with its anchor, without a jump at the edge', () => {
    const x = (anchorX: number) => solveCallouts([at('a', anchorX, 400)], badge, rect)[0].badgeX
    expect(Math.abs(x(rect.minX - 0.5) - x(rect.minX + 0.5))).toBeLessThan(1)
    expect(x(-400)).toBeLessThan(-300)
  })

  it('retracts monotonically and smoothly to zero as the pair spreads', () => {
    let last = solveCallouts(sofia(10), badge, rect).map(offset)
    for (let distance = 10.5; distance <= 260; distance += 0.5) {
      const now = solveCallouts(sofia(distance), badge, rect).map(offset)
      for (const [i, value] of now.entries()) {
        expect(value).toBeLessThanOrEqual(last[i] + 1e-6)
        expect(last[i] - value).toBeLessThan(4)
      }
      last = now
    }
    expect(last).toEqual([0, 0])
  })

  it('never snaps while a larger cluster zooms in', () => {
    const cluster = (zoom: number) => [[0, 0], [3, 1], [-2, 4], [5, -3], [-4, -2], [1, -6]].map(([x, y], i) =>
      at(`s${i}`, 700 + x * zoom, 450 + y * zoom))
    let last = solveCallouts(cluster(1), badge, rect)
    for (let zoom = 1.01; zoom < 60; zoom *= 1.01) {
      const now = solveCallouts(cluster(zoom), badge, rect)
      for (const [i, c] of now.entries()) {
        expect(Math.hypot(c.badgeX - last[i].badgeX, c.badgeY - last[i].badgeY)).toBeLessThan(30)
      }
      last = now
    }
  })
})
