import { pathPoint, rowDepth, rowHeight } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { CURVES, degS, northS, shape, southS, steppedFill, TIERS } from './ardaYardKit'
import type { ClubBag, V } from './minyorClubKit'

const pt2 = (slot: SlotId, s: number, d: number): [number, number] => {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, p.z]
}

/** the six open stair, ramp and wedge gaps left between blocks in arda.ts */
export function buildGapsAndStairs(bag: ClubBag) {
  // 1. wide yellow south stair (7 m) between B-13 (SW 172.4°) and B-12 (NW 188.4°), closing the kink
  const swEnd = degS('SW', CURVES.southEast[CURVES.southEast.length - 1])
  const nwStart = degS('NW', CURVES.southWest[0])
  steppedFill(
    bag,
    'aisleYellow',
    TIERS.ring,
    (d) => pt2('SW', swEnd, d),
    (d) => pt2('NW', nwStart, d),
    { subSteps: 2 },
  )
  // middle handrail running straight up the south wide yellow stair
  const midAt = (d: number, y: number): V => {
    const [ax, az] = pt2('SW', swEnd, d)
    const [bx, bz] = pt2('NW', nwStart, d)
    return [(ax + bx) / 2, y, (az + bz) / 2]
  }
  for (const r of [0, 3, 6, 9, 12]) {
    const d = rowDepth(TIERS.ring, r)
    const y = rowHeight(TIERS.ring, r)
    bag.beam('fenceSteel', midAt(d, y), midAt(d, y + 0.96), 0.045)
  }
  const d0 = rowDepth(TIERS.ring, 0)
  const d1 = rowDepth(TIERS.ring, TIERS.ring.rows - 1)
  bag.beam('fenceSteel', midAt(d0, rowHeight(TIERS.ring, 0) + 0.95), midAt(d1, rowHeight(TIERS.ring, TIERS.ring.rows - 1) + 0.95), 0.048)
  bag.beam('fenceSteel', midAt(d0, rowHeight(TIERS.ring, 0) + 0.5), midAt(d1, rowHeight(TIERS.ring, TIERS.ring.rows - 1) + 0.5), 0.034)

  // 2. light concrete ramps flanking sector Г: between A-1 & G-1 (NE) and between G-2 & V-21 (SE)
  steppedFill(
    bag,
    'concrete',
    TIERS.ring,
    (d) => pt2('NE', degS('NE', CURVES.west[CURVES.west.length - 1]), d),
    (d) => pt2('NE', degS('NE', CURVES.north[0] + 0.65), d),
    { lift: 0.02, subSteps: 2 },
  )
  steppedFill(
    bag,
    'concrete',
    TIERS.ring,
    (d) => pt2('SE', degS('SE', CURVES.fans[CURVES.fans.length - 1] - 0.65), d),
    (d) => pt2('SE', degS('SE', CURVES.east[0]), d),
    { lift: 0.02, subSteps: 2 },
  )

  // 3. thin concrete wedge closing the kink between G-1 (NE 358.5°) and G-2 (SE 8.1°)
  steppedFill(
    bag,
    'concrete',
    TIERS.benches,
    (d) => pt2('NE', degS('NE', CURVES.north[1] - 1.0), d),
    (d) => pt2('SE', degS('SE', CURVES.fans[0] + 1.0), d),
    { lift: 0.045, subSteps: 2 },
  )

  // 4. three bend-to-straight joins (east x = 24.3, east x = -25.1, west x = -39.1): one clean yellow stair over both half-aisles + V
  steppedFill(
    bag,
    'aisleYellow',
    TIERS.east,
    (d) => pt2('SE', degS('SE', CURVES.east[CURVES.east.length - 1] - 0.9), d),
    (d) => pt2('S', southS(24.3 - 0.95), d),
    { lift: 0.024, subSteps: 2 },
  )
  steppedFill(
    bag,
    'aisleYellow',
    TIERS.east,
    (d) => pt2('S', southS(-25.1 + 0.95), d),
    (d) => pt2('SW', degS('SW', CURVES.southEast[0] + 0.9), d),
    { lift: 0.024, subSteps: 2 },
  )
  steppedFill(
    bag,
    'aisleYellow',
    TIERS.ring,
    (d) => pt2('NW', degS('NW', CURVES.southWest[CURVES.southWest.length - 1] - 0.9), d),
    (d) => pt2('N', northS(-39.1 + 0.95), d),
    { lift: 0.024, subSteps: 2 },
  )
}
