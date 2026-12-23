import {
  CURVE_BACK_D,
  CURVE_FRONT_D,
  CURVE_REAR_Y,
  CURVE_TOP_Y,
  CURVE_WALL_D,
  type Bag,
  curveSample,
  meshFence,
  railing,
} from './bistritsaFarKit'

/** curved stand (Сектор Г, G-1..G-5): front boards, dark-green mesh fence, rear concrete wall with outer club banners, end stair & rails */
export function buildCurveStand(bag: Bag) {
  const frontPts = curveSample(0.05)
  const backPts = curveSample(CURVE_WALL_D)
  const backBannerPts = curveSample(CURVE_WALL_D + 0.14)

  // low front wall club banner strip (kept <= 0.9 m so pitch stays visible from every seat)
  const frontXZ = frontPts.map(([x, z]): [number, number] => [x, z])
  bag.bannerWall(frontXZ, 0.06, 0.88, 9.5)

  // dark-green front welded-mesh fence on the front wall (low enough to keep whole pitch visible)
  const fencePts = curveSample(0.18).map(([x, z]): [number, number] => [x, z])
  meshFence(bag, fencePts, 0.88, 1.88, 'meshGreen', 2.6)

  // closed rear concrete wall following straight + curved arc
  const backXZ = backPts.map(([x, z]): [number, number] => [x, z])
  bag.wall('concrete', backXZ, 0, CURVE_REAR_Y, 4)
  // rear wall coping cap (top lip)
  const capInner = curveSample(CURVE_WALL_D - 0.12)
  const capOuter = curveSample(CURVE_WALL_D + 0.16)
  for (let i = 1; i < capInner.length; i++) {
    const [ax0, az0] = capInner[i - 1]
    const [bx0, bz0] = capInner[i]
    const [ax1, az1] = capOuter[i - 1]
    const [bx1, bz1] = capOuter[i]
    bag.quad('white', [
      [ax0, CURVE_REAR_Y, az0],
      [bx0, CURVE_REAR_Y, bz0],
      [bx1, CURVE_REAR_Y, bz1],
      [ax1, CURVE_REAR_Y, az1],
    ])
  }

  // dark-red club banner boards wrapped outside the rear wall facing the parking lot
  const bannerOuterXZ = backBannerPts.map(([x, z]): [number, number] => [x, z])
  bag.bannerWall(bannerOuterXZ, 1.65, CURVE_REAR_Y - 0.05, 10)
  // dark-green rail above the rear wall
  railing(bag, 'greenFence', backPts.map(([x, z]) => [x, CURVE_REAR_Y, z]), 0.95, 2.8, true)

  // end closure wall at the 0° nnw end of Сектор Г (descending from rear wall down to front wall)
  const frontCurve = curveSample(CURVE_FRONT_D)
  const fEnd = frontCurve[frontCurve.length - 1]
  const bEnd = backPts[backPts.length - 1]
  const endDir = [bEnd[0] - fEnd[0], bEnd[1] - fEnd[1]]
  const endLen = Math.hypot(endDir[0], endDir[1])
  if (endLen > 0.2) {
    const [fx, fz] = frontPts[frontPts.length - 1]
    bag.quad('white', [
      [fx, 0, fz],
      [bEnd[0], 0, bEnd[1]],
      [bEnd[0], CURVE_REAR_Y, bEnd[1]],
      [fx, 1.0, fz],
    ])
    // yellow end stair treads along the outer end of G-5
    const steps = 7
    const ux = endDir[0] / endLen
    const uz = endDir[1] / endLen
    for (let i = 0; i < steps; i++) {
      const t0 = i / steps
      const t1 = (i + 1) / steps
      const dMid = ((t0 + t1) / 2) * endLen
      const y = 0.9 + i * ((CURVE_TOP_Y - 0.9) / Math.max(1, steps - 1))
      const sx = fEnd[0] + ux * dMid
      const sz = fEnd[1] + uz * dMid
      bag.box('yellow', [sx, y + 0.03, sz], endLen / steps - 0.04, 0.08, 0.72, Math.atan2(-uz, ux))
    }
    // dark-green stair handrail at the nnw end
    railing(bag, 'greenFence', [
      [fx + ux * 0.2, 0.95, fz - uz * 0.35],
      [fEnd[0] + ux * (CURVE_BACK_D - CURVE_FRONT_D), CURVE_TOP_Y + 0.1, fEnd[1] - uz * 0.35],
    ], 0.95, 2.2, true)
  }
}
