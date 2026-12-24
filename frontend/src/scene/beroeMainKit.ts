import { ShapeUtils, Vector2, Vector3 } from 'three'
import { beroe, MAIN_STAIRS, ROOF, TIERS } from '../demo/beroe'
import { pathPoint, slotAt, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { ATLAS_ROW_COUNT } from './beroeMainTex'
import { tierProfile } from './extrude'
import { Pile } from './minyorStandsKit'

export { Pile }
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const GROUND = -0.62

/** world z of a point `d` metres behind the north front row line */
export const northZ = (d: number) => pathPoint(beroe.shape, 'N', 0.5, d).z
export const northX = (x: number) => slotAt(beroe.shape, 'N', x)

export const C = {
  green: '#12804a',
  brightGreen: '#1ea85d',
  railGreen: '#267d50',
  darkGreen: '#154d32',
  white: '#eceee9',
  offWhite: '#dcdfd9',
  grey: '#a2a9a8',
  steel: '#9aa2a4',
  darkSteel: '#5d6568',
  charcoal: '#23272c',
  black: '#171a1f',
  roofRed: '#8a4a47',
  roofUnder: '#9fa7a5',
  roofBlue: '#9aa8b6',
  concrete: '#d4cfc2',
  concreteDark: '#aba69a',
  yellow: '#d9c23c',
  warm: '#c79b5c',
  warmBright: '#ffe5b0',
  seatGrey: '#7a9484',
  rust: '#8f4c38',
}

/** 24 structural girder / pilaster x-positions across the main stand */
export const GIRDERS = Array.from({ length: 24 }, (_, i) => -50.2 + i * (92.8 / 23))

/** main roof heights at a given z */
export const roofUnderAt = (z: number) => ROOF.under[0] + (ROOF.under[1] - ROOF.under[0]) * (z - ROOF.z[0]) / (ROOF.z[1] - ROOF.z[0])
export const roofTopAt = (z: number) => roofUnderAt(z) + ROOF.fascia

/** lower rear building roof height from z = -94 to z = ROOF.back (-106.5) */
export const LOWER_ROOF = { z0: -94, z1: ROOF.back, y0: 19.0, y1: 17.2 }
export const lowerRoofAt = (z: number) => LOWER_ROOF.y0 + (LOWER_ROOF.y1 - LOWER_ROOF.y0) * (z - LOWER_ROOF.z0) / (LOWER_ROOF.z1 - LOWER_ROOF.z0)

/** key north stand z & y coordinates derived from beroe.ts tiers */
export const STAND_Z = {
  frontWall: northZ(tierFront(TIERS.ring)),
  ringBack: northZ(tierBack(TIERS.ring)),
  upperFront: northZ(tierFront(TIERS.upper)),
  upperBack: northZ(tierBack(TIERS.upper)),
  midBack: northZ(tierBack(TIERS.middle)),
  vipFront: northZ(tierFront(TIERS.vip)),
  vipBack: northZ(tierBack(TIERS.vip)),
}

export const STAND_Y = {
  ringTop: tierTop(TIERS.ring),
  upperFront: TIERS.upper.h0,
  upperTop: tierTop(TIERS.upper),
  midTop: tierTop(TIERS.middle),
  vipFront: TIERS.vip.h0,
  vipTop: tierTop(TIERS.vip),
}

export const STAIR_COUNT = MAIN_STAIRS.length

/** a solid extruded slab from x0 to x1 with outward-facing normals on both caps and all sides */
export function prism(pile: Pile, outline: [z: number, y: number][], x0: number, x1: number, colour?: string) {
  const [lo, hi] = x0 <= x1 ? [x0, x1] : [x1, x0]
  const pts = outline.map(([z, y]) => new Vector2(z, y))
  // ensure positive area (CCW in (z,y)) so x = lo faces -x and x = hi faces +x
  const area = ShapeUtils.area(pts)
  const ccw = area >= 0 ? outline : [...outline].reverse()
  const ccwPts = ccw.map(([z, y]) => new Vector2(z, y))
  for (const tri of ShapeUtils.triangulateShape(ccwPts, [])) {
    pile.tri(tri.map((i) => v(lo, ccw[i][1], ccw[i][0])), undefined, colour)
    pile.tri([...tri].reverse().map((i) => v(hi, ccw[i][1], ccw[i][0])), undefined, colour)
  }
  ccw.forEach(([z, y], i) => {
    const [z2, y2] = ccw[(i + 1) % ccw.length]
    pile.quad(v(lo, y, z), v(hi, y, z), v(hi, y2, z2), v(lo, y2, z2), colour)
  })
}

/** axis-aligned box by min/max corners */
export const block = (pile: Pile, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, colour?: string) =>
  prism(pile, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1, colour)

/** stepped side outline of a north tier down to ground, as [z, y] */
export function tierSideOutline(tier: TierProfile, yFloor = GROUND): [number, number][] {
  const p = tierProfile({ ...tier, openBack: true, fascia: tier.h0 }).slice(1, -1)
  return [[northZ(p[0][0]), yFloor], ...p.map(([d, y]): [number, number] => [northZ(d), y]), [northZ(p[p.length - 1][0]), yFloor]]
}

/** place a card showing atlas row `row` (0..7) from bottom-left `a` to bottom-right `b`, height `h` */
export function atlasCard(pile: Pile, a: Vector3, b: Vector3, h: number, row: number, u0 = 0, u1 = 1) {
  const v1 = 1 - row / ATLAS_ROW_COUNT
  const v0 = 1 - (row + 1) / ATLAS_ROW_COUNT
  pile.quad(a, b, v(b.x, b.y + h, b.z), v(a.x, a.y + h, a.z), undefined, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]])
}

export interface MainPiles {
  wall: Pile
  solid: Pile
  metal: Pile
  glass: Pile
  clearGlass: Pile
  warm: Pile
  signs: Pile
  entrance: Pile
  shelter: Pile
  glow: Pile
}
