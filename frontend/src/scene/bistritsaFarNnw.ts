import {
  ENE_WALL_Z,
  NNW_WALL_X,
  SSE_WALL_X,
  type Bag,
  meshFence,
  railing,
  uprightCard,
} from './bistritsaFarKit'

/** nnw (+x) tall structure: front green fence, 4 white steps with yellow marks, retaining wall, centre red crest panel, mirrored red-sided stairs, parking banner fence + ball-stop net poles behind both goals */
export function buildNnwEnd(bag: Bag, crestPanel: ReturnType<typeof uprightCard>[]) {
  const xWall = NNW_WALL_X
  const zStart = -32.9
  const zEnd = ENE_WALL_Z

  // low concrete front wall + dark-green mesh fence at x = 58.2
  bag.wall('concrete', [[xWall, zStart], [xWall, zEnd]], 0, 0.85, 4)
  meshFence(bag, [[xWall, zStart], [xWall, zEnd]], 0.85, 2.25, 'meshDark', 2.6)

  // 4 white concrete steps behind the fence (x 58.2..60.6, rise 0.35)
  const stepZ0 = zStart + 0.1
  const stepZ1 = zEnd - 0.1
  const stepDepth = 0.6
  for (let i = 0; i < 4; i++) {
    const x0 = xWall + i * stepDepth
    const y = (i + 1) * 0.35
    bag.box('white', [x0 + stepDepth / 2, y / 2, (stepZ0 + stepZ1) / 2], stepDepth, y, stepZ1 - stepZ0)
    // small yellow stair marks flanking the centre and near both sides
    for (const mz of [-15.5, -3.4, 3.4, 15.5]) {
      bag.box('yellow', [x0 + stepDepth / 2, y + 0.015, mz], stepDepth - 0.04, 0.04, 0.9)
    }
  }

  // tall white retaining wall up to parking level (y = 3.6) at x = 60.8
  bag.wall('white', [[60.8, zStart], [60.8, zEnd]], 1.2, 3.6, 4)
  // white coping lip along top of retaining wall
  bag.box('white', [61.75, 3.55, (zStart + zEnd) / 2], 1.85, 0.12, zEnd - zStart)

  // central raised red crest panel (z -2.5..2.5, y 1.4..5.0)
  bag.box('white', [60.85, 3.2, 0], 0.45, 3.64, 5.24)
  crestPanel.push(uprightCard([60.6, 3.2, 0], [-1, 0, 0], 5.0, 3.6))

  // two mirrored stair flights with red outer sides & dark-green rails descending outwards |z| 2.6 -> 9.0
  const flights = [-1, 1] as const
  const numSteps = 9
  const zInner = 2.65
  const zOuter = 9.0
  const yTop = 3.6
  const yBot = 1.4
  for (const dir of flights) {
    const stepLen = (zOuter - zInner) / numSteps
    for (let i = 0; i < numSteps; i++) {
      const z0 = dir * (zInner + i * stepLen)
      const zMid = z0 + (dir * stepLen) / 2
      const y = yTop - ((i + 1) / numSteps) * (yTop - yBot)
      // solid red flank wall underneath each step
      bag.box('red', [61.35, (y + yBot) / 2 - 0.08, zMid], 1.18, y - yBot + 0.16, stepLen + 0.02)
      // yellow step tread surface
      bag.box('yellow', [61.35, y + 0.015, zMid], 1.12, 0.05, stepLen - 0.03)
    }
    // solid red outer side wall edge slightly proud
    bag.quad('red', [
      [60.72, yBot, dir * zInner],
      [60.72, yBot, dir * zOuter],
      [60.72, yBot + 0.12, dir * zOuter],
      [60.72, yTop, dir * zInner],
    ])
    // dark-green stair handrail descending along the pitch side
    railing(bag, 'greenFence', [
      [60.75, yTop, dir * zInner],
      [60.75, yBot + 0.1, dir * zOuter],
    ], 1.0, 1.8, true)
    // upper landing rail
    railing(bag, 'greenFence', [
      [60.75, yTop, dir * zInner],
      [61.95, yTop, dir * zInner],
    ], 1.0, 1.2, true)
  }

  // parking-level banner fence (y 3.6..4.8 at x = 62.6)
  const fenceBack: [number, number][] = [
    [62.6, -26.0],
    [62.6, 39.2],
    [59.8, 43.2],
    [56.0, 45.5],
  ]
  bag.bannerWall(fenceBack, 3.62, 4.9, 10)
  // white backing behind the top fence banners
  const backing = fenceBack.map(([x, z]): [number, number] => [x + 0.14, z])
  bag.wall('white', backing, 3.62, 4.9, 5)
  // steel posts supporting the parking-level banner fence
  for (let i = 1; i < fenceBack.length; i++) {
    const [ax, az] = fenceBack[i - 1]
    const [bx, bz] = fenceBack[i]
    const len = Math.hypot(bx - ax, bz - az)
    const posts = Math.max(1, Math.round(len / 4.2))
    for (let k = 0; k <= posts; k++) {
      const t = k / posts
      const px = ax + (bx - ax) * t + 0.08
      const pz = az + (bz - az) * t
      bag.beam('steel', [px, 3.5, pz], [px, 4.95, pz], 0.09)
    }
  }

  // tall slender galvanized ball-stop net poles behind both goals
  const addGoalNet = (x: number, zs: number[], redWrap: boolean) => {
    const h = 8.4
    for (const z of zs) {
      bag.tube('steel', [x, 0, z], [x, h, z], 0.065, 8)
      if (redWrap) bag.tube('red', [x, 0, z], [x, 1.7, z], 0.11, 8)
    }
    // subtle top tension wire + transparent net panel between outer poles
    const zMin = zs[0]
    const zMax = zs[zs.length - 1]
    bag.beam('darkSteel', [x, h - 0.15, zMin], [x, h - 0.15, zMax], 0.04)
    bag.quad('meshDark', [
      [x, 2.25, zMin],
      [x, 2.25, zMax],
      [x, h - 0.15, zMax],
      [x, h - 0.15, zMin],
    ], 0, (zMax - zMin) * 0.8, 0, 5.2)
  }

  addGoalNet(xWall + 0.15, [-18, -9.5, -3.9, 3.9, 9.5, 18], true)
  addGoalNet(SSE_WALL_X + 0.25, [-18, -11, -3.9, 3.9, 11, 18], false)
}
