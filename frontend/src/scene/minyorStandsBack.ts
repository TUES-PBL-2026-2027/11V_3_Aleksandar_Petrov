import { minyor, TURNS } from '../demo/minyor'
import { slotAt, tierBack, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { at, GROUND } from './minyorStandsKit'

export const { shape, tiers } = minyor
export const [TERRACE, UPPER_TIER, FAR, CURVE] = tiers
/** the notch of the small terrace: its two stairs and what lies between them, as x on the north straight */
export const STAIRS = [[-16.5, -13], [14.5, 17.5]]
export const NOTCH = [STAIRS[0][0], STAIRS[1][1]]
export const TOP = UPPER_TIER.h0
export const north = (x: number) => slotAt(shape, 'N', x)

export type Run = [slot: SlotId, s0: number, s1: number]
/** the stands clockwise, from the free end of Б-1 to the free end of А-8 */
export const RING: Run[] = [['SE', TURNS.seEnd, 1], ['S', 0, 1], ['SW', 0, 1], ['W', 0, 1], ['NW', 0, 1], ['N', 0, 1], ['NE', 0, TURNS.neEnd]]

/** the lower terrace standing at a ring position */
export const tierAt = (slot: SlotId, s: number) =>
  slot === 'S' || slot === 'SE' || (slot === 'SW' && s < TURNS.swSeats) ? FAR : slot === 'SW' && s < TURNS.swWall ? CURVE : TERRACE

export type Kind = 'hill' | 'notch' | 'stair' | 'far' | 'curve'
export function kindAt(slot: SlotId, s: number): Kind {
  if (tierAt(slot, s) === FAR) return 'far'
  if (slot === 'SW') return s < TURNS.swWall ? 'curve' : 'hill'
  if (slot !== 'N') return 'hill'
  const x = at('N', s, 0, 0).x
  if (STAIRS.some(([a, b]) => x > a && x < b)) return 'stair'
  return x > NOTCH[0] && x < NOTCH[1] ? 'notch' : 'hill'
}

/**
 * what stands behind a terrace, as seven [d, y] points: walk from the top row, a wall, a ledge, a second wall, the climb to the crest and the fall to the ground
 */
export function backProfile(slot: SlotId, s: number, kind: Kind): [d: number, y: number][] {
  const tier = tierAt(slot, s)
  const [back, top] = [tierBack(tier), tierTop(tier)]
  if (kind === 'far') {
    const d = back + 2.5
    return [[back, top], [d, top], [d, top], [d + 0.4, top], [d + 0.4, top], [d + 0.8, top], [d + 8, GROUND]]
  }
  if (kind === 'curve') {
    const d = back + 0.3
    return [[back, top], [d, top], [d, top + 1.5], [d + 2.5, top + 1.5], [d + 2.5, top + 1.5], [d + 7, top + 3], [d + 12, GROUND]]
  }
  const wall = back + 3
  if (kind !== 'hill') {
    // the stair's floor stays low as far as its head, where the notch's floor begins
    const [d, y] = kind === 'stair' ? [19.8, TOP - 0.03] : [wall, TOP - 0.03]
    return [[back, top], [d, top], [d, y], [26.8, y], [26.8, 11.6], [29.6, 12.4], [46, GROUND]]
  }
  // behind the east end the wall sinks to nothing between x 45 and 62, and the hill with it
  const f = slot === 'NE' ? Math.min(1, Math.max(0, (62 - at(slot, s, wall, 0).x) / 17)) : 1
  const walk = back + 2 + f
  const high = top + 3.12 * f
  // the hill is low behind the bare curve and climbs along the first third of the bend
  const grow = slot === 'NW' ? Math.min(1, 0.3 + s * 7 / 3) : slot === 'W' || slot === 'SW' ? 0.3 : 1
  return [[back, top], [walk, top], [walk, high], [walk, high], [walk, high], [walk + 1 + 13 * f, high + 4 * f * grow], [walk + 6 + f * (10 + 14.4 * grow), GROUND]]
}

/** the ring split wherever what is behind it changes */
export function sections() {
  return RING.flatMap(([slot, s0, s1]) => {
    const cuts = slot === 'N' ? [...STAIRS.flat().map(north)] : slot === 'SW' ? [TURNS.swSeats, TURNS.swWall] : []
    const edges = [s0, ...cuts.sort((a, b) => a - b), s1]
    return edges.slice(1).map((to, i) => ({ slot, s0: edges[i], s1: to, kind: kindAt(slot, (edges[i] + to) / 2) }))
  })
}
