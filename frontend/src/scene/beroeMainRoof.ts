import { ROOF } from '../demo/beroe'
import { atlasCard, block, C, GIRDERS, LOWER_ROOF, lowerRoofAt, type MainPiles, prism, roofTopAt, v } from './beroeMainKit'

/** main cantilever roof, girders, fascia lettering, top tie rods, gutter boxes, lower rear roof and slanted stays */
export function buildRoof({ solid, metal, signs }: MainPiles) {
  const [x0, x1] = ROOF.x
  const [zf, zb] = ROOF.z
  const [uf, ub] = ROOF.under
  const [tf, tb] = [uf + ROOF.fascia, ub + ROOF.fascia]

  // top corrugated red-brown metal plate (uv = [x, z] so ribs run front to back)
  metal.quad(v(x0 + 0.08, tf, zf - 0.08), v(x1 - 0.08, tf, zf - 0.08), v(x1 - 0.08, tb, zb + 0.08), v(x0 + 0.08, tb, zb + 0.08), C.roofRed)

  // underside grey ribbed sheet, just under the top deck
  const [df, db] = [tf - 0.16, tb - 0.16]
  metal.quad(v(x0 + 0.12, df, zf - 0.12), v(x0 + 0.12, db, zb + 0.12), v(x1 - 0.12, db, zb + 0.12), v(x1 - 0.12, df, zf - 0.12), C.roofUnder)

  // front fascia (mid-light grey box + lettering card on +z face)
  block(solid, x0, x1, uf, tf, zf - 0.18, zf, '#828a89')
  atlasCard(signs, v(x0 + 0.1, uf + 0.04, zf + 0.025), v(x1 - 0.1, uf + 0.04, zf + 0.025), ROOF.fascia - 0.08, 0)

  // west and east side fascias (slanted solid light grey)
  const sideOutline: [number, number][] = [[zf, uf], [zb, ub], [zb, tb], [zf, tf]]
  prism(solid, sideOutline, x0, x0 + 0.24, '#8e9695')
  prism(solid, sideOutline, x1 - 0.24, x1, '#8e9695')
  block(solid, x0, x1, ub, tb, zb - 0.14, zb + 0.06, '#8e9695')

  // thin purlins running along x just below the ribbed deck
  const purlinCount = 9
  for (let k = 1; k < purlinCount; k++) {
    const z = zf + (zb - zf) * k / purlinCount
    const top = roofTopAt(z) - 0.16
    block(solid, x0 + 0.25, x1 - 0.25, top - 0.2, top, z - 0.055, z + 0.055, '#7e8687')
  }

  // 24 steel cantilever girders (deep at back, thin at front) + top tie posts + tie rods + slanted rear stays
  const postZ = zf - 10
  const postBaseY = roofTopAt(postZ)
  const postTopY = postBaseY + 1.45
  const saddleY = tb + 1.55
  const stayEndY = LOWER_ROOF.y1 + 0.12

  GIRDERS.forEach((x, idx) => {
    const frontBot = uf + 0.58
    const backBot = ub - 0.04
    prism(solid, [[zf - 0.18, frontBot], [zb + 0.06, backBot], [zb + 0.06, db], [zf - 0.18, df]], x - 0.08, x + 0.08, C.steel)
    solid.beam(v(x, frontBot, zf - 0.2), v(x, backBot, zb + 0.06), 0.34, 0.12, '#aeb5b6')

    // light diagonal wind-bracing struts under the deck in every third bay (sdb08.jpg)
    if (idx < GIRDERS.length - 1 && idx % 3 === 0) {
      const nx = GIRDERS[idx + 1]
      for (const [za, zb2] of [[-71.5, -77.5], [-77.5, -83.5], [-83.5, -89.5]] as const) {
        const ya = roofTopAt(za) - 0.34
        const yb = roofTopAt(zb2) - 0.34
        solid.beam(v(x + 0.1, ya, za), v(nx - 0.1, yb, zb2), 0.07, 0.07, '#8d9596')
        solid.beam(v(nx - 0.1, ya, za), v(x + 0.1, yb, zb2), 0.07, 0.07, '#8d9596')
      }
    }

    // dark standing seam line on top of red roof over each girder
    solid.beam(v(x, tf + 0.03, zf - 0.3), v(x, tb + 0.03, zb + 0.2), 0.26, 0.05, '#663432')

    // white post on top of girder at ~10 m from front edge + back saddle + white tie rod + slanted rear stay
    block(solid, x - 0.14, x + 0.14, postBaseY, postTopY, postZ - 0.16, postZ + 0.16, C.white)
    block(solid, x - 0.15, x + 0.15, tb - 0.05, saddleY, zb - 0.22, zb + 0.18, C.white)
    solid.beam(v(x, postTopY - 0.08, postZ), v(x, saddleY - 0.08, zb), 0.14, 0.14, C.white)
    solid.beam(v(x, saddleY - 0.08, zb), v(x, stayEndY, LOWER_ROOF.z1 + 0.15), 0.2, 0.28, '#cdd3d6')
    solid.beam(v(x, LOWER_ROOF.y0 - 0.1, LOWER_ROOF.z0), v(x, saddleY - 0.85, LOWER_ROOF.z0), 0.16, 0.16, C.steel)
  })

  // rear gutter row between z = -91 and z = -94 with roof utility boxes
  const gutterY = LOWER_ROOF.y0 + 0.15
  block(solid, -50, x1, gutterY - 0.35, gutterY, LOWER_ROOF.z0, zb, '#899094')
  block(solid, -50, x1, gutterY - 0.4, ub + 0.1, zb - 0.25, zb, C.offWhite)

  for (let i = 0; i < GIRDERS.length - 1; i++) {
    const cx = (GIRDERS[i] + GIRDERS[i + 1]) / 2
    block(solid, cx - 1.15, cx + 1.15, gutterY, gutterY + 0.95, -93.6, -91.5, '#adb3b5')
    block(solid, cx - 1.2, cx + 1.2, gutterY + 0.95, gutterY + 1.08, -93.65, -91.45, '#7c8387')
  }

  // lower pale blue-grey corrugated roof of the rear building (z -94..-106.5)
  metal.quad(
    v(-50, LOWER_ROOF.y0, LOWER_ROOF.z0),
    v(x1, LOWER_ROOF.y0, LOWER_ROOF.z0),
    v(x1, LOWER_ROOF.y1, LOWER_ROOF.z1),
    v(-50, LOWER_ROOF.y1, LOWER_ROOF.z1),
    C.roofBlue,
  )
  const lowSide: [number, number][] = [
    [LOWER_ROOF.z0, LOWER_ROOF.y0 - 0.1],
    [LOWER_ROOF.z1, LOWER_ROOF.y1 - 0.1],
    [LOWER_ROOF.z1, LOWER_ROOF.y1 + 0.35],
    [LOWER_ROOF.z0, LOWER_ROOF.y0 + 0.35],
  ]
  prism(solid, lowSide, -50.15, -49.85, C.grey)
  prism(solid, lowSide, x1 - 0.15, x1 + 0.15, C.grey)

  for (let z = LOWER_ROOF.z0 - 3; z > LOWER_ROOF.z1 + 1; z -= 3) {
    const y = lowerRoofAt(z) + 0.04
    solid.beam(v(-49.8, y, z), v(x1 - 0.2, y, z), 0.12, 0.06, '#7a8896')
  }
}
