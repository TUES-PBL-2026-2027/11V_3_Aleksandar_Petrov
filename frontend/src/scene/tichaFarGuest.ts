import { BENDS, farTerrace, guestShallow, guestTerrace, ticha } from '../demo/ticha'
import { pathPoint, rowDepth, rowHeight, samples, tierBack, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { band, type Path } from './band'
import { type Bag, FOOT, type Name, type V } from './tichaFarKit'
import { SQUARE_END } from './tichaFarTop'

const { shape } = ticha
const LIFT = 0.025
const RISER_OUT = 0.045
const HOOP_W = 1.9
const HOOP_H = 1.1
const HOOP_R = 0.035

const pt = (s: number, d: number, y: number): V => {
  const p = pathPoint(shape, 'SE', s, d)
  return [p.x, y, p.z]
}

/** jagged green/bare boundary along the visitors' terrace matching rE.png */
function greenStartRow(profile: TierProfile, t: number) {
  if (profile === guestShallow) return t < 0.55 ? 2 : 3
  if (t < 0.16) return 5
  if (t < 0.34) return 4
  if (t < 0.52) return 6
  if (t < 0.74) return 5
  if (t < 0.88) return 6
  return 5
}

function paintCurve(bag: Bag, profile: TierProfile, s0: number, s1: number, segs: number) {
  for (let i = 0; i < segs; i++) {
    const a = s0 + ((s1 - s0) * i) / segs
    const b = s0 + ((s1 - s0) * (i + 1)) / segs
    const t = (i + 0.5) / segs
    const cutRow = greenStartRow(profile, t)
    for (let r = 0; r < profile.rows; r++) {
      const mat: Name = r >= cutRow ? 'greenStep' : 'wornConcrete'
      const d0 = rowDepth(profile, r)
      const d1 = rowDepth(profile, r + 1)
      const y = rowHeight(profile, r)
      bag.quad(mat, [pt(a, d0 - RISER_OUT, y + LIFT), pt(b, d0 - RISER_OUT, y + LIFT), pt(b, d1 + 0.02, y + LIFT), pt(a, d1 + 0.02, y + LIFT)])
      if (r > 0) {
        const yPrev = rowHeight(profile, r - 1)
        const riserMat: Name = r >= cutRow ? 'green' : 'wornConcrete'
        bag.quad(riserMat, [pt(a, d0 - RISER_OUT, yPrev + LIFT), pt(b, d0 - RISER_OUT, yPrev + LIFT), pt(b, d0 - RISER_OUT, y + LIFT), pt(a, d0 - RISER_OUT, y + LIFT)])
      }
    }
  }
}

/** a single inverted-U white tubular crush barrier with rounded upper shoulders */
function crushBarrier(bag: Bag, s: number, d: number, y: number) {
  const p = pathPoint(shape, 'SE', s, d)
  const tx = p.nz
  const tz = -p.nx
  const at = (u: number, h: number): V => [p.x + tx * u, y + h, p.z + tz * u]
  const hw = HOOP_W / 2
  const cr = 0.2
  // left leg, curved left shoulder, top bar, curved right shoulder, right leg
  const pts: V[] = [
    at(-hw, 0),
    at(-hw, HOOP_H - cr),
    at(-hw + cr * 0.45, HOOP_H - cr * 0.25),
    at(-hw + cr, HOOP_H),
    at(hw - cr, HOOP_H),
    at(hw - cr * 0.45, HOOP_H - cr * 0.25),
    at(hw, HOOP_H - cr),
    at(hw, 0),
  ]
  for (let i = 1; i < pts.length; i++) bag.tube('white', pts[i - 1], pts[i], HOOP_R, 7)
}

function buildCrushBarriers(bag: Bag) {
  const addRow = (profile: TierProfile, s0: number, s1: number, row: number, fracs: number[]) => {
    const d = rowDepth(profile, row) + profile.rowDepth * 0.48
    const y = rowHeight(profile, row) + LIFT
    for (const f of fracs) crushBarrier(bag, s0 + (s1 - s0) * f, d, y)
  }
  // 3 barriers on the shallow end B-1
  addRow(guestShallow, BENDS.guestFrom, BENDS.guestDeep, 1, [0.55])
  addRow(guestShallow, BENDS.guestFrom, BENDS.guestDeep, 3, [0.3, 0.78])
  // 21 staggered barriers across B-2 (total = 24)
  addRow(guestTerrace, BENDS.guestDeep, BENDS.guestTo, 2, [0.09, 0.23, 0.37, 0.51, 0.65, 0.79, 0.92])
  addRow(guestTerrace, BENDS.guestDeep, BENDS.guestTo, 5, [0.06, 0.19, 0.32, 0.45, 0.58, 0.71, 0.84, 0.95])
  addRow(guestTerrace, BENDS.guestDeep, BENDS.guestTo, 8, [0.14, 0.30, 0.46, 0.62, 0.78, 0.91])
}

/** thin white leaning posts with horizontal wire strands along the top edge of both visitor terraces */
function buildTopWireFence(bag: Bag) {
  const run = (profile: TierProfile, s0: number, s1: number, postCount: number) => {
    const d = tierBack(profile) - 0.08
    const y = tierTop(profile)
    const lean = 0.45
    const h = 2.05
    const posts: { b: V; t: V }[] = []
    for (let i = 0; i <= postCount; i++) {
      const s = s0 + ((s1 - s0) * i) / postCount
      const b = pt(s, d, y)
      const t = pt(s, d - lean, y + h)
      bag.tube('white', b, t, 0.025, 6)
      posts.push({ b, t })
    }
    for (const frac of [0.38, 0.68, 0.96]) {
      for (let i = 1; i < posts.length; i++) {
        const lerp = (a: V, b: V, k: number): V => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]
        bag.beam('white', lerp(posts[i - 1].b, posts[i - 1].t, frac), lerp(posts[i].b, posts[i].t, frac), 0.018)
      }
    }
  }
  run(guestShallow, BENDS.guestFrom + 0.01, BENDS.guestDeep - 0.01, 5)
  run(guestTerrace, BENDS.guestDeep + 0.005, BENDS.guestTo - 0.01, 10)
}

/** the paved square behind the visitors' curve (rE right side) and the grass slope round it, in two heights */
function buildRearSquare(bag: Bag) {
  const run = (profile: TierProfile, s0: number, s1: number, y: number, width: (t: number) => number, foot: number) => {
    const back = tierBack(profile) - 0.05
    const line = (out: (t: number) => number, h: number): Path => samples('SE', s0, s1).map((s) => {
      const p = pathPoint(shape, 'SE', s, back + out((s - s0) / (s1 - s0)))
      return [p.x, p.z, h]
    })
    const rows = (...paths: Path[]) => band(paths.map((p) => ({ paths: [p], y: 0 })))
    bag.add('asphalt', rows(line(() => 0, tierTop(profile)), line(() => 0, y), line(width, y)))
    bag.add('grass', rows(line(width, y), line((t) => width(t) + foot, FOOT)))
    for (const [s, t] of [[s0, 0], [s1, 1]]) {
      const at = (d: number, h: number) => pt(s, back + d, h)
      bag.quad('concrete', [at(0, FOOT), at(width(t), FOOT), at(width(t), y), at(0, y)])
      bag.quad('grass', [at(width(t), FOOT), at(width(t) + foot, FOOT), at(width(t), y), at(width(t), y)])
    }
  }
  const lead = tierBack(guestTerrace) - tierBack(guestShallow)
  // flush with the edge of the walkway behind Сектор Б
  const end = tierBack(farTerrace) + SQUARE_END - tierBack(guestTerrace)
  run(guestShallow, BENDS.guestFrom, BENDS.guestDeep, tierTop(guestShallow), (t) => 2.4 + (lead + 1.2) * t, 4)
  // the satellite edge follows the fence at first, then turns out round the mast's paved apron.
  const widths = [3.6, 3.8, 5.2, 8.5, end]
  run(guestTerrace, BENDS.guestDeep, BENDS.guestTo, tierTop(farTerrace) + 0.01, (t) => {
    const i = Math.min(widths.length - 2, Math.floor(t * (widths.length - 1)))
    return widths[i] + (widths[i + 1] - widths[i]) * (t * (widths.length - 1) - i)
  }, 6)
}

/** short white panels along the stepped end of the visitors' terrace near z 10 to 22 (c6) */
function buildSteppedPanels(bag: Bag) {
  const s = BENDS.guestFrom
  const back = tierBack(guestShallow)
  // side end cap panel at guestFrom (near z = 9.6)
  bag.quad('white', [pt(s, 0.2, 0.9), pt(s, back, 0.9), pt(s, back, 2.95), pt(s, 0.2, 1.9)])
  // short white top panels hugging the stepped edge near z 10 to 22
  const segs: [number, number][] = [
    [BENDS.guestFrom, BENDS.guestFrom + 0.065],
    [BENDS.guestFrom + 0.085, BENDS.guestFrom + 0.145],
    [BENDS.guestDeep - 0.015, BENDS.guestDeep + 0.045],
  ]
  for (const [sa, sb] of segs) {
    const prof = sa < BENDS.guestDeep - 0.01 ? guestShallow : guestTerrace
    const d = tierBack(prof) - 0.04
    const y = tierTop(prof)
    bag.quad('white', [pt(sa, d, y), pt(sb, d, y), pt(sb, d, y + 0.85), pt(sa, d, y + 0.85)])
    bag.beam('white', pt(sa, d, y + 0.85), pt(sb, d, y + 0.85), 0.05)
  }
}

/** point 4: visitors' curve paint, 24 crush barriers, top wire fence, paved square, short white panels */
export function buildGuestCurve(bag: Bag) {
  paintCurve(bag, guestShallow, BENDS.guestFrom, BENDS.guestDeep, 16)
  paintCurve(bag, guestTerrace, BENDS.guestDeep, BENDS.guestTo, 32)
  buildCrushBarriers(bag)
  buildTopWireFence(bag)
  buildRearSquare(bag)
  buildSteppedPanels(bag)
}
