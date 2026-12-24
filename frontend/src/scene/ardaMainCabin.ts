import { CABIN, RAMP, SIDE_STAIRS } from '../demo/arda'
import { block, C, FACADE, FLOOR, MAIN_Y, MAIN_Z, type MainPiles, prism, railRun, v } from './ardaMainKit'

/** item 5: light concrete ramp from pitch (z = -47) under cabin to car park, dark blue-grey side walls, railings & barred gate */
function buildRamp({ wall, solid }: MainPiles) {
  const [rx0, rx1] = RAMP.x // [23.8, 28.1]
  const zPitch = -47.0
  const zFront = MAIN_Z.frontWall // -53.2
  const zOut = FACADE.z - 0.6 // -78.6

  // light concrete ramp floor straight from pitch to car park
  block(wall, rx0, rx1, FLOOR - 0.02, FLOOR + 0.03, zOut, zPitch, C.concreteLight)
  // dark blue-grey side walls along the ramp from front wall back to car park exit
  const rampWallOutline: [number, number][] = [
    [zFront, FLOOR],
    [FACADE.z, FLOOR],
    [FACADE.z, MAIN_Y.landing],
    [CABIN.z[0], MAIN_Y.landing],
    [zFront, MAIN_Y.frontWall],
  ]
  prism(solid, rampWallOutline, rx0 - 0.34, rx0, C.rampWall)
  prism(solid, rampWallOutline, rx1, SIDE_STAIRS.north[0], C.rampWall)

  // low curbs & steel railings framing the pitch end of the ramp (z = -47..-53.2)
  block(wall, rx0 - 0.16, rx0, FLOOR, 0.24, zFront, zPitch, C.concrete)
  block(wall, rx1, rx1 + 0.16, FLOOR, 0.24, zFront, zPitch, C.concrete)
  railRun(solid, v(rx0 - 0.08, 0.24, zPitch + 0.1), v(rx0 - 0.08, 0.24, zFront), 0.96, C.railGrey, 1.8)
  railRun(solid, v(rx1 + 0.08, 0.24, zPitch + 0.1), v(rx1 + 0.08, 0.24, zFront), 0.96, C.railGrey, 1.8)

  // barred gate under the commentators' cabin (z = -66.2)
  const gz = -66.2
  const gh = 2.75
  block(solid, rx0, rx1, gh - 0.08, gh, gz - 0.04, gz + 0.04, C.cabinDark)
  block(solid, rx0, rx1, 0.16, 0.24, gz - 0.04, gz + 0.04, C.cabinDark)
  block(solid, rx0, rx1, gh * 0.5, gh * 0.5 + 0.06, gz - 0.03, gz + 0.03, C.cabinDark)
  const bars = 22
  for (let i = 0; i <= bars; i++) {
    const bx = rx0 + (rx1 - rx0) * (i / bars)
    const w = i === 0 || i === bars || i === bars / 2 ? 0.045 : 0.018
    block(solid, bx - w, bx + w, 0.16, gh, gz - 0.025, gz + 0.025, C.cabinDark)
  }
}

/** item 6: commentators' cabin over the ramp (dark grey box, white roof edge, pitch window band, dark legs, yellow-blue back strip) */
function buildCabin({ solid, facadeYellow, glass, warm }: MainPiles) {
  const [cx0, cx1] = CABIN.x // [20.1, 30.4]
  const [czF, czB] = CABIN.z // [-63.4, -68]
  const [y0, y1] = [5.5, 8.55]

  // dark steel/concrete legs & cross-beam carrying the cabin over the ramp
  for (const lx of [RAMP.x[0] - 0.22, RAMP.x[1] + 0.22]) {
    for (const lz of [czF - 0.45, czB + 0.45]) {
      block(solid, lx - 0.22, lx + 0.22, FLOOR, y0, lz - 0.22, lz + 0.22, C.cabinDark)
    }
  }
  block(solid, RAMP.x[0] - 0.38, RAMP.x[1] + 0.38, y0 - 0.88, y0, czF - 0.65, czF - 0.15, C.cabinDark)
  block(solid, RAMP.x[0] - 0.38, RAMP.x[1] + 0.38, y0 - 0.88, y0, czB + 0.15, czB + 0.65, C.cabinDark)
  block(solid, cx0, cx1, y0 - 0.24, y0, czB, czF, C.cabinDark)
  block(solid, cx0 + 0.1, cx0 + 0.6, 4.8, y0 - 0.2, czB + 0.3, czF - 0.3, C.cabinDark)

  // main dark grey cabin body + crisp white roof edge coping & small white AC unit
  block(solid, cx0, cx1, y0, y1, czB, czF, C.cabinGrey)
  block(solid, cx0 - 0.12, cx1 + 0.12, y1 - 0.18, y1 + 0.14, czB - 0.12, czF + 0.12, C.white)
  solid.quad(
    v(cx0 + 0.08, y1 + 0.15, czF - 0.08),
    v(cx1 - 0.08, y1 + 0.15, czF - 0.08),
    v(cx1 - 0.08, y1 + 0.15, czB + 0.08),
    v(cx0 + 0.08, y1 + 0.15, czB + 0.08),
    C.roofFelt,
  )
  block(solid, cx0 + 1.8, cx0 + 2.75, y1 + 0.14, y1 + 0.78, czF - 0.95, czF - 0.35, C.white)
  block(solid, cx0 + 2.0, cx0 + 2.55, y1 + 0.26, y1 + 0.66, czF - 0.36, czF - 0.32, C.cabinDark)

  // full-width band of dark windows facing the pitch (+z) with mullions & subtle warm room hint
  const [wx0, wx1, wy0, wy1] = [cx0 + 0.32, cx1 - 0.32, y0 + 0.78, y1 - 0.32]
  block(solid, wx0 - 0.08, wx1 + 0.08, wy0 - 0.08, wy1 + 0.08, czF - 0.02, czF + 0.08, C.steelGrey)
  solid.quad(v(wx0, wy0, czF + 0.04), v(wx1, wy0, czF + 0.04), v(wx1, wy1, czF + 0.04), v(wx0, wy1, czF + 0.04), '#111923')
  warm.quad(v(cx0 + 2.8, wy0 + 0.24, czF + 0.055), v(cx1 - 2.8, wy0 + 0.24, czF + 0.055), v(cx1 - 2.8, wy1 - 0.55, czF + 0.055), v(cx0 + 2.8, wy1 - 0.55, czF + 0.055), '#5c4c34')
  glass.quad(v(wx0, wy0, czF + 0.075), v(wx1, wy0, czF + 0.075), v(wx1, wy1, czF + 0.075), v(wx0, wy1, czF + 0.075))
  const panes = 6
  for (let i = 0; i <= panes; i++) {
    const mx = wx0 + (wx1 - wx0) * (i / panes)
    block(solid, mx - 0.055, mx + 0.055, wy0, wy1, czF + 0.04, czF + 0.13, C.cabinDark)
  }
  block(solid, wx0, wx1, wy1 - 0.44, wy1 - 0.36, czF + 0.04, czF + 0.13, C.cabinDark)
  block(solid, cx0 - 0.08, cx1 + 0.08, y0 - 0.04, y0 + 0.1, czF, czF + 0.26, C.steelGrey)

  // small dark window on the north end wall (+x)
  glass.quad(v(cx1 + 0.03, wy0 + 0.1, czB + 0.7), v(cx1 + 0.03, wy0 + 0.1, czF - 0.7), v(cx1 + 0.03, wy1 - 0.1, czF - 0.7), v(cx1 + 0.03, wy1 - 0.1, czB + 0.7))

  // iconic bright yellow-blue-yellow horizontal strip on the back wall facing the car park (z-building.jpg)
  const zBackFace = czB - 0.025
  facadeYellow.quad(v(cx1 - 0.05, y0 + 0.04, zBackFace), v(cx0 + 0.05, y0 + 0.04, zBackFace), v(cx0 + 0.05, y0 + 0.92, zBackFace), v(cx1 - 0.05, y0 + 0.92, zBackFace), C.facadeYellow)
  solid.quad(v(cx1 - 0.05, y0 + 0.92, zBackFace), v(cx0 + 0.05, y0 + 0.92, zBackFace), v(cx0 + 0.05, y0 + 2.02, zBackFace), v(cx1 - 0.05, y0 + 2.02, zBackFace), C.blue)
  facadeYellow.quad(v(cx1 - 0.05, y0 + 2.02, zBackFace), v(cx0 + 0.05, y0 + 2.02, zBackFace), v(cx0 + 0.05, y1 - 0.18, zBackFace), v(cx1 - 0.05, y1 - 0.18, zBackFace), C.facadeYellow)
}

export function buildRampAndCabin(piles: MainPiles) {
  buildRamp(piles)
  buildCabin(piles)
}
