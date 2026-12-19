import type { Matrix4, Vector3 } from 'three'
import { slotLength } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { beamMatrix } from './band'

export const CORE_D = 22.8
export const OUTER_D = 25.0
export const LIP_DROP = 1.55

/** structural bays of a slot, shared by the roof trusses and the exoskeleton under them */
export function bayCount(slot: SlotId) {
  const { inner, outer } = stadium.roof
  return Math.max(3, Math.round(slotLength(stadium.shape, slot, (inner + outer) / 2) / 6.5))
}

export const beam = (batch: Matrix4[], a: Vector3, b: Vector3, width: number, height?: number) => {
  batch.push(beamMatrix(a, b, width, height))
}
