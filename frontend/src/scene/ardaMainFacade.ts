import { ROOF } from '../demo/arda'
import { block, C, FACADE, FLOOR, MAIN_Z, type MainPiles, v } from './ardaMainKit'

const CARPARK = { x0: -30, x1: 45, z0: -105, z1: -78 } as const

/** item 7: main building rear volume, ground-floor crest panels, glazed entrance + „PFC ARDA 1924“ canopy, yellow finned upper facade, 5x3 video wall & „ARENA ARDA“ roof letters */
function buildFacade({ wall, solid, facadeYellow, glass, warm, canopySign, roofLetters, videoWall, crestPanels }: MainPiles) {
  const { x0, x1, z: zF, top: yTop, mid } = FACADE // x = -18.8..23.8, z = -78, top = 9.6, mid = 2.8
  const zBackStand = MAIN_Z.lodgeBack // -68.5
  const yGroundTop = 3.75

  // 1. solid building core strictly behind the stand's pale rear wall (-68.62) so the rear wall & blue pillars stay fully visible
  const zCoreBack = zBackStand - 0.52 // -69.02
  block(wall, x0, x1, FLOOR, yGroundTop, zF + 0.45, zCoreBack, C.concreteDark)
  block(solid, x0, x1, yGroundTop, yTop, zF + 0.5, zCoreBack, C.panelDark)
  // flat dark grey lower roofs over the north & south side wings flanking the ribbed roof (z-building.jpg)
  for (const [wx0, wx1] of [[x0, ROOF.x[0]], [ROOF.x[1], x1]] as const) {
    block(solid, wx0, wx1, yTop - 0.18, yTop + 0.14, zF - 0.04, zCoreBack, C.whiteSoft)
    solid.quad(v(wx0 + 0.15, yTop + 0.15, zCoreBack - 0.1), v(wx1 - 0.15, yTop + 0.15, zCoreBack - 0.1), v(wx1 - 0.15, yTop + 0.15, zF + 0.15), v(wx0 + 0.15, yTop + 0.15, zF + 0.15), C.roofFelt)
  }
  // pale concrete plinth along the whole base of the facade
  block(wall, x0 - 0.06, x1 + 0.06, FLOOR, 0.36, zF + 0.28, zF + 0.55, C.concreteLight)

  // 2. ground floor flanking bays: medium-dark grey panels with club crests between charcoal piers (p/n1-9.jpg)
  const [entX0, entX1] = [mid - 6.8, mid + 6.8] // [-4.0, 9.6]
  const drawWingBays = (ax0: number, ax1: number) => {
    const bays = 7
    const bayW = (ax1 - ax0) / bays
    for (let i = 0; i < bays; i++) {
      const bx0 = ax0 + i * bayW
      const bx1 = bx0 + bayW
      // vertical charcoal pier between bays
      block(solid, bx0 - 0.14, bx0 + 0.14, 0.34, yGroundTop, zF + 0.22, zF + 0.5, C.panelDark)
      if (i % 2 === 1) {
        // alternating crest panel (3 per side, matching p/n1-9.jpg)
        crestPanels.quad(
          v(bx1 - 0.15, 0.4, zF + 0.33),
          v(bx0 + 0.15, 0.4, zF + 0.33),
          v(bx0 + 0.15, yGroundTop - 0.16, zF + 0.33),
          v(bx1 - 0.15, yGroundTop - 0.16, zF + 0.33),
          undefined,
          [[0, 0], [1, 0], [1, 1], [0, 1]],
        )
      } else {
        // medium-grey shutter / door bay framed in crisp light grey trim
        block(solid, bx0 + 0.15, bx1 - 0.15, 0.38, yGroundTop - 0.14, zF + 0.36, zF + 0.48, C.panelGrey)
        block(solid, bx0 + 0.15, bx1 - 0.15, yGroundTop - 0.26, yGroundTop - 0.14, zF + 0.29, zF + 0.42, C.whiteSoft)
      }
    }
    block(solid, ax1 - 0.14, ax1 + 0.14, 0.34, yGroundTop, zF + 0.22, zF + 0.5, C.panelDark)
  }
  drawWingBays(x0 + 0.2, entX0)
  drawWingBays(entX1, x1 - 0.2)

  // 3. central glazed entrance under dark blue canopy „PFC ARDA 1924“ (p/n1-9.jpg)
  // raised light stone entrance terrace with two wide steps down to car park
  block(wall, entX0 - 0.6, entX1 + 0.6, FLOOR, 0.36, zF - 2.6, zF + 0.5, C.concreteLight)
  block(wall, entX0 - 0.8, entX1 + 0.8, FLOOR, 0.18, zF - 3.05, zF - 2.6, C.concrete)

  // softly illuminated glazed entrance lobby doors with subtle warm interior gradient & outer crest glass bays (p/n1-9.jpg)
  const [ey0, ey1] = [0.36, 3.22]
  warm.quad(v(entX1 - 0.15, ey0 + 0.08, zF + 0.44), v(entX0 + 0.15, ey0 + 0.08, zF + 0.44), v(entX0 + 0.15, ey1 - 0.72, zF + 0.44), v(entX1 - 0.15, ey1 - 0.72, zF + 0.44), '#4c3e2a')
  warm.quad(v(entX1 - 0.15, ey1 - 0.72, zF + 0.44), v(entX0 + 0.15, ey1 - 0.72, zF + 0.44), v(entX0 + 0.15, ey1 - 0.08, zF + 0.44), v(entX1 - 0.15, ey1 - 0.08, zF + 0.44), '#a88754')
  glass.quad(v(entX1 - 0.1, ey0, zF + 0.34), v(entX0 + 0.1, ey0, zF + 0.34), v(entX0 + 0.1, ey1, zF + 0.34), v(entX1 - 0.1, ey1, zF + 0.34))
  const doors = 6
  const doorW = (entX1 - entX0) / doors
  for (let i = 0; i <= doors; i++) {
    const dx = entX0 + i * doorW
    block(solid, dx - 0.06, dx + 0.06, ey0, ey1, zF + 0.26, zF + 0.42, C.whiteSoft)
  }
  block(solid, entX0, entX1, ey1 - 0.12, ey1 + 0.06, zF + 0.26, zF + 0.42, C.whiteSoft)
  // crest panels on the two outer entrance bays (matching p/n1-9.jpg)
  for (const bx0 of [entX0 + 0.08, entX1 - doorW + 0.08]) {
    const bx1 = bx0 + doorW - 0.16
    crestPanels.quad(v(bx1, ey0 + 0.1, zF + 0.31), v(bx0, ey0 + 0.1, zF + 0.31), v(bx0, ey1 - 0.16, zF + 0.31), v(bx1, ey1 - 0.16, zF + 0.31), undefined, [[0, 0], [1, 0], [1, 1], [0, 1]])
  }

  // projecting dark blue entrance canopy + white „PFC ARDA 1924“ fascia + warm underside downlights
  const [cX0, cX1, cZ0, cY0, cY1] = [entX0 - 0.45, entX1 + 0.45, zF - 2.45, 3.22, 4.02]
  block(solid, cX0, cX1, cY0, cY1, cZ0, zF + 0.45, C.navy)
  // dark grey flat canopy roof sheet (matching z-building.jpg, no chunky yellow lid)
  solid.quad(v(cX0 + 0.08, cY1 + 0.015, zF + 0.35), v(cX1 - 0.08, cY1 + 0.015, zF + 0.35), v(cX1 - 0.08, cY1 + 0.015, cZ0 + 0.1), v(cX0 + 0.08, cY1 + 0.015, cZ0 + 0.1), C.cabinGrey)
  canopySign.quad(
    v(cX1 - 0.06, cY0 + 0.02, cZ0 - 0.025),
    v(cX0 + 0.06, cY0 + 0.02, cZ0 - 0.025),
    v(cX0 + 0.06, cY1 - 0.02, cZ0 - 0.025),
    v(cX1 - 0.06, cY1 - 0.02, cZ0 - 0.025),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )
  for (let i = 0; i < 4; i++) {
    const lx = cX0 + (cX1 - cX0) * ((i + 0.5) / 4)
    warm.quad(v(lx - 0.28, cY0 - 0.015, cZ0 + 0.85), v(lx + 0.28, cY0 - 0.015, cZ0 + 0.85), v(lx + 0.28, cY0 - 0.015, cZ0 + 1.35), v(lx - 0.28, cY0 - 0.015, cZ0 + 1.35), C.warm)
  }

  // 4. wide bright yellow upper frame (#f7d917) with narrow white upright fins over dark windows (p/n1-9.jpg)
  const [winY0, winY1] = [4.9, 7.95]
  const [winX0, winX1] = [x0 + 1.35, x1 - 1.35]
  // bottom & top bright yellow horizontal bands + solid yellow side returns (warm dusk-lit material)
  block(facadeYellow, x0, x1, yGroundTop, winY0, zF, zF + 0.65, C.facadeYellow)
  block(facadeYellow, x0, x1, winY1, yTop, zF, zF + 0.65, C.facadeYellow)
  block(facadeYellow, x0, winX0, winY0, winY1, zF, zF + 0.65, C.facadeYellow)
  block(facadeYellow, winX1, x1, winY0, winY1, zF, zF + 0.65, C.facadeYellow)
  // wrap the bright yellow cladding back along the south & north building end walls (p/n7-2.jpg)
  block(facadeYellow, x0 - 0.06, x0 + 0.35, yGroundTop, yTop, zF, zCoreBack, C.facadeYellow)
  block(facadeYellow, x1 - 0.35, x1 + 0.06, yGroundTop, yTop, zF, zCoreBack, C.facadeYellow)
  // thin crisp white window reveal frame lining the inside of the yellow cutout
  block(solid, winX0, winX1, winY0, winY0 + 0.1, zF + 0.02, zF + 0.58, C.white)
  block(solid, winX0, winX1, winY1 - 0.1, winY1, zF + 0.02, zF + 0.58, C.white)

  // continuous recessed dark window wall behind the white fins + subtle warm interior hints
  const [vidX0, vidX1, vidY0, vidY1] = [mid - 2.6, mid + 2.6, 4.95, 8.15] // ~5.2 x 3.2 m video wall
  for (const [rx0, rx1] of [[winX0, vidX0 - 0.18], [vidX1 + 0.18, winX1]] as const) {
    solid.quad(v(rx1, winY0 + 0.09, zF + 0.56), v(rx0, winY0 + 0.09, zF + 0.56), v(rx0, winY1 - 0.09, zF + 0.56), v(rx1, winY1 - 0.09, zF + 0.56), C.darkVoid)
    glass.quad(v(rx1, winY0 + 0.09, zF + 0.48), v(rx0, winY0 + 0.09, zF + 0.48), v(rx0, winY1 - 0.09, zF + 0.48), v(rx1, winY1 - 0.09, zF + 0.48))
    // narrow white upright fins (every ~0.88 m) creating the signature vertical rhythm
    const fins = Math.round((rx1 - rx0) / 0.88)
    for (let i = 1; i < fins; i++) {
      const fx = rx0 + (rx1 - rx0) * (i / fins)
      block(solid, fx - 0.13, fx + 0.13, winY0 + 0.09, winY1 - 0.09, zF + 0.06, zF + 0.54, C.white)
      if (i % 4 === 1) {
        warm.quad(v(fx + 0.34, winY0 + 0.25, zF + 0.52), v(fx - 0.34, winY0 + 0.25, zF + 0.52), v(fx - 0.34, winY1 - 0.25, zF + 0.52), v(fx + 0.34, winY1 - 0.25, zF + 0.52), '#967c54')
      }
    }
  }
  // soft dusk architectural under-lip light strip along the underside of the overhanging yellow box
  warm.quad(v(x0 + 0.4, yGroundTop - 0.015, zF + 0.14), v(x1 - 0.4, yGroundTop - 0.015, zF + 0.14), v(x1 - 0.4, yGroundTop - 0.015, zF + 0.28), v(x0 + 0.4, yGroundTop - 0.015, zF + 0.28), C.warmWash)

  // 5. central 5 x 3 m LED video wall with club crest (p/n1-9.jpg, p/n1-1.jpg)
  block(warm, vidX0 - 0.1, vidX1 + 0.1, vidY0 - 0.1, vidY1 + 0.1, zF - 0.36, zF + 0.15, C.whiteSoft)
  block(solid, vidX0 - 0.05, vidX1 + 0.05, vidY0 - 0.05, vidY1 + 0.05, zF - 0.39, zF - 0.34, C.panelDark)
  videoWall.quad(
    v(vidX1, vidY0, zF - 0.41),
    v(vidX0, vidY0, zF - 0.41),
    v(vidX0, vidY1, zF - 0.41),
    v(vidX1, vidY1, zF - 0.41),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )

  // 6. dark grey roof-edge parapet rail aligned directly with the roof rib ends & big backlit „ARENA  ARDA“ letters (p/n1-9.jpg, p/n1-1.jpg)
  const [pZ, pY0, pY1] = [ROOF.z[1] - 0.18, yTop, 11.46]
  block(solid, ROOF.x[0], ROOF.x[1], pY1 - 0.34, pY1, pZ - 0.16, pZ + 0.16, C.cabinGrey)
  block(solid, ROOF.x[0], ROOF.x[1], pY0 + 0.42, pY0 + 0.64, pZ - 0.12, pZ + 0.12, C.cabinDark)
  const posts = 18
  for (let i = 0; i <= posts; i++) {
    const px = ROOF.x[0] + (ROOF.x[1] - ROOF.x[0]) * (i / posts)
    block(solid, px - 0.14, px + 0.14, pY0, pY1 + 0.08, pZ - 0.2, pZ + 0.2, C.cabinDark)
  }
  const [letX0, letX1] = [mid - 11.8, mid + 11.8]
  roofLetters.quad(
    v(letX1, pY0 + 0.04, pZ - 0.26),
    v(letX0, pY0 + 0.04, pZ - 0.26),
    v(letX0, pY1 + 0.12, pZ - 0.26),
    v(letX1, pY1 + 0.12, pZ - 0.26),
    undefined,
    [[0, 0], [1, 0], [1, 1], [0, 1]],
  )
}

/** item 8: plain dark asphalt car park (x -30..45, z -78..-105, y 0) with crisp white parking bay lines, no cars */
function buildCarPark({ asphalt }: MainPiles) {
  const { x0, x1, z0, z1 } = CARPARK
  const y = 0.005
  // flat dark asphalt surface (rendered with polygonOffset so it joins ArdaYard cleanly without flicker)
  asphalt.quad(v(x0, y, z1), v(x1, y, z1), v(x1, y, z0), v(x0, y, z0), C.asphalt)
  // thin downward skirt to Surroundings level (-0.65) so edges never expose a slit from low angles
  asphalt.quad(v(x0, -0.65, z0), v(x1, -0.65, z0), v(x1, y, z0), v(x0, y, z0), C.asphalt)
  asphalt.quad(v(x0, -0.65, z1), v(x0, -0.65, z0), v(x0, y, z0), v(x0, y, z1), C.asphalt)
  asphalt.quad(v(x1, -0.65, z0), v(x1, -0.65, z1), v(x1, y, z1), v(x1, y, z0), C.asphalt)

  // subtle white parking bay markings in the same polygonOffset mesh so they never z-fight the tarmac
  const ly = y + 0.015
  const line = (lx0: number, lz0: number, lx1: number, lz1: number) =>
    asphalt.quad(v(lx0, ly, lz1), v(lx1, ly, lz1), v(lx1, ly, lz0), v(lx0, ly, lz0), C.lineWhite)

  // south-west parking bays near building
  for (let x = -22; x <= -6; x += 2.6) line(x - 0.06, -84.2, x + 0.06, -79.4)
  line(-22, -84.26, -6, -84.14)
  // north-west parking bays near building
  for (let x = 12; x <= 22.4; x += 2.6) line(x - 0.06, -84.2, x + 0.06, -79.4)
  line(12, -84.26, 22.4, -84.14)
  // outer parking row along the west edge of the car park
  for (let x = -22; x <= 34; x += 2.8) line(x - 0.06, -102.6, x + 0.06, -97.6)
  line(-22, -102.66, 34, -102.54)
}

export function buildFacadeAndPark(piles: MainPiles) {
  buildFacade(piles)
  buildCarPark(piles)
}
