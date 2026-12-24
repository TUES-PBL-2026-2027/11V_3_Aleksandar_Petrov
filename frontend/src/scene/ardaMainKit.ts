import { ShapeUtils, Vector2, Vector3 } from 'three'
import { arda, CURVES, ROOF, TIERS } from '../demo/arda'
import { pathPoint, rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import { Pile } from './minyorStandsKit'

export { Pile }
export const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
export const FLOOR = 0.02

/** world z on the west straight (-z) at depth d behind the front row line */
export const westZ = (d: number) => pathPoint(arda.shape, 'N', 0.5, d).z

/** point on the south start edge of block A-3 (slot NE) at depth d and height y */
const A3_S0 = (CURVES.west[0] - 270) / 90
export const a3At = (d: number, y: number) => {
  const p = pathPoint(arda.shape, 'NE', A3_S0, d)
  return new Vector3(p.x, y, p.z)
}

export const MAIN_Z = {
  frontWall: westZ(tierFront(TIERS.main)),
  row0: westZ(0),
  ringBack: westZ(tierBack(TIERS.ring)),
  mainShortBack: westZ(rowDepth(TIERS.main, 13)),
  mainBack: westZ(tierBack(TIERS.main)),
  boxFront: westZ(tierFront(TIERS.box)),
  boxBack: westZ(tierBack(TIERS.box)),
  lodgeFront: westZ(tierFront(TIERS.lodge)),
  lodgeBack: westZ(tierBack(TIERS.lodge)),
}

export const MAIN_Y = {
  frontWall: TIERS.main.h0,
  ringTop: tierTop(TIERS.ring),
  mainShortTop: rowHeight(TIERS.main, 12),
  mainTop: tierTop(TIERS.main),
  boxTop: tierTop(TIERS.box),
  lodgeTop: tierTop(TIERS.lodge),
  landing: rowHeight(TIERS.ring, 9),
}

export const FACADE = { x0: -18.8, x1: 23.8, z: -78, top: 9.6, mid: (ROOF.x[0] + ROOF.x[1]) / 2 } as const

/** underside height of the main roof at world z */
export const roofUnderAt = (z: number) =>
  ROOF.under[0] + (ROOF.under[1] - ROOF.under[0]) * (z - ROOF.z[0]) / (ROOF.z[1] - ROOF.z[0])

export const C = {
  concrete: '#93979c',
  concreteLight: '#b9b6af',
  concreteDark: '#8b8f95',
  concreteStep: '#a5a6a5',
  yellow: '#f2bf26',
  yellowRiser: '#c79919',
  facadeYellow: '#f7d917',
  blue: '#1c4fa8',
  navy: '#17318f',
  navyDark: '#13286e',
  white: '#eceef0',
  whiteSoft: '#d8dde2',
  roofFelt: '#3b4047',
  roofSoffit: '#c8cdd3',
  cabinGrey: '#414852',
  cabinDark: '#2a3038',
  steelGrey: '#7a828c',
  steelDark: '#353c46',
  railGrey: '#a3aab2',
  panelGrey: '#656c75',
  panelDark: '#2a2f37',
  rampWall: '#354052',
  carpet: '#272b32',
  asphalt: '#4a4f58',
  lineWhite: '#cfd4dc',
  darkVoid: '#12161c',
  warm: '#ffe6bc',
  warmLobby: '#e0bc86',
  warmWash: '#f7e1a8',
} as const

/** solid slab extruded along x from x0 to x1 with a (z, y) outline */
export function prism(pile: Pile, outline: [z: number, y: number][], x0: number, x1: number, colour?: string) {
  const [lo, hi] = x0 <= x1 ? [x0, x1] : [x1, x0]
  const area = ShapeUtils.area(outline.map(([z, y]) => new Vector2(z, y)))
  const ring = area >= 0 ? outline : [...outline].reverse()
  const tris = ShapeUtils.triangulateShape(ring.map(([z, y]) => new Vector2(z, y)), [])
  for (const tri of tris) {
    pile.tri(tri.map((i) => v(lo, ring[i][1], ring[i][0])), undefined, colour)
    pile.tri([...tri].reverse().map((i) => v(hi, ring[i][1], ring[i][0])), undefined, colour)
  }
  ring.forEach(([z, y], i) => {
    const [z2, y2] = ring[(i + 1) % ring.length]
    pile.quad(v(lo, y, z), v(hi, y, z), v(hi, y2, z2), v(lo, y2, z2), colour)
  })
}

/** axis-aligned box by min/max corners */
export const block = (pile: Pile, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, colour?: string) =>
  prism(pile, [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], x0, x1, colour)

/** straight pipe handrail between two 3D points with evenly spaced posts down to yBase */
export function railRun(pile: Pile, a: Vector3, b: Vector3, height: number, colour: string, step = 1.8) {
  const topA = a.clone().setY(a.y + height)
  const topB = b.clone().setY(b.y + height)
  const midA = a.clone().setY(a.y + height * 0.5)
  const midB = b.clone().setY(b.y + height * 0.5)
  pile.beam(topA, topB, 0.045, 0.045, colour)
  pile.beam(midA, midB, 0.03, 0.03, colour)
  const n = Math.max(1, Math.round(a.distanceTo(b) / step))
  for (let i = 0; i <= n; i++) {
    const p = a.clone().lerp(b, i / n)
    pile.beam(p, p.clone().setY(p.y + height), 0.038, 0.038, colour)
  }
}

export interface MainPiles {
  wall: Pile
  solid: Pile
  facadeYellow: Pile
  asphalt: Pile
  glass: Pile
  warm: Pile
  roofFascia: Pile
  tunnelSign: Pile
  canopySign: Pile
  roofLetters: Pile
  videoWall: Pile
  crestPanels: Pile
}
