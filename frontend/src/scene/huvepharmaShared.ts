import { Matrix4, Vector3 } from 'three'
import { pathPoint, slotLength } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { beamMatrix } from './band'
import { frontOf } from './layout'

export const COLOUR = { steel: '#d9dcda', dark: '#33383d', cream: '#d8d2bf', concrete: '#a5a7a4', green: '#0b5a33' }

/** the four floodlight masts; the lamps hang at the top */
export const MASTS = [{ x: 72, z: -51 }, { x: -73, z: -55 }, { x: -70.5, z: 49 }, { x: 67.5, z: 52 }]
export const MAST_HEIGHT = 36
/** the doors in the away fans' glass fence on Г, metres from the middle of the stand */
export const FENCE_DOORS = { at: [-29, -10.5, 10.5, 29], width: 1.3 }

/**
 * one stand's own frame: `along` in metres from the middle of the stand (left to right as seen from the pitch),
 * `y` up, `back` in metres behind the stand's front wall (negative is towards the pitch)
 */
export function standFrame(slot: SlotId) {
  const { shape } = stadium
  const { d0 } = frontOf(slot)
  const length = slotLength(shape, slot, 0)
  const at = (along: number, y: number, back: number) => {
    const p = pathPoint(shape, slot, 0.5 + along / length, d0 + back)
    return new Vector3(p.x, y, p.z)
  }
  const [o, x, z] = [at(0, 0, 0), at(1, 0, 0), at(0, 0, 1)]
  const basis = new Matrix4().makeBasis(x.sub(o), new Vector3(0, 1, 0), z.sub(o))
  return {
    at,
    // this frame is left handed, which would turn the box inside out; a box is symmetric, so its width is mirrored back
    /** a box centred at (along, y, back), `w` long along the stand, `h` high, `d` deep */
    box: (along: number, y: number, back: number, w: number, h: number, d: number) =>
      new Matrix4().makeTranslation(at(along, y, back)).multiply(basis).multiply(new Matrix4().makeScale(-w, h, d)),
    beam: (a: [number, number, number], b: [number, number, number], width: number, height = width) => beamMatrix(at(...a), at(...b), width, height),
  }
}
