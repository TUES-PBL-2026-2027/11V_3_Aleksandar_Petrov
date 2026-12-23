import { BoxGeometry, BufferGeometry, Matrix4, Vector3 } from 'three'
import { BENDS, FAR_STAIRS, OFFSET, farTerrace, mainWing } from '../demo/spartakVarna'
import { pathPoint, slotAt, slotLength, tierBack } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { stadium } from '../store'
import { type Seg, band, beamMatrix, boxMatrix, segPaths } from './band'

export const { shape } = stadium

/** the front wall's distance from the ring line on every slot */
export const WALL_D: Record<SlotId, number> = {
  N: OFFSET.main, NE: OFFSET.main, NW: OFFSET.main, E: OFFSET.falcon, SE: OFFSET.far, S: OFFSET.far, SW: OFFSET.far, W: OFFSET.guest,
}
const START = { NE: -90, SE: 0, SW: 90, NW: 180 }
type Bend = keyof typeof START

export const deg = (slot: Bend, degrees: number) => (degrees - START[slot]) / 90
export const arc = (slot: Bend, from: number, to: number): Seg => ({ slot, s0: deg(slot, from), s1: deg(slot, to) })
export const southS = (x: number) => slotAt(shape, 'S', -x)
export const length = (slot: SlotId) => slotLength(shape, slot, WALL_D[slot])

/** the stretches this half builds on, in degrees where a bend; tunnel and mast bays fill what lies between */
export const RUN = {
  paintedEnd: 114.5, tunnel: 117.75, closedFrom: 131, closedStair: 140,
  guestFrom: BENDS.guestFrom, guestTo: BENDS.guestTo, bayFrom: 239, bayTo: 246,
}
export const PAINTED: Seg[] = [{ slot: 'S', s0: southS(FAR_STAIRS[3]), s1: 1 }, arc('SW', 90, RUN.paintedEnd)]
/** terrace depths behind the front wall */
export const BACK = { bare: tierBack(farTerrace) - OFFSET.far, wing: tierBack(mainWing) - OFFSET.main }

/** a cross section of [metres behind the front wall, height] swept along stretches of the ring; uvs are metres */
export function sweep(segs: Seg[], profile: [d: number, y: number][]) {
  return band(profile.map(([d, y]) => ({ paths: segPaths(shape, segs, (slot) => WALL_D[slot] + d), y })))
}
export const paths = (segs: Seg[], d: number) => segPaths(shape, segs, (slot) => WALL_D[slot] + d)

/** points in the frame of one spot on the ring: x along it, z away from the pitch */
export function spot(slot: SlotId, s: number, d = 0) {
  const p = pathPoint(shape, slot, s, WALL_D[slot] + d)
  const rot = Math.atan2(p.nx, p.nz)
  return frame(p.x, p.z, rot)
}
export function frame(x: number, z: number, rot: number) {
  const [c, s] = [Math.cos(rot), Math.sin(rot)]
  const at = (lx: number, y: number, lz: number) => new Vector3(x + lx * c + lz * s, y, z - lx * s + lz * c)
  return {
    rot,
    at,
    box(lx: number, y: number, lz: number, sx: number, sy: number, sz: number) {
      const p = at(lx, y, lz)
      return boxMatrix(p.x, p.y, p.z, rot, sx, sy, sz)
    },
  }
}

export type V = [x: number, y: number, z: number]

/** collects what shares a material: unit boxes for one instanced mesh, ready geometry for one merged mesh */
export function farBag() {
  const boxes: Record<string, Matrix4[]> = {}
  const shells: Record<string, BufferGeometry[]> = {}
  const box = (name: string, m: Matrix4) => { (boxes[name] ??= []).push(m) }
  const add = (name: string, g: BufferGeometry) => { (shells[name] ??= []).push(g.index ? g.toNonIndexed() : g) }
  return {
    boxes,
    shells,
    box,
    add,
    beam(name: string, a: Vector3 | V, b: Vector3 | V, width: number, height = width) {
      const v = (p: Vector3 | V) => (Array.isArray(p) ? new Vector3(...p) : p)
      box(name, beamMatrix(v(a), v(b), width, height))
    },
    /** a box that keeps real uvs, for textured parts */
    block(name: string, m: Matrix4) {
      add(name, new BoxGeometry().applyMatrix4(m))
    },
    /** a rail following stretches of the ring */
    rail(name: string, segs: Seg[], d: number, y: number, width: number) {
      for (const path of paths(segs, d)) {
        for (let i = 1; i < path.length; i++) this.beam(name, [path[i - 1][0], y, path[i - 1][1]], [path[i][0], y, path[i][1]], width)
      }
    },
  }
}
export type Bag = ReturnType<typeof farBag>
