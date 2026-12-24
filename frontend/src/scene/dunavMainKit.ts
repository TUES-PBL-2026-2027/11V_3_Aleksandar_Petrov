import { ShapeUtils, Vector2, Vector3 } from 'three'
import { dunav, ROOF, TIERS } from '../demo/dunav'
import { pathPoint, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { Pile } from './minyorStandsKit'

export { Pile }
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const FLOOR = 0.03
export const WALK_Y = tierTop(TIERS.ring)

/** point on the bowl ring at depth d behind the front row line, at height y */
export const ringAt = (slot: SlotId, s: number, d: number, y: number) => {
  const p = pathPoint(dunav.shape, slot, s, d)
  return new Vector3(p.x, y, p.z)
}

/** world z on the west straight (-z) and east straight (+z) at depth d behind the front row line */
export const westZ = (d: number) => pathPoint(dunav.shape, 'N', 0.5, d).z
export const eastZ = (d: number) => pathPoint(dunav.shape, 'S', 0.5, d).z

export const WEST = {
  frontWall: westZ(tierFront(TIERS.covered)),
  coveredBack: westZ(tierBack(TIERS.covered)),
  ringBack: westZ(tierBack(TIERS.ring)),
  coveredTop: tierTop(TIERS.covered),
}

export const EAST = {
  frontWall: eastZ(tierFront(TIERS.ring)),
  ringBack: eastZ(tierBack(TIERS.ring)),
}

/** underside height of the west roof at world z */
export const roofUnderAt = (z: number) =>
  ROOF.under[0] + (ROOF.under[1] - ROOF.under[0]) * (z - ROOF.z[0]) / (ROOF.z[1] - ROOF.z[0])

export const C = {
  concrete: '#cec9be',
  concreteLight: '#dedbd3',
  concreteDark: '#aba59a',
  concreteOld: '#bab4a8',
  cream: '#dfd2b8',
  creamPlinth: '#c1b8a6',
  white: '#e7e8e4',
  whiteShade: '#9aa0a8',
  tunnelCeiling: '#58606a',
  roofEdge: '#cfd5db',
  roofDark: '#2c333c',
  steelBlue: '#1a3f7d',
  steelBlueDark: '#122c59',
  railBlue: '#1d4c96',
  gateBlue: '#193e7a',
  tunnelBlue: '#19478f',
  tunnelRib: '#5b7eb0',
  boardNavy: '#132445',
  charcoal: '#20242a',
  darkVoid: '#13171d',
  frameWhite: '#e6e8ea',
  lampBox: '#dde2e7',
  warm: '#ffdca8',
  warmDim: '#b88c52',
  lampGlow: '#fff4dc',
}

/** extrudes a (z, y) polygon along x from x0 to x1, with optional holes in (z, y) */
export function prismHoled(
  pile: Pile,
  outline: [z: number, y: number][],
  holes: [z: number, y: number][][],
  x0: number,
  x1: number,
  colour?: string,
) {
  const [lo, hi] = x0 <= x1 ? [x0, x1] : [x1, x0]
  const orient = (ring: [number, number][], ccwWanted: boolean) => {
    const area = ShapeUtils.area(ring.map(([z, y]) => new Vector2(z, y)))
    return (area >= 0) === ccwWanted ? ring : [...ring].reverse()
  }
  const outer = orient(outline, true)
  const inner = holes.map((h) => orient(h, false))
  const all = [...outer, ...inner.flat()]
  const tris = ShapeUtils.triangulateShape(
    outer.map(([z, y]) => new Vector2(z, y)),
    inner.map((h) => h.map(([z, y]) => new Vector2(z, y))),
  )
  for (const tri of tris) {
    pile.tri(tri.map((i) => v(lo, all[i][1], all[i][0])), undefined, colour)
    pile.tri([...tri].reverse().map((i) => v(hi, all[i][1], all[i][0])), undefined, colour)
  }
  const extrudeRing = (ring: [number, number][]) => {
    ring.forEach(([z, y], i) => {
      const [z2, y2] = ring[(i + 1) % ring.length]
      pile.quad(v(lo, y, z), v(hi, y, z), v(hi, y2, z2), v(lo, y2, z2), colour)
    })
  }
  extrudeRing(outer)
  inner.forEach(extrudeRing)
}

/** solid slab extruded along x from x0 to x1 with a (z, y) outline */
export const prism = (pile: Pile, outline: [z: number, y: number][], x0: number, x1: number, colour?: string) =>
  prismHoled(pile, outline, [], x0, x1, colour)

/** axis-aligned box by min/max corners */
export const block = (pile: Pile, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, colour?: string) =>
  prism(pile, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1, colour)

/** regular polygon approximation of a circle in (z, y) for holed webs */
export function circleHole(cz: number, cy: number, r: number, segs = 12): [number, number][] {
  return Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2
    return [cz + Math.cos(a) * r, cy + Math.sin(a) * r]
  })
}

export interface MainPiles {
  wall: Pile
  solid: Pile
  sheetTop: Pile
  sheetUnder: Pile
  glass: Pile
  warm: Pile
  cage: Pile
  banner: Pile
  board: Pile
}
