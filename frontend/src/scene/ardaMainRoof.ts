import { ROOF } from '../demo/arda'
import { block, C, MAIN_Y, MAIN_Z, type MainPiles, prism, roofUnderAt, v } from './ardaMainKit'

const RIBS = 11

/** item 1: ribbed concrete main roof, dark felt deck, 11 tapered ribs, dark blue fascia „PFC ARDA“, pale underside & rear pillars */
export function buildRoof({ wall, solid, warm, roofFascia }: MainPiles) {
  const [x0, x1] = ROOF.x
  const [zF, zB] = ROOF.z
  const [yF, yB] = ROOF.under
  const slab = 0.24

  // main flat concrete roof slab (underside pale concrete, top dark grey roofing felt)
  prism(solid, [[zF, yF], [zB, yB], [zB, yB + slab], [zF, yF + slab]], x0, x1, C.roofSoffit)
  solid.quad(
    v(x0 + 0.12, yF + slab + 0.02, zF - 0.12),
    v(x1 - 0.12, yF + slab + 0.02, zF - 0.12),
    v(x1 - 0.12, yB + slab + 0.02, zB + 0.12),
    v(x0 + 0.12, yB + slab + 0.02, zB + 0.12),
    C.roofFelt,
  )

  // 11 upright tapered concrete ribs running front to back on top of the slab (white-painted on the rear third)
  const zSplit = zF + (zB - zF) * 0.64 // about -71.15
  const ribTopAt = (z: number) => {
    const t = (z - zF) / (zB - zF)
    // low at front (+0.20 m above slab), higher at back (+0.98 m above slab -> y ~11.42, level with roof parapet)
    return roofUnderAt(z) + slab + 0.2 + t * 0.78
  }
  const ribXs = Array.from({ length: RIBS }, (_, i) => x0 + 0.22 + i * (x1 - x0 - 0.44) / (RIBS - 1))

  for (let i = 0; i < RIBS; i++) {
    const rx = ribXs[i]
    const isEnd = i === 0 || i === RIBS - 1
    const hw = isEnd ? 0.18 : 0.11
    // front dark concrete section of the tapered rib
    const frontOutline: [number, number][] = [
      [zF - 0.05, roofUnderAt(zF) + slab],
      [zSplit, roofUnderAt(zSplit) + slab],
      [zSplit, ribTopAt(zSplit)],
      [zF - 0.05, ribTopAt(zF)],
    ]
    prism(solid, frontOutline, rx - hw, rx + hw, isEnd ? C.white : C.cabinGrey)

    // rear third of each rib: thicker, white-painted sides & cap like z-main.jpg and z-top-main.jpg
    const rearHw = isEnd ? 0.22 : 0.18
    const rearOutline: [number, number][] = [
      [zSplit, roofUnderAt(zSplit) + slab],
      [zB + 0.02, roofUnderAt(zB) + slab],
      [zB + 0.02, ribTopAt(zB)],
      [zSplit, ribTopAt(zSplit)],
    ]
    prism(solid, rearOutline, rx - rearHw, rx + rearHw, C.white)
    // subtle grey seam flashing strips running along the felt between ribs
    if (i < RIBS - 1) {
      const mx = (rx + ribXs[i + 1]) / 2
      solid.beam(v(mx, yF + slab + 0.03, zF - 0.3), v(mx, yB + slab + 0.03, zB + 0.3), 0.08, 0.03, '#4c525b')
    }
  }

  // white transverse beams across the rear ends of the ribs and at the split line
  const yRearTop = ribTopAt(zB)
  const ySplitTop = ribTopAt(zSplit)
  block(solid, x0, x1, yRearTop - 0.24, yRearTop + 0.04, zB - 0.06, zB + 0.34, C.white)
  block(solid, x0, x1, ySplitTop - 0.14, ySplitTop + 0.02, zSplit - 0.14, zSplit + 0.14, C.white)
  // white parapet edge at the front top lip behind the blue fascia
  block(solid, x0, x1, yF + slab, yF + slab + 0.2, zF - 0.2, zF + 0.02, C.white)

  // white sloping end wall along the north end (x = x1) wrapping down cleanly like z-main.jpg
  const northEnd: [number, number][] = [
    [zF + 0.02, yF - 0.28],
    [zB - 0.06, yB - 0.28],
    [zB - 0.06, yRearTop + 0.04],
    [zF + 0.02, yF + slab + 0.44],
  ]
  prism(solid, northEnd, x1 - 0.22, x1 + 0.14, C.white)
  // neat slim white trim along the south end (x = x0)
  const southEnd: [number, number][] = [
    [zF + 0.02, yF - 0.14],
    [zB - 0.06, yB - 0.14],
    [zB - 0.06, yRearTop + 0.04],
    [zF + 0.02, yF + slab + 0.4],
  ]
  prism(solid, southEnd, x0 - 0.08, x0 + 0.16, C.white)

  // flat dark blue front fascia board (~1.1 m high) with white „PFC ARDA“ in its middle
  const [fBot, fTop] = [yF - 0.36, yF + 0.78]
  block(solid, x0 - 0.14, x1 + 0.14, fBot, fTop, zF - 0.04, zF + 0.14, C.navy)
  // crisp white trim strips along top and bottom of fascia
  block(solid, x0 - 0.16, x1 + 0.16, fTop, fTop + 0.07, zF - 0.06, zF + 0.18, C.white)
  block(solid, x0 - 0.16, x1 + 0.16, fBot - 0.06, fBot, zF - 0.06, zF + 0.18, C.white)
  // textured „PFC ARDA“ sign on the pitch-facing (+z) front of the fascia
  roofFascia.quad(
    v(x0 - 0.12, fBot, zF + 0.155),
    v(x1 + 0.12, fBot, zF + 0.155),
    v(x1 + 0.12, fTop, zF + 0.155),
    v(x0 - 0.12, fTop, zF + 0.155),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )

  // small underside ceiling lamps along two lines under the pale slab
  for (let i = 0; i < RIBS - 1; i++) {
    if (i % 2 !== 0) continue
    const lx = (ribXs[i] + ribXs[i + 1]) / 2
    for (const lz of [zF - 2.2, zF - 6.2]) {
      const ly = roofUnderAt(lz)
      block(solid, lx - 0.24, lx + 0.24, ly - 0.09, ly, lz - 0.14, lz + 0.14, C.cabinDark)
      warm.quad(
        v(lx - 0.2, ly - 0.1, lz - 0.1),
        v(lx + 0.2, ly - 0.1, lz - 0.1),
        v(lx + 0.2, ly - 0.1, lz + 0.1),
        v(lx - 0.2, ly - 0.1, lz + 0.1),
        C.warm,
      )
    }
  }

  // dark blue structural pillars behind the last row (nothing in front of the seats) + rear wall up to roof
  const zBackWall = MAIN_Z.lodgeBack - 0.12 // -68.62
  const yRoofBack = roofUnderAt(zBackWall)
  const yWallBase = MAIN_Y.mainTop - 0.2
  // pale rear wall closing the back of the covered stand from top row up to roof underside
  block(wall, x0 - 0.1, x1 + 0.1, yWallBase - 0.6, yRoofBack + 0.04, zBackWall - 0.45, zBackWall, C.whiteSoft)
  // dark blue rectangular pillars standing cleanly along the rear wall
  for (let i = 0; i < RIBS; i++) {
    if (i % 2 !== 0 && i !== RIBS - 1) continue
    const px = ribXs[i]
    block(solid, px - 0.18, px + 0.18, MAIN_Y.mainTop - 0.9, yRoofBack + 0.02, zBackWall - 0.02, zBackWall + 0.28, C.navy)
  }
  // horizontal dark blue tie beam right under the slab along the pillar line
  block(solid, x0, x1, yRoofBack - 0.32, yRoofBack + 0.02, zBackWall - 0.04, zBackWall + 0.26, C.navy)
}
