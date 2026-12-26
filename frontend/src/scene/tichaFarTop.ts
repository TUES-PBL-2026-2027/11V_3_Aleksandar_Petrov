import { BENDS, FAR_END_X, FAR_STAIRS, farTerrace, ticha } from '../demo/ticha'
import { pathPoint, samples, slotAt, slotLength, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import { band, type Path } from './band'
import { paint } from './canvasTextures'
import { type Bag, FOOT, type Name, type V, localBasis, railing, uprightCard } from './tichaFarKit'
import { signFont } from './signFont'

const { shape } = ticha
const FRONT = tierFront(farTerrace)
const BACK = tierBack(farTerrace)
const TOP = tierTop(farTerrace)
const WALK_W = 2.2
const STAIR_GAP = 0.95
/** how far the grass slope runs out */
const BANK = 6

/** canvas texture for the low white "1913" board before the halfway camera cabin */
export function board1913Texture() {
  return paint(632, 128, (g) => {
    g.fillStyle = '#eceee9'
    g.fillRect(0, 0, 632, 128)
    g.strokeStyle = '#12814f'
    g.lineWidth = 10
    g.strokeRect(5, 5, 622, 118)
    g.fillStyle = '#12814f'
    g.font = signFont(800, 84, false, 'plain')
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('1913', 316, 68)
  })
}

const pt = (slot: SlotId, s: number, d: number, y: number): V => {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, y, p.z]
}

const ease = (t: number) => { const k = Math.min(1, Math.max(0, t)); return k * k * (3 - 2 * k) }
/** the paved square behind the visitors narrows into the walkway, which widens again round the mast and cabin of the left bend */
export const SQUARE_END = 8
const walkWidth = (slot: SlotId, s: number) => WALK_W
  + (slot === 'SE' ? (SQUARE_END - WALK_W) * (1 - ease((s - BENDS.guestTo) / 0.31)) : slot === 'SW' ? 3 * ease((s - 0.1) / 0.25) : 0)
const slopeFoot = (slot: SlotId, s: number) => BACK + walkWidth(slot, s) + BANK

function railSpan(bag: Bag, name: Name, slot: SlotId, s0: number, s1: number, d = BACK + 0.08, y = TOP, h = 1.0) {
  const line = samples(slot, s0, s1).map((s) => pt(slot, s, d, y))
  railing(bag, name, line, h, 2.0, 0.19)
}

/** point 3: top railings (alternating white/green per c5/c7), 2 m paved walkway, grass slope behind Сектор Б */
function buildFarTop(bag: Bag) {
  // railings matching c5.png / c7.png from visitors' curve (+x) to left bend (-x)
  railSpan(bag, 'green', 'SE', BENDS.guestTo + 0.01, 0.99)

  const sAt = (x: number) => slotAt(shape, 'S', -x)
  const lenS = slotLength(shape, 'S', BACK)
  const gapS = STAIR_GAP / lenS
  // B-2 (x 48.5 to 24): white
  railSpan(bag, 'white', 'S', sAt(FAR_STAIRS[0]) + gapS, sAt(FAR_STAIRS[1]) - gapS)
  // B-3 (x 24 to 0): green
  railSpan(bag, 'green', 'S', sAt(FAR_STAIRS[1]) + gapS, sAt(FAR_STAIRS[2]) - gapS)
  // B-4 (x 0 to -24.7): white
  railSpan(bag, 'white', 'S', sAt(FAR_STAIRS[2]) + gapS, sAt(FAR_STAIRS[3]) - gapS)
  // green painted steps (x -24.7 to -49.1): alternating white/green stretches (c5, c7)
  const gs0 = sAt(FAR_STAIRS[3]) + gapS
  const gs1 = sAt(FAR_STAIRS[4]) - gapS
  const gSegs: [Name, number, number][] = [
    ['white', 0, 0.22],
    ['green', 0.22, 0.50],
    ['white', 0.50, 0.72],
    ['green', 0.72, 1],
  ]
  for (const [mat, a, b] of gSegs) {
    railSpan(bag, mat, 'S', gs0 + (gs1 - gs0) * a, gs0 + (gs1 - gs0) * b)
  }
  // B-5 on SW bend: white near the stair, green across the middle, white to the end wall
  railSpan(bag, 'white', 'SW', 0.02, 0.24)
  railSpan(bag, 'green', 'SW', 0.24, 0.48)
  railSpan(bag, 'white', 'SW', 0.48, BENDS.farLeft - 0.01)

  // continuous paved walkway behind the top row and grass embankment down to y -0.6
  const segs: { slot: SlotId; s0: number; s1: number }[] = [
    { slot: 'SE', s0: BENDS.guestTo, s1: 1 },
    { slot: 'S', s0: 0, s1: 1 },
    { slot: 'SW', s0: 0, s1: BENDS.farLeft },
  ]
  const rowAt = (at: number | typeof slopeFoot, y: number): Path[] => segs.map(({ slot, s0, s1 }) =>
    samples(slot, s0, s1).map((s) => {
      const p = pathPoint(shape, slot, s, typeof at === 'number' ? at : at(slot, s))
      return [p.x, p.z, y] as [number, number, number]
    }),
  )

  const edge = (slot: SlotId, s: number) => BACK + walkWidth(slot, s)
  bag.add('asphalt', band([
    { paths: rowAt(BACK - 0.05, TOP - 0.3), y: 0 },
    { paths: rowAt(BACK - 0.05, TOP + 0.01), y: 0 },
    { paths: rowAt(edge, TOP + 0.01), y: 0 },
  ]))
  bag.add('grass', band([
    { paths: rowAt(edge, TOP + 0.01), y: 0 },
    { paths: rowAt(slopeFoot, FOOT), y: 0 },
  ]))
}

/** point 5: plain side wall sealing the left bend at BENDS.farLeft, green/white cabin by the pole */
function buildFarLeft(bag: Bag) {
  const s = BENDS.farLeft
  const t = 0.32
  const edge = BACK + walkWidth('SW', s)
  const inner = (d: number, y: number): V => pt('SW', s, d, y)
  const outer = (d: number, y: number): V => {
    const p = pathPoint(shape, 'SW', s, d)
    return [Math.min(FAR_END_X, p.x) - t, y, p.z]
  }
  const hAt = (d: number) => d <= farTerrace.d0
    ? farTerrace.h0 + 0.1
    : Math.min(TOP + 0.45, farTerrace.h0 + ((d - farTerrace.d0) / (BACK - farTerrace.d0)) * (TOP - farTerrace.h0) + 0.45)

  // plain side wall sealing the open end of the terrace and the walkway edge
  const ds = [FRONT, farTerrace.d0, BACK, edge]
  for (let i = 0; i < ds.length - 1; i++) {
    const [d0, d1] = [ds[i], ds[i + 1]]
    const [y0, y1] = [hAt(d0), hAt(d1)]
    bag.quad('bare', [inner(d0, -0.05), inner(d1, -0.05), inner(d1, y1), inner(d0, y0)])
    bag.quad('bare', [outer(d0, -0.05), outer(d1, -0.05), outer(d1, y1), outer(d0, y0)])
    bag.quad('bare', [inner(d0, y0), inner(d1, y1), outer(d1, y1), outer(d0, y0)])
  }
  // close front and back caps of the side wall
  bag.quad('bare', [inner(FRONT, -0.05), outer(FRONT, -0.05), outer(FRONT, hAt(FRONT)), inner(FRONT, hAt(FRONT))])
  bag.quad('bare', [inner(edge, -0.05), outer(edge, -0.05), outer(edge, TOP + 0.45), inner(edge, TOP + 0.45)])

  // the slope's end face
  bag.quad('grass', [inner(edge, TOP), inner(slopeFoot('SW', s), FOOT), inner(edge, FOOT), inner(edge, FOOT)])

  // green and white cabin beside the SW light pole in rS1
  const cx = -74.7
  const cz = 46.5
  const rot = 0.52
  const baseY = TOP - 0.15
  const cab = localBasis([cx, baseY, cz], rot)
  // walls drop down below ground so it never floats on the embankment
  bag.box('green', [cx, (baseY + 1.45) / 2 - 0.3, cz], 2.7, baseY + 1.45 + 0.6, 2.1, rot)
  bag.box('white', [cx, baseY + 2.0, cz], 2.72, 1.05, 2.12, rot)
  bag.box('white', [cx, baseY + 2.6, cz], 3.0, 0.14, 2.4, rot)
  bag.box('green', [cx, baseY + 2.72, cz], 2.96, 0.08, 2.36, rot)
  // dark windows properly aligned in the cabin's local frame (pitch side, rear and outer end)
  for (const lz of [-1.07, 1.07]) {
    bag.box('window', cab(0, 1.98, lz), 1.56, 0.72, 0.04, rot)
    bag.box('white', cab(0, 1.98, lz + Math.sign(lz) * 0.025), 0.05, 0.74, 0.02, rot)
  }
  for (const lx of [-1.37, 1.37]) {
    bag.box('window', cab(lx, 1.98, 0), 0.04, 0.72, 1.15, rot)
  }
}

/** point 7: halfway camera cabin in front of Сектор Б (2.2 x 1.6 x 2 at x 0.8, z 41) + low white "1913" board */
function buildCameraCabin(bag: Bag) {
  const x = 0.8
  const z = 41.0
  const [w, d, h] = [2.2, 1.6, 2.0]
  bag.box('concrete', [x, 0.03, z], w + 0.2, 0.06, d + 0.2)
  bag.box('white', [x, h / 2, z], w, h, d)
  bag.box('white', [x, h + 0.05, z], w + 0.18, 0.1, d + 0.18)
  // dark window facing the pitch (-z) with white mullion
  bag.box('window', [x, 1.38, z - d / 2 - 0.015], 1.48, 0.76, 0.03)
  bag.box('white', [x, 1.38, z - d / 2 - 0.032], 0.05, 0.78, 0.02)
  // small green base stripe matching cabin weathering
  bag.box('green', [x, 0.12, z - d / 2 - 0.01], w + 0.01, 0.12, 0.02)

  // low white "1913" board before the cabin (facing -z toward the pitch)
  const bx = 0.8
  const bz = 39.45
  const [bw, bh, bd] = [4.2, 0.85, 0.1]
  bag.box('white', [bx, bh / 2 + 0.02, bz], bw, bh, bd)
  bag.box('green', [bx, 0.02, bz], bw + 0.04, 0.04, bd + 0.04)
  const card = uprightCard([bx, bh / 2 + 0.02, bz - bd / 2 - 0.01], [0, 0, -1], bw, bh)
  return card
}

/** points 3, 5, 7: top of Сектор Б, left bend end wall/cabin, halfway camera cabin + "1913" board */
export function buildTopAndCabin(bag: Bag) {
  buildFarTop(bag)
  buildFarLeft(bag)
  return buildCameraCabin(bag)
}
