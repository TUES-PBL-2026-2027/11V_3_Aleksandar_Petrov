import { BoxGeometry, BufferGeometry, Vector3 } from 'three'
import { mainTerrace } from '../demo/ticha'
import { tierBack, tierTop } from '../stadium/geometry'
import { beamMatrix, boxMatrix } from './band'
import { kit } from './standKit'

/** the frame of Сектор А: along is x, back is metres behind its front wall */
export const main = kit('N')
export const TOP = tierTop(mainTerrace)
export const BACK = tierBack(mainTerrace)
/** the walkway behind lies a finger over the top tread */
export const WALK = TOP + 0.02

export type V = [x: number, y: number, z: number]

/** the ground outside, and the grass banks: colour and its share given back as light */
export const FOOT = -0.6
export const GRASS: [color: string, glow: number] = ['#46683a', 0.08]

const NAMES = [
  'white', 'concrete', 'bare', 'paint', 'steel', 'green', 'rust', 'sheet', 'cream', 'pink', 'window', 'asphalt', 'grass',
  'roofTop', 'roofUnder', 'banner',
] as const
export type Name = (typeof NAMES)[number]

/** every piece of my part, sorted by material */
export function mainBag() {
  const pieces = Object.fromEntries(NAMES.map((n) => [n, []])) as unknown as Record<Name, BufferGeometry[]>
  const add = (name: Name, g: BufferGeometry) => { pieces[name].push(g) }
  return {
    pieces,
    add,
    /** a box centred at x, y, z and turned about the vertical */
    box(name: Name, [x, y, z]: V, sx: number, sy: number, sz: number, rotY = 0) {
      add(name, new BoxGeometry().applyMatrix4(boxMatrix(x, y, z, rotY, sx, sy, sz)))
    },
    beam(name: Name, a: V, b: V, width: number, height = width) {
      add(name, new BoxGeometry().applyMatrix4(beamMatrix(new Vector3(...a), new Vector3(...b), width, height)))
    },
  }
}
export type Bag = ReturnType<typeof mainBag>

const RAIL = { height: 1, post: 2, bar: 0.16 }

/** a metre high railing along a line of floor points: two rails, posts and thin bars */
export function railing(bag: Bag, name: Name, line: V[]) {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]]
    const length = Math.hypot(b[0] - a[0], b[2] - a[2])
    const at = (t: number, up: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t]
    for (const up of [0.14, RAIL.height]) bag.beam(name, at(0, up), at(1, up), 0.05)
    const posts = Math.ceil(length / RAIL.post)
    for (let k = 0; k <= posts; k++) bag.beam(name, at(k / posts, 0), at(k / posts, RAIL.height), 0.07)
    const bars = Math.floor(length / RAIL.bar)
    for (let k = 1; k < bars; k++) bag.beam(name, at(k / bars, 0.14), at(k / bars, RAIL.height), 0.022)
  }
}
