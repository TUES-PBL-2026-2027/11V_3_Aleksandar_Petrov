import { GATE } from '../demo/beroe'
import { curveArcs, FRONT_D, FRONT_H, GROUND, ringPt, samplesOf, sweepRibbon, tube } from './beroeYardKit'
import { walkHeight } from './beroeYardRing'
import { uvOf } from './beroeYardTex'
import type { ClubBag, V } from './minyorClubKit'

const W_FENCE: [number, number][] = [[-56, -88], [-80, -81], [-95, -73], [-103, -56], [-112, -36], [-115, -21], [-121, -20.2]]
const SW_FENCE: [number, number][] = [[-121, 20.2], [-111, 20], [-104, 34], [-96, 46]]
const E_FENCE: [number, number][] = [[48, -91], [58, -92], [72, -81], [86, -69], [98, -58], [107, -45], [115, -26], [121, -10], [114, -5]]
const WALK_W = 4.2

/** sloped concrete embankment from the walk outer edge up to an outer fence polyline, plus fence and outer earth bank */
function outerSlopeAndFence(
  bag: ClubBag,
  slot: 'NW' | 'NE' | 'SW',
  fencePts: [number, number][],
  cx: number,
  t0: number,
  slopeRise: number,
  taperEnd = false,
) {
  const arcs = curveArcs(slot, 0)
  const innerAt = (fx: number, fz: number, rise: number): { pt: V; baseY: number; nx: number; nz: number } => {
    const dx = fx - cx
    const dz = fz
    const dist = Math.hypot(dx, dz) || 1
    let a = Math.atan2(dz, dx) - t0
    while (a < 0) a += Math.PI * 2
    while (a > Math.PI * 2) a -= Math.PI * 2
    const s = Math.max(0, Math.min(1, a / (Math.PI / 2)))
    const deg = s * 90
    const arc = arcs.find((x) => deg >= x.a0 - 0.5 && deg <= x.a1 + 0.5) ?? arcs[arcs.length - 1]
    const wy = walkHeight(slot, s)
    return { pt: ringPt(slot, s, arc.back + WALK_W, wy), baseY: wy + rise, nx: dx / dist, nz: dz / dist }
  }

  const slopePairs: [V, V][] = []
  const bankPairs: [V, V][] = []
  const resolved = fencePts.map(([fx, fz], i) => {
    const rise = taperEnd && i >= fencePts.length - 2 ? (i === fencePts.length - 1 ? 0.5 : 1.5) : slopeRise
    const info = innerAt(fx, fz, rise)
    slopePairs.push([info.pt, [fx, info.baseY, fz]])
    bankPairs.push([[fx + info.nx * 0.35, info.baseY + 0.2, fz + info.nz * 0.35], [fx + info.nx * 14, GROUND, fz + info.nz * 14]])
    return { fx, fz, ...info }
  })
  sweepRibbon(bag, 'concreteSlope', slopePairs, 10)
  sweepRibbon(bag, 'bank', bankPairs, 14)

  // close both open ends of the embankment down to ground so nothing floats
  for (const end of [resolved[0], resolved[resolved.length - 1]]) {
    bag.quad('concrete', [end.pt[0], GROUND, end.pt[2]], [end.fx, GROUND, end.fz], [end.fx, end.baseY, end.fz], end.pt)
  }

  // expansion joints down the beige concrete slope + concrete base wall + 2.2 m green sheet-metal fence
  for (let i = 1; i < resolved.length; i++) {
    const a = resolved[i - 1]
    const b = resolved[i]
    const len = Math.hypot(b.fx - a.fx, b.fz - a.fz)
    const yA = a.baseY
    const yB = b.baseY
    bag.quad('concrete', [a.fx, GROUND, a.fz], [b.fx, GROUND, b.fz], [b.fx, yB + 0.9, b.fz], [a.fx, yA + 0.9, a.fz])
    bag.quad('sheetGreen', [a.fx, yA + 0.9, a.fz], [b.fx, yB + 0.9, b.fz], [b.fx, yB + 3.1, b.fz], [a.fx, yA + 3.1, a.fz])
    const posts = Math.max(1, Math.round(len / 3.2))
    for (let k = 0; k <= posts; k++) {
      const t = k / posts
      const px = a.fx + (b.fx - a.fx) * t
      const pz = a.fz + (b.fz - a.fz) * t
      const py = yA + (yB - yA) * t
      bag.beam('greenSteel', [px, py + 0.85, pz], [px, py + 3.18, pz], 0.09)
      if (k % 2 === 1 && k < posts) {
        const ix = a.pt[0] + (b.pt[0] - a.pt[0]) * t
        const iy = a.pt[1] + (b.pt[1] - a.pt[1]) * t
        const iz = a.pt[2] + (b.pt[2] - a.pt[2]) * t
        bag.beam('joint', [ix, iy + 0.02, iz], [px, py + 0.02, pz], 0.08, 0.04)
      }
    }
  }
}

/** 17 x 11 m printed club banner lying flush on the NE concrete slope round (107, -33) */
function neSlopeBanner(bag: ClubBag) {
  // match the NE slope geometry between E_FENCE [107,-45] (baseY 8.8) and [115,-26] (baseY 7.8)
  const cx = 35.6
  const dir = Math.atan2(-33.5, 106.5 - cx)
  const [rx, rz] = [Math.cos(dir), Math.sin(dir)]
  const [tx, tz] = [-rz, rx]
  const [r0, r1, half] = [72.6, 82.6, 8.4]
  const yAt = (r: number, along: number) => {
    const t = (r - 71.5) / 12.2
    const alongDrop = (along / 8.5) * 0.22
    return 6.3 - alongDrop + t * 2.95 + 0.22
  }
  const p = (r: number, along: number): V => [cx + r * rx + along * tx, yAt(r, along), r * rz + along * tz]
  bag.quad('board', p(r0, -half), p(r0, half), p(r1, half), p(r1, -half), uvOf('slope'))
}

/** lower beige gravel slope behind SE (ends round (90,40)) and grass banks behind SE/SW */
function southBanks(bag: ClubBag) {
  const seArcs = curveArcs('SE', GATE.south)
  const gravelPairs: [V, V][] = []
  for (const s of samplesOf(GATE.south / 90, 46 / 90, 3, 66)) {
    const deg = s * 90
    const arc = seArcs.find((x) => deg >= x.a0 - 0.5 && deg <= x.a1 + 0.5) ?? seArcs[0]
    const wy = walkHeight('SE', s)
    gravelPairs.push([ringPt('SE', s, arc.back + WALK_W, wy), ringPt('SE', s, arc.back + WALK_W + 18, GROUND + 0.04)])
  }
  sweepRibbon(bag, 'gravel', gravelPairs, 14)

  for (const [slot, s0, s1] of [['SE', 46 / 90, 1], ['SW', 0, 62 / 90]] as const) {
    const arcs = curveArcs(slot, slot === 'SE' ? GATE.south : 0)
    const pairs: [V, V][] = []
    for (const s of samplesOf(s0, s1, 3, 66)) {
      const deg = s * 90
      const arc = arcs.find((x) => deg >= x.a0 - 0.5 && deg <= x.a1 + 0.5) ?? arcs[0]
      const wy = walkHeight(slot, s)
      pairs.push([ringPt(slot, s, arc.back + WALK_W, wy), ringPt(slot, s, arc.back + WALK_W + 12, GROUND)])
    }
    sweepRibbon(bag, 'bank', pairs, 14)
  }
}

/** open east gate passage between GATE.north and GATE.south, side walls, track gate and outer gatehouse */
function eastGate(bag: ClubBag) {
  const sN = GATE.north / 90
  const sS = GATE.south / 90
  const neArcs = curveArcs('NE', 0)
  const neEnd = neArcs[neArcs.length - 1]
  const seStart = curveArcs('SE', GATE.south)[0]
  for (const [slot, s, end] of [['NE', sN, neEnd], ['SE', sS, seStart]] as const) {
    bag.quad('concrete', ringPt(slot, s, FRONT_D, GROUND), ringPt(slot, s, end.back + WALK_W, GROUND), ringPt(slot, s, end.back + WALK_W, end.top + 0.3), ringPt(slot, s, FRONT_D, FRONT_H + 0.2))
    bag.beam('greenSteel', ringPt(slot, s, FRONT_D, FRONT_H + 0.9), ringPt(slot, s, end.back, end.top + 0.95), 0.06)
  }
  bag.quad('asphalt', [82, 0.01, 2.45], [88.5, 0.02, 2.45], [88.5, 0.02, -2.45], [82, 0.01, -2.45])
  bag.quad('asphalt', [88.5, 0.02, 2.5], [102, 3.1, 2.6], [102, 3.1, -2.6], [88.5, 0.02, -2.5])
  bag.quad('asphalt', [102, 3.1, 3.2], [116, 1.4, 3.6], [116, 1.4, -3.6], [102, 3.1, -3.2])
  bag.quad('asphalt', [116, 1.4, 4.2], [126, GROUND + 0.05, 4.5], [126, GROUND + 0.05, -4.5], [116, 1.4, -4.2])
  // green track gate across the passage at x = 88.2
  bag.quad('fence', [88.2, 0.04, -2.4], [88.2, 0.04, 2.4], [88.2, 2.3, 2.4], [88.2, 2.3, -2.4], [0, 0, 2, 1])
  for (const z of [-2.4, 0, 2.4]) bag.beam('greenSteel', [88.2, 0, z], [88.2, 2.4, z], 0.1)
  bag.beam('greenSteel', [88.2, 2.35, -2.4], [88.2, 2.35, 2.4], 0.08)
  // outer green gate house with blue-green sheet roof at (118, -6) + wall tie to NE fence
  bag.box('sheetGreen', [118, 2.1, -6], 4.6, 5.4, 4.4)
  bag.box('roofTeal', [118, 4.95, -6], 5.2, 0.32, 5.0)
  bag.box('sheetGreen', [114.9, 2.3, -5.5], 2.0, 4.6, 0.28)
  bag.box('dark', [115.65, 2.4, -6], 0.1, 1.3, 1.8)
  bag.box('dark', [118, 1.9, -3.75], 1.1, 2.1, 0.1)
  bag.box('sheetGreen', [116.5, 2.6, -1.6], 0.12, 2.6, 3.8)
  bag.beam('greenSteel', [116.5, 1.0, -3.6], [116.5, 4.1, -3.6], 0.14)
  bag.beam('greenSteel', [116.5, 1.0, 2.8], [116.5, 4.1, 2.8], 0.14)
}

/** five white 12 m flagpoles tightly spaced in a row on the green strip in front of the NE bend (sdb10, sdb05) */
function flagpoles(bag: ClubBag) {
  for (let i = 0; i < 5; i++) {
    const x = 51.0 + i * 1.15
    const dx = x - 35.6
    const z = -Math.sqrt(52.4 * 52.4 - dx * dx) + 0.85
    tube(bag, 'white', [x, 6, z], 0.072, 12, { sides: 8, rTop: 0.04 })
    bag.box('white', [x, 12.08, z], 0.15, 0.15, 0.15)
  }
}

export function buildOuter(bag: ClubBag) {
  outerSlopeAndFence(bag, 'NW', W_FENCE, -38.2, Math.PI, 2.7)
  outerSlopeAndFence(bag, 'SW', SW_FENCE, -38.2, Math.PI / 2, 2.8)
  outerSlopeAndFence(bag, 'NE', E_FENCE, 35.6, -Math.PI / 2, 2.8, true)
  neSlopeBanner(bag)
  southBanks(bag)
  eastGate(bag)
  flagpoles(bag)
}
