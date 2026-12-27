import { Matrix4 } from 'three'
import { aleksandarShalamanov, SLAVIA_ARC, SLAVIA_END, SLAVIA_REAR } from '../demo/aleksandarShalamanov'
import { rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { type Seg } from './band'

export const { shape } = aleksandarShalamanov
export const terrace = aleksandarShalamanov.tiers[0]
export const centerZ = shape.centerZ ?? 0
export const frontD = tierFront(terrace)
export const backD = tierBack(terrace)
export const topY = tierTop(terrace) + terrace.rise
export const walkY = rowHeight(terrace, terrace.rows - 1) + SLAVIA_REAR.walkRise

// east (Г) flat white portal wall and drive dimensions scaled from euro-10.jpg (wall height 7.7 m = 182 px)
export const SLAVIA_PORTAL = {
  outerX: 113.6,
  halfZ: 10.6,
  openHalf: 3.1,
  openH: 5.7,
  driveHalf: 4.1,
  driveEndX: 133.8,
} as const

// open bowl segments whose rear embankment, walkway and fence belong to SlaviaBowl
export const openSegs: Seg[] = [
  { slot: 'NE', s0: SLAVIA_ARC.seated, s1: SLAVIA_ARC.eastNorthEnd },
  { slot: 'SE', s0: SLAVIA_ARC.eastSouthStart, s1: 1 },
  { slot: 'S', s0: 0, s1: 1 },
  { slot: 'SW', s0: 0, s1: SLAVIA_ARC.westSouthEnd },
  { slot: 'NW', s0: SLAVIA_ARC.westNorthStart, s1: 1 - SLAVIA_ARC.seated },
]

// full front-wall segments on the open sides and curves (omits axial end gaps)
export const frontSegs: Seg[] = [
  { slot: 'NE', s0: 0, s1: SLAVIA_ARC.eastNorthEnd },
  { slot: 'SE', s0: SLAVIA_ARC.eastSouthStart, s1: 1 },
  { slot: 'S', s0: 0, s1: 1 },
  { slot: 'SW', s0: 0, s1: SLAVIA_ARC.westSouthEnd },
  { slot: 'NW', s0: SLAVIA_ARC.westNorthStart, s1: 1 },
]

// slot boundaries at the outer rear wall for wing walls
export const endOpening = (side: 'east' | 'west') => {
  const half = SLAVIA_END.gap[side] / 2
  const sign = side === 'east' ? 1 : -1
  const frontX = sign * (shape.a + Math.sqrt(Math.max(0, shape.r0 ** 2 - (centerZ) ** 2)))
  const backX = sign * (shape.a + Math.sqrt(Math.max(0, (shape.r0 + backD) ** 2 - (centerZ) ** 2)))
  return { half, sign, frontX, backX }
}

export const isCurveSlot = (slot: SlotId) => slot === 'NE' || slot === 'SE' || slot === 'SW' || slot === 'NW'

export interface MatrixBag {
  white: Matrix4[]
  concrete: Matrix4[]
  darkSteel: Matrix4[]
  rust: Matrix4[]
  plate: Matrix4[]
  glass: Matrix4[]
}

export const matrixBag = (): MatrixBag => ({
  white: [],
  concrete: [],
  darkSteel: [],
  rust: [],
  plate: [],
  glass: [],
})
