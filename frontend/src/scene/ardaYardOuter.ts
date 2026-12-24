import { type Matrix4 } from 'three'
import { pathPoint } from '../stadium/geometry'
import type { SlotId } from '../stadium/types'
import {
  CURVES, degS, EAST_BACK, EAST_WALK_Y, flatRect, GROUND, northS,
  RING_BACK, ringPt, samplesOf, shape, SIDE_STAIRS, southS, sweepRibbon, WALK_W, WALK_Y,
} from './ardaYardKit'
import { buildMasts, buildVideoBoard } from './ardaYardMasts'
import type { ClubBag, V } from './minyorClubKit'

const pt2 = (slot: SlotId, s: number, d: number): [number, number] => {
  const p = pathPoint(shape, slot, s, d)
  return [p.x, p.z]
}

/** low dark bar fence segment between points on the outer edge of the gravel walk */
function outerFenceRun(bag: ClubBag, pts: V[], h = 1.65) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y, z] = pts[i]
    bag.beam('darkSteel', [x, y - 0.08, z], [x, y + h + 0.04, z], 0.055)
    if (i === 0) continue
    const [px, py, pz] = pts[i - 1]
    const len = Math.hypot(x - px, z - pz)
    bag.quad('barsDark', [px, py + 0.04, pz], [x, y + 0.04, z], [x, y + h, z], [px, py + h, pz], [0, 0, len / 1.7, 1])
    bag.beam('darkSteel', [px, py + h, pz], [x, y + h, z], 0.045)
    bag.beam('darkSteel', [px, py + 0.08, pz], [x, y + 0.08, z], 0.042)
  }
}

/** walk height and outer width around the oval so it joins the car park (x -30..45, z -78..-105, y 0) cleanly */
function walkSpec(slot: SlotId, s: number): { back: number; y: number; w: number; bankEndY: number; bankReach: number } {
  const isEast =
    slot === 'S' ||
    (slot === 'SE' && s >= degS('SE', CURVES.east[2])) ||
    (slot === 'SW' && s <= degS('SW', CURVES.southEast[1]))
  const back = isEast ? EAST_BACK : RING_BACK
  const y = isEast ? EAST_WALK_Y : WALK_Y
  const p = pathPoint(shape, slot, s, back)
  let w = WALK_W
  if (slot === 'S' && p.x > -24 && p.x < 22) {
    const t = Math.min(1, Math.min(p.x + 24, 22 - p.x) / 10)
    const sm = t * t * (3 - 2 * t)
    w = WALK_W + 6.2 * sm
  }
  if (slot === 'NW' && s > 0.05 && s < 0.5) {
    const t = Math.sin(((s - 0.05) / 0.45) * Math.PI)
    w = WALK_W + 4.8 * t
  }
  if (slot === 'N') return { back: RING_BACK, y: WALK_Y, w: 5.5, bankEndY: 0, bankReach: 7.3 }
  if (slot === 'NE' && s < 0.35) {
    const t = Math.min(1, s / 0.35)
    const sm = t * t * (3 - 2 * t)
    return { back: RING_BACK, y: WALK_Y, w: 5.5 + (WALK_W - 5.5) * sm, bankEndY: GROUND * sm, bankReach: 7.5 + 11 * sm }
  }
  if (slot === 'NW' && s > 0.72) {
    const t = Math.min(1, (s - 0.72) / 0.28)
    const sm = t * t * (3 - 2 * t)
    return { back: RING_BACK, y: WALK_Y, w: WALK_W - (WALK_W - 5.5) * sm, bankEndY: GROUND * (1 - sm), bankReach: 18 - 10.5 * sm }
  }
  return { back, y, w, bankEndY: GROUND, bankReach: 18 }
}

/** stand-back concrete retaining walls, beige gravel walk, outer grass banks and car-park shoulders */
function walkAndBanks(bag: ClubBag) {
  const ringOrder: [SlotId, number, number][] = [
    ['NE', degS('NE', 271), degS('NE', CURVES.north[1])],
    ['SE', degS('SE', CURVES.fans[0]), degS('SE', CURVES.east[3])],
    ['S', southS(24.3), southS(-25.1)],
    ['SW', degS('SW', CURVES.southEast[0]), degS('SW', CURVES.southEast[4])],
    ['NW', degS('NW', CURVES.southWest[0]), degS('NW', CURVES.southWest[4])],
    ['N', northS(-39.1), northS(SIDE_STAIRS.south[0])],
  ]

  const wallPairs: [V, V][] = []
  const walkPairs: [V, V][] = []
  const bankPairs: [V, V][] = []
  const fencePts: V[] = []

  for (const [slot, s0, s1] of ringOrder) {
    for (const s of samplesOf(slot, s0, s1, 2.8, RING_BACK)) {
      const { back, y, w, bankEndY, bankReach } = walkSpec(slot, s)
      wallPairs.push([ringPt(slot, s, back + 0.02, GROUND), ringPt(slot, s, back + 0.02, y + 0.04)])
      walkPairs.push([ringPt(slot, s, back - 0.2, y), ringPt(slot, s, back + w, y)])
      bankPairs.push([ringPt(slot, s, back + w, y), ringPt(slot, s, back + w + bankReach, bankEndY)])
      fencePts.push(ringPt(slot, s, back + w - 0.4, y))
    }
  }

  sweepRibbon(bag, 'concrete', wallPairs, 6)
  sweepRibbon(bag, 'gravel', walkPairs, 14)
  sweepRibbon(bag, 'bank', bankPairs, 18)

  // split outer perimeter fence cleanly at the north and south entrance gates and tie ends to gate piers
  const segs: V[][] = []
  let seg: V[] = []
  const flush = () => {
    if (seg.length > 1) segs.push(seg)
    seg = []
  }
  for (const p of fencePts) {
    const atNorthGate = p[0] > 100 && p[2] > -3.2 && p[2] < 6.2
    const atSouthGate = p[0] < -100 && p[2] > -8.2 && p[2] < 3.2
    if (atNorthGate || atSouthGate) flush()
    else seg.push(p)
  }
  flush()
  const piers: V[] = [
    [112.8, WALK_Y, -2.6], [112.8, WALK_Y, 5.6],
    [-112.8, WALK_Y, 2.6], [-112.8, WALK_Y, -7.8],
  ]
  for (const run of segs) {
    for (const pier of piers) {
      const a = run[0]
      const b = run[run.length - 1]
      if (Math.hypot(a[0] - pier[0], a[2] - pier[2]) < 6) run.unshift(pier)
      if (Math.hypot(b[0] - pier[0], b[2] - pier[2]) < 6) run.push(pier)
    }
    outerFenceRun(bag, run)
  }

  // smooth grass shoulders joining ArdaMain's car park rectangle (x -30..45, z -78..-105, y 0) to Surroundings
  bag.quad('bank', [-39.1, 0, -78], [-30, 0, -78], [-30, 0, -105], [-39, GROUND, -106])
  bag.quad('bank', [-39.1, 0, -78], [-39, GROUND, -106], [-45, GROUND, -86], [-43, GROUND, -78])
  bag.quad('bank', [45, 0, -78], [52, GROUND, -82], [53, GROUND, -106], [45, 0, -105])
  bag.quad('bank', [-30, 0, -105], [45, 0, -105], [53, GROUND, -112], [-39, GROUND, -112])
  // close side cheeks at SIDE_STAIRS.south (-22.2) and NE start (x 32.1)
  bag.quad('concrete', [-22.2, GROUND, -65.2], [-22.2, GROUND, -70.7], [-22.2, WALK_Y, -70.7], [-22.2, WALK_Y, -65.2])
  bag.quad('bank', [-22.2, WALK_Y, -70.7], [-22.2, 0, -78], [-22.2, GROUND, -78], [-22.2, GROUND, -70.7])
  const [neX, neZ] = pt2('NE', degS('NE', 271), RING_BACK)
  const [neOX, neOZ] = pt2('NE', degS('NE', 271), RING_BACK + 5.5)
  bag.quad('concrete', [neX, GROUND, neZ], [neOX, GROUND, neOZ], [neOX, WALK_Y, neOZ], [neX, WALK_Y, neZ])
}

/** east side 18 short concrete beams, yellow middle stair extension and 4 white toilet cabins */
function eastOutside(bag: ClubBag) {
  flatRect(bag, 'aisleYellow', -1.5, 64.4, 0.7, 73.2, EAST_WALK_Y + 0.03)
  const beamXs: number[] = []
  for (let i = 0; i < 9; i++) beamXs.push(-4.5 - i * 5.8)
  for (let i = 0; i < 9; i++) beamXs.push(3.7 + i * 5.6)
  for (const bx of beamXs) {
    let z0 = 65.5
    let rotY = 0
    if (bx < -25.1) {
      const dx = bx + 31
      const zCurve = -5.1 + Math.sqrt(Math.max(1, (60.7 + RING_BACK) ** 2 - dx * dx))
      z0 = zCurve + 1.0
      rotY = Math.atan2(dx, zCurve + 5.1)
    } else if (bx > 24.3) {
      const dx = bx - 31
      const zCurve = -5.1 + Math.sqrt(Math.max(1, (60.7 + RING_BACK) ** 2 - dx * dx))
      z0 = zCurve + 1.0
      rotY = Math.atan2(dx, zCurve + 5.1)
    }
    const y = Math.abs(bx) > 35 ? WALK_Y : EAST_WALK_Y
    const len = 6.4
    const cx = bx + Math.sin(rotY) * (len / 2)
    const cz = z0 + Math.cos(rotY) * (len / 2)
    bag.box('beamLight', [cx, y + 0.16, cz], 1.15, 0.34, len, rotY)
  }

  flatRect(bag, 'concretePad', -12.8, 73.0, 9.8, 80.2, EAST_WALK_Y + 0.04)
  for (let i = 0; i < 4; i++) {
    const cx = -9.4 + i * 5.25
    bag.box('cabinWhite', [cx, EAST_WALK_Y + 1.4, 76.5], 4.2, 2.75, 5.6)
    bag.box('cabinRoof', [cx, EAST_WALK_Y + 2.84, 76.5], 4.35, 0.14, 5.8)
    bag.box('darkSteel', [cx, EAST_WALK_Y + 1.05, 73.68], 0.9, 2.0, 0.08)
  }
}

/** north and south stadium entrances: paved slabs, sloping approach roads, concrete gate piers and dark barred gates */
function entrances(bag: ClubBag) {
  const gate = (gx: number, z0: number, z1: number, y: number) => {
    const zm = (z0 + z1) / 2
    for (const z of [z0, z1]) bag.box('concrete', [gx, y + 1.4, z], 0.68, 2.8, 0.68)
    bag.quad('barsDark', [gx, y + 0.1, z0 + 0.34], [gx, y + 0.1, z1 - 0.34], [gx, y + 2.35, z1 - 0.34], [gx, y + 2.35, z0 + 0.34], [0, 0, (z1 - z0) / 1.5, 1.3])
    for (const ry of [y + 0.12, y + 1.25, y + 2.35]) bag.beam('darkSteel', [gx, ry, z0 + 0.34], [gx, ry, z1 - 0.34], 0.06)
    bag.beam('darkSteel', [gx, y + 0.1, zm], [gx, y + 2.4, zm], 0.07)
  }

  flatRect(bag, 'asphalt', -113.0, -4.8, -100, 3.0, WALK_Y + 0.03, [16, 16])
  bag.quad('asphalt', [-113.0, WALK_Y + 0.08, 3.0], [-113.0, WALK_Y + 0.08, -4.8], [-131, GROUND + 0.08, -4.8], [-131, GROUND + 0.08, 3.0], [0, 0, 1.2, 0.8])
  flatRect(bag, 'concretePad', -112.2, -11.5, -100.5, -4.2, WALK_Y + 0.05)
  gate(-112.8, -4.6, 2.6, WALK_Y)
  bag.box('concrete', [-112.8, WALK_Y + 1.4, -7.8], 0.68, 2.8, 0.68)
  bag.quad('barsDark', [-112.8, WALK_Y + 0.1, -7.45], [-112.8, WALK_Y + 0.1, -4.95], [-112.8, WALK_Y + 2.2, -4.95], [-112.8, WALK_Y + 2.2, -7.45], [0, 0, 1.8, 1.2])

  flatRect(bag, 'concretePad', 100.5, -3.0, 113.0, 6.0, WALK_Y + 0.05)
  bag.quad('asphalt', [113.0, WALK_Y + 0.08, -3.0], [113.0, WALK_Y + 0.08, 6.0], [131, GROUND + 0.08, 6.0], [131, GROUND + 0.08, -3.0], [0, 0, 1.2, 0.8])
  flatRect(bag, 'asphalt', 101.2, 6.0, 111.5, 11.2, WALK_Y + 0.03, [16, 16])
  gate(112.8, -2.6, 5.6, WALK_Y)
}

export function buildOuter(bag: ClubBag): Matrix4[] {
  walkAndBanks(bag)
  eastOutside(bag)
  entrances(bag)
  buildVideoBoard(bag)
  return buildMasts(bag)
}
