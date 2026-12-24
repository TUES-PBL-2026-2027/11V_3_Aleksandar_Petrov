import { Color, Float32BufferAttribute } from 'three'
import { CURVES, HOUSE, LODGE, TIERS, TUNNEL } from '../demo/hristoBotevVratsa'
import { pathPoint, slotLength, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { stadium } from '../store'
import { type Bag, type P, type V, yardBag } from './ivayloYardKit'

export { path, yardBag, type Bag, type P, type V } from './ivayloYardKit'

export const A = stadium.shape.a
export const R0 = stadium.shape.r0
export const FRONT = tierFront(TIERS.west)
export const WALL_Y = TIERS.west.h0
export const GREEN = '#1f7a48'
export const PALE = '#c4b69e'
export const WHITE = '#e8e6de'
/** width of the earth bank behind the last row */
export const BANK = 9
/** the walk behind the red blocks */
export const WALK = 3

const rad = Math.PI / 180
/** degrees clockwise from +x round the bend on that side, d metres behind the first row's circle */
export const polar = (deg: number, d: number): P => [(Math.cos(deg * rad) >= 0 ? A : -A) + (R0 + d) * Math.cos(deg * rad), (R0 + d) * Math.sin(deg * rad)]
export const at3 = ([x, z]: P, y: number): V => [x, y, z]

/** the middle of the slanted way in, and its half width in degrees at d behind the first row */
export const NOTCH = { deg: (CURVES.northWest[1] + CURVES.northWest[2]) / 2, rows: 9, front: 5.6, back: 0.6 }
export const notchHalf = (d: number) => {
  const t = Math.min(1, Math.max(0, d / (NOTCH.rows * TIERS.west.rowDepth)))
  return (NOTCH.front - (NOTCH.front - NOTCH.back) * t) / R0 / rad
}

/** one cross section of the terrace: the point on the first row's circle, the way out, and the profile there */
export interface Station { x: number; z: number; nx: number; nz: number; slot: string; t: TierProfile; back: number; top: number; lodge: boolean; bare: boolean }
export const out = (s: Station, d: number): P => [s.x + s.nx * d, s.z + s.nz * d]
export const degOf = (s: Station) => Math.atan2(s.nz, s.nx) / rad

const ORDER = ['NW', 'N', 'NE', 'SE', 'S', 'SW']
/** every built block but the seats under the roof, clockwise from the north-west */
export const STATIONS: Station[] = stadium.blocks
  .filter((b) => b.standId !== 'SVIP')
  .sort((a, b) => ORDER.indexOf(a.slot) - ORDER.indexOf(b.slot) || a.s0 - b.s0)
  .flatMap((b) => {
    const n = Math.max(1, Math.ceil((b.s1 - b.s0) * slotLength(stadium.shape, b.slot, 10)))
    return Array.from({ length: n + 1 }, (_, i) => {
      const p = pathPoint(stadium.shape, b.slot, b.s0 + (b.s1 - b.s0) * i / n, 0)
      return { x: p.x, z: p.z, nx: p.nx, nz: p.nz, slot: b.slot, t: b.profile, back: tierBack(b.profile), top: tierTop(b.profile), lodge: b.standId === 'VIP', bare: !!b.standing }
    })
  })

/** stretches of the ring whose stations pass the test, broken at the open gaps */
export function runs(keep: (s: Station) => boolean = () => true) {
  const list: Station[][] = []
  let run: Station[] = []
  for (const s of STATIONS) {
    const last = run[run.length - 1]
    if (last && (!keep(s) || Math.hypot(s.x - last.x, s.z - last.z) > 3)) { list.push(run); run = [] }
    if (keep(s)) run.push(s)
  }
  list.push(run)
  return list.filter((r) => r.length > 1)
}

export const inHouse = (s: Station) => s.nz < -0.99 && s.x > HOUSE.x[0] && s.x < HOUSE.x[1]
export const inLodge = (s: Station) => s.nz < -0.99 && s.x >= LODGE[0] - 0.01 && s.x <= LODGE[1] + 0.01
export const inNotch = (s: Station, d = FRONT) => s.slot === 'NE' && Math.abs(degOf(s) - NOTCH.deg) < notchHalf(d)
export const inTunnel = (x: number, z: number) => z < 0 && x > TUNNEL[0] - 0.3 && x < TUNNEL[1] + 0.3

/** a closed face under a terrace's stepped profile, on the line `point(d)` */
export function endFace(bag: Bag, t: TierProfile, point: (d: number) => P, name = `concrete|${PALE}`) {
  const face = (d0: number, d1: number, y: number) => bag.quad(name, at3(point(d0), 0), at3(point(d1), 0), at3(point(d1), y), at3(point(d0), y))
  face(tierFront(t), t.d0, t.h0)
  for (let r = 0; r < t.rows; r++) face(t.d0 + r * t.rowDepth, t.d0 + (r + 1) * t.rowDepth, t.h0 + r * t.rise)
}

/** one list per material, each piece carrying its colour by vertex: names are `material|colour` */
export function merged(fill: (bag: Bag) => void) {
  const bag = yardBag()
  fill(bag)
  const pieces: Record<string, (typeof bag.pieces)[string]> = {}
  for (const [key, list] of Object.entries(bag.pieces)) {
    const [name, hex = '#ffffff'] = key.split('|')
    const { r, g, b } = new Color(hex)
    for (const piece of list) {
      const count = piece.getAttribute('position').count
      piece.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
      ;(pieces[name] ??= []).push(piece)
    }
  }
  return pieces
}
