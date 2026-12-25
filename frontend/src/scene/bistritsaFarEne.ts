import { ENE_WALL_Z, TERRACE_BACK_Z, type Bag, railing, uprightCard } from './bistritsaFarKit'

/** the video screen's width and height in metres */
export const ENE_SCREEN = [6.7, 3.4] as const

/** ene (+z) opposite side: club banner walls over grass banks, halfway red booth, black gantry + the one video screen, and G-6 4-step terrace dressing (NO away cage!) */
export function buildEneSide(bag: Bag, boothCards: ReturnType<typeof uprightCard>[], screenCards: ReturnType<typeof uprightCard>[]) {
  // subtle grass/earth banks behind ene front line (skip booth x -6..5.5 and G-6 terrace x -52..-22)
  const addBank = (x0: number, x1: number, zFront: number, zBack: number, yBack = 1.2) => {
    bag.quad('grass', [
      [x0, 0.02, zFront],
      [x1, 0.02, zFront],
      [x1, yBack, zBack],
      [x0, yBack, zBack],
    ])
  }
  addBank(5.5, 56.0, ENE_WALL_Z, 45.5, 1.2)
  addBank(-22.0, -6.0, ENE_WALL_Z, 45.5, 1.2)
  addBank(-59.0, -52.0, ENE_WALL_Z, 45.5, 1.2)

  // continuous dark-red club banner wall along the back (z = 45.5, y 1.2..3.2); reversed x order so text reads left-to-right facing -z
  const backSegs: [number, number][][] = [
    [[-52.0, 45.5], [-59.0, 45.5]],
    [[-6.0, 45.5], [-22.0, 45.5]],
    [[56.0, 45.5], [5.5, 45.5]],
  ]
  for (const seg of backSegs) {
    bag.bannerWall(seg, 1.2, 3.2)
    // backing wall so it looks solid from aerial/rear views
    bag.wall('darkRed', seg.map(([x, z]): [number, number] => [x, z + 0.1]), 1.2, 3.2, 6)
  }

  // second lower front row of dark-red club banners on the nnw half curving into the corner (reversed so text reads left-to-right facing -z)
  const lowerFront: [number, number][] = [
    [59.0, 39.2],
    [57.2, 41.2],
    [54.0, 42.0],
    [32.0, 42.0],
  ]
  bag.bannerWall(lowerFront, 0.3, 1.65)
  bag.wall('darkRed', lowerFront.map(([x, z]): [number, number] => [x, z + 0.08]), 0.3, 1.65, 6)

  // G-6 4-step standing terrace (x -52..-22) dressing: banners behind to y 3.8, low front rail, NO away cage!
  const tFrom = -52
  const tTo = -22
  bag.bannerWall([[tTo, TERRACE_BACK_Z], [tFrom, TERRACE_BACK_Z]], 1.9, 3.85)
  bag.wall('white', [[tTo, TERRACE_BACK_Z + 0.12], [tFrom, TERRACE_BACK_Z + 0.12]], 0, 3.85, 5)
  // side closure walls on ends of the terrace
  bag.box('white', [tFrom - 0.1, 1.9, (40.6 + TERRACE_BACK_Z) / 2], 0.2, 3.8, TERRACE_BACK_Z - 40.6)
  bag.box('white', [tTo + 0.1, 1.9, (40.6 + TERRACE_BACK_Z) / 2], 0.2, 3.8, TERRACE_BACK_Z - 40.6)
  // low dark-green front rail (replaces the real away cage per no-away-sectors.md)
  railing(bag, 'greenFence', [[tFrom, 0.02, 40.42], [tTo, 0.02, 40.42]], 1.0, 2.5, true)

  // halfway red modular booth (x -6..5.5, z 39.4..42.6, h 3.0)
  const bx0 = -6.0
  const bx1 = 5.5
  const bz0 = 39.4
  const bz1 = 42.6
  const bh = 3.0
  const bw = bx1 - bx0
  const bd = bz1 - bz0
  const bcx = (bx0 + bx1) / 2
  const bcz = (bz0 + bz1) / 2
  bag.box('red', [bcx, bh / 2, bcz], bw, bh, bd)
  // white flat roof edge overhang
  bag.box('white', [bcx, bh + 0.09, bcz], bw + 0.28, 0.18, bd + 0.28)
  // booth front canvas texture (door, crests, barred white-framed windows, slogan)
  boothCards.push(uprightCard([bcx, bh / 2, bz0 - 0.03], [0, 0, -1], bw, bh))

  // black steel gantry supporting THE ONE real full-colour LED video screen (6.7 x 3.4, y 3.6..7.0, x 0, z ~40.6)
  const gz = 40.88
  for (const px of [-5.0, 5.0]) {
    bag.box('blackSteel', [px, 3.7, gz], 0.22, 7.4, 0.22)
    // base plate
    bag.box('concrete', [px, 0.08, gz], 0.55, 0.16, 0.55)
  }
  // horizontal gantry beams
  bag.box('blackSteel', [0, 4.3, gz], 10.3, 0.18, 0.2)
  bag.box('blackSteel', [0, 7.22, gz], 10.3, 0.18, 0.2)
  // inner vertical frame posts framing the screen
  for (const px of [-3.48, 3.48]) {
    bag.box('blackSteel', [px, 5.3, gz - 0.04], 0.14, 3.68, 0.16)
  }
  // diagonal side braces from outer posts to lower beam
  for (const side of [-1, 1] as const) {
    bag.beam('blackSteel', [side * 5.0, 3.3, gz], [side * 3.48, 4.3, gz], 0.1)
    bag.beam('blackSteel', [side * 5.0, 6.2, gz], [side * 3.48, 7.22, gz], 0.1)
  }
  // solid black cabinet behind the LED screen
  bag.box('blackSteel', [0, 5.3, 40.76], 6.96, 3.64, 0.22)
  // THE ONE LED video screen plane (6.7 x 3.4, facing -z toward main stand)
  screenCards.push(uprightCard([0, 5.3, 40.62], [0, 0, -1], ...ENE_SCREEN))
}
