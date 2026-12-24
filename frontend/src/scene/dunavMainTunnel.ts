import { TIERS, TUNNEL } from '../demo/dunav'
import { block, C, EAST, FLOOR, type MainPiles, prism, v, WALK_Y } from './dunavMainKit'

/** a blue barred double gate between ground points a and b */
export function barredGate({ solid }: MainPiles, a: [number, number], b: [number, number], y0 = FLOOR, h = 2.05) {
  const [ax, az] = a
  const [bx, bz] = b
  const len = Math.hypot(bx - ax, bz - az)
  const bars = Math.max(8, Math.round(len / 0.22))
  for (const ry of [y0 + 0.08, y0 + h * 0.52, y0 + h]) {
    solid.beam(v(ax, ry, az), v(bx, ry, bz), 0.055, 0.055, C.gateBlue)
  }
  for (let i = 0; i <= bars; i++) {
    const t = i / bars
    const [px, pz] = [ax + (bx - ax) * t, az + (bz - az) * t]
    const thick = i === 0 || i === bars || i === Math.round(bars / 2) ? 0.075 : 0.032
    solid.beam(v(px, y0, pz), v(px, y0 + h + 0.04, pz), thick, thick, C.gateBlue)
  }
}

/** east tunnel (|x| < TUNNEL), players' arched blue tunnel, „ОБЩИНА РУСЕ“ banner, and white building */
export function buildEastTunnel(piles: MainPiles) {
  const { wall, solid, glass, warm, banner } = piles
  const zF = EAST.frontWall
  const zB = EAST.ringBack
  const [wF, wB] = [TUNNEL.front, TUNNEL.back]
  const [bX, zFront, zBack] = [7.0, 62.0, 80.0]
  const yFrontWall = TIERS.ring.h0 + 0.14
  const yMidWall = 4.35
  const yBackWall = WALK_Y + 0.65

  // 1. flat concrete floor at pitch level: full width in front of the building, inside the passage behind zFront
  block(wall, -wF, wF, -0.18, FLOOR, zF - 0.02, zFront + 0.2, C.concreteOld)
  block(wall, -wB - 0.05, wB + 0.05, -0.18, FLOOR, zFront, zBack + 0.2, C.concreteOld)

  // 2. white slanted side walls tapering from |x| = TUNNEL.front (7) at zF to |x| = TUNNEL.back (5) at zFront
  for (const side of [-1, 1] as const) {
    const [xFIn, xBIn, xOut] = [side * wF, side * wB, side * (wF + 0.04)]
    const quad = (a: ReturnType<typeof v>, b: ReturnType<typeof v>, c: ReturnType<typeof v>, d: ReturnType<typeof v>, col: string) =>
      side > 0 ? solid.quad(a, b, c, d, col) : solid.quad(b, a, d, c, col)
    quad(v(xFIn, FLOOR, zF), v(xBIn, FLOOR, zFront), v(xBIn, yMidWall, zFront), v(xFIn, yFrontWall, zF), C.white)
    quad(v(xOut, FLOOR, zFront), v(xOut, FLOOR, zF), v(xOut, yFrontWall, zF), v(xOut, yMidWall, zFront), C.white)
    quad(v(xFIn, yFrontWall, zF), v(xBIn, yMidWall, zFront), v(xOut, yMidWall, zFront), v(xOut, yFrontWall, zF), C.white)
    solid.quad(v(xFIn, FLOOR, zF), v(xOut, FLOOR, zF), v(xOut, yFrontWall, zF), v(xFIn, yFrontWall, zF), C.white)
    quad(v(xOut, FLOOR, zB), v(xOut, FLOOR, zFront), v(xOut, yMidWall, zFront), v(xOut, yBackWall, zB), C.white)
    solid.beam(v(xFIn, yFrontWall + 0.02, zF), v(xBIn, yMidWall + 0.02, zFront), 0.14, 0.08, C.roofEdge)
  }

  // 3. blue ribbed arched players' tunnel leading into the shaded passage
  const [tx0, tx1, tz0, tz1] = [0.3, 3.6, zF + 2.6, 68.5]
  const [txMid, tHalf] = [(tx0 + tx1) / 2, (tx1 - tx0) / 2]
  const archPts: [number, number][] = [
    [tx0, FLOOR], [tx0, 1.98], [txMid - tHalf * 0.72, 2.52], [txMid - tHalf * 0.34, 2.82],
    [txMid + tHalf * 0.34, 2.82], [txMid + tHalf * 0.72, 2.52], [tx1, 1.98], [tx1, FLOOR],
  ]
  for (let i = 0; i < archPts.length - 1; i++) {
    const [[ax, ay], [bx, by]] = [archPts[i], archPts[i + 1]]
    solid.quad(v(ax, ay, tz0), v(bx, by, tz0), v(bx, by, tz1), v(ax, ay, tz1), C.tunnelBlue)
  }
  for (let k = 0; k <= 9; k++) {
    const rz = tz0 + (tz1 - tz0) * (k / 9)
    for (let i = 0; i < archPts.length - 1; i++) {
      const [[ax, ay], [bx, by]] = [archPts[i], archPts[i + 1]]
      solid.beam(v(ax, ay, rz), v(bx, by, rz), 0.055, 0.055, C.tunnelRib)
    }
  }
  for (const idx of [1, 2, 5, 6]) {
    const [px, py] = archPts[idx]
    solid.beam(v(px, py + 0.02, tz0), v(px, py + 0.02, tz1), 0.04, 0.04, C.tunnelRib)
  }

  // 4. „ОБЩИНА РУСЕ“ banner over the way out (gently arched bottom edge)
  const [banZ, banX, banTop, banBot] = [zFront - 0.14, 5.4, 6.45, 4.1]
  for (let i = 0; i < 12; i++) {
    const [u0, u1] = [i / 12, (i + 1) / 12]
    const [xA, xB] = [banX - u0 * banX * 2, banX - u1 * banX * 2]
    const lift = (u: number) => 0.48 * Math.sin(u * Math.PI)
    banner.quad(
      v(xA, banBot + lift(u0), banZ), v(xB, banBot + lift(u1), banZ),
      v(xB, banTop, banZ), v(xA, banTop, banZ),
      undefined, [[u0, 0], [u1, 0], [u1, 1], [u0, 1]],
    )
  }

  // 5. white building above & behind the tunnel: |x| < 7, z 62..80, open drive-through passage underneath
  const [yRoofF, yRoofB] = [13.2, 10.6]
  const roofAt = (z: number) => yRoofF + (yRoofB - yRoofF) * (z - zFront) / (zBack - zFront)
  block(solid, -bX, -wB, FLOOR, 6.55, zFront, zBack, C.white)
  block(solid, wB, bX, FLOOR, 6.55, zFront, zBack, C.white)
  solid.quad(v(-wB + 0.03, FLOOR, zFront), v(-wB + 0.03, FLOOR, zBack), v(-wB + 0.03, 5.6, zBack), v(-wB + 0.03, 5.6, zFront), C.whiteShade)
  solid.quad(v(wB - 0.03, FLOOR, zBack), v(wB - 0.03, FLOOR, zFront), v(wB - 0.03, 5.6, zFront), v(wB - 0.03, 5.6, zBack), C.whiteShade)
  block(solid, -wB, wB, 5.55, 6.55, zFront, zBack, C.tunnelCeiling)
  block(solid, -bX, bX, 5.55, 6.6, zFront - 0.06, zFront + 0.4, C.white)
  block(solid, wB - 0.05, wB, FLOOR, 2.5, 68.0, 71.2, C.charcoal)
  glass.quad(v(wB - 0.06, 0.25, 71.0), v(wB - 0.06, 0.25, 68.2), v(wB - 0.06, 2.35, 68.2), v(wB - 0.06, 2.35, 71.0))
  barredGate(piles, [-wB + 0.08, zBack - 0.4], [wB - 0.08, zBack - 0.4], FLOOR, 2.4)

  // upper storey & flanking white side walls supporting the overhanging mono-pitch roof
  prism(solid, [[64.2, 6.5], [zBack, 6.5], [zBack, yRoofB], [64.2, roofAt(64.2)]], -bX, bX, C.white)
  const cheek: [number, number][] = [[zFront, 6.5], [64.4, 6.5], [64.4, roofAt(64.4)], [zFront, yRoofF]]
  prism(solid, cheek, -bX, -bX + 0.48, C.white)
  prism(solid, cheek, bX - 0.48, bX, C.white)
  block(solid, -bX, bX, 6.45, 7.55, zFront - 0.05, zFront + 0.35, C.white)

  // dark glass facade facing the pitch: dark interior backer + soft warm bays + semi-transparent glass + mullions
  const [gx, gy0, gy1] = [6.35, 6.8, 11.45]
  solid.quad(v(gx, gy0, 64.18), v(-gx, gy0, 64.18), v(-gx, gy1, 64.18), v(gx, gy1, 64.18), C.darkVoid)
  for (const [wx0, wx1] of [[-4.4, -2.0], [-0.9, 1.4], [2.4, 4.7]]) {
    warm.quad(v(wx1, 7.6, 64.16), v(wx0, 7.6, 64.16), v(wx0, 10.6, 64.16), v(wx1, 10.6, 64.16), C.warmDim)
  }
  glass.quad(v(gx, gy0, 64.13), v(-gx, gy0, 64.13), v(-gx, gy1, 64.13), v(gx, gy1, 64.13))
  for (let mx = -gx; mx <= gx + 0.01; mx += (gx * 2) / 8) {
    block(solid, mx - 0.045, mx + 0.045, gy0, gy1, 64.06, 64.16, C.charcoal)
  }
  for (const my of [gy0, 8.35, 9.9, gy1]) {
    block(solid, -gx, gx, my - 0.045, my + 0.045, 64.06, 64.16, C.charcoal)
  }

  // crisp overhanging white mono-pitch roof slab (|x| < 7.45, z 60.8..80.5)
  const [rFront, rBack] = [60.8, 80.5]
  prism(solid, [[rFront, roofAt(rFront) - 0.05], [rBack, roofAt(rBack) - 0.05], [rBack, roofAt(rBack) + 0.38], [rFront, roofAt(rFront) + 0.38]], -7.45, 7.45, C.white)

  // dark recessed windows on the side & rear white walls
  const darkWinX = (sx: number, sign: 1 | -1, wy0: number, wy1: number, wz0: number, wz1: number) => {
    const [b, f] = [sx + sign * 0.015, sx + sign * 0.03]
    if (sign < 0) {
      solid.quad(v(b, wy0, wz0), v(b, wy0, wz1), v(b, wy1, wz1), v(b, wy1, wz0), C.darkVoid)
      glass.quad(v(f, wy0, wz0), v(f, wy0, wz1), v(f, wy1, wz1), v(f, wy1, wz0))
    } else {
      solid.quad(v(b, wy0, wz1), v(b, wy0, wz0), v(b, wy1, wz0), v(b, wy1, wz1), C.darkVoid)
      glass.quad(v(f, wy0, wz1), v(f, wy0, wz0), v(f, wy1, wz0), v(f, wy1, wz1))
    }
  }
  const darkWinZ = (sz: number, sign: 1 | -1, wx0: number, wx1: number, wy0: number, wy1: number) => {
    const [b, f] = [sz + sign * 0.015, sz + sign * 0.03]
    if (sign > 0) {
      solid.quad(v(wx0, wy0, b), v(wx1, wy0, b), v(wx1, wy1, b), v(wx0, wy1, b), C.darkVoid)
      glass.quad(v(wx0, wy0, f), v(wx1, wy0, f), v(wx1, wy1, f), v(wx0, wy1, f))
    } else {
      solid.quad(v(wx1, wy0, b), v(wx0, wy0, b), v(wx0, wy1, b), v(wx1, wy1, b), C.darkVoid)
      glass.quad(v(wx1, wy0, f), v(wx0, wy0, f), v(wx0, wy1, f), v(wx1, wy1, f))
    }
  }
  for (const [sx, sign] of [[-bX, -1], [bX, 1]] as const) {
    for (const [wz0, wz1] of [[68.5, 71.2], [72.6, 75.3], [76.5, 78.8]]) {
      for (const [wy0, wy1] of [[7.5, 9.2], [2.6, 4.4]]) {
        if (sx < 0 && wy0 < 5 && wz1 > 73) continue
        darkWinX(sx, sign, wy0, wy1, wz0, wz1)
      }
    }
  }
  for (const [wx0, wx1] of [[-5.2, -2.4], [-1.3, 1.3], [2.4, 5.2]]) darkWinZ(zBack, 1, wx0, wx1, 7.4, 9.2)

  // 6. lower south wing: x from -14 to -7, z from 73 to 80
  const yWing = 8.4
  block(solid, -14.0, -bX + 0.04, FLOOR, yWing, 73.0, zBack, C.white)
  block(solid, -14.18, -bX + 0.04, yWing - 0.1, yWing + 0.22, 72.85, zBack + 0.18, C.roofEdge)
  for (const [wx0, wx1] of [[-12.8, -10.8], [-9.8, -7.9]]) {
    darkWinZ(zBack, 1, wx0, wx1, 5.6, 7.2)
    darkWinZ(73.0, -1, wx0, wx1, 5.6, 7.2)
  }
}
