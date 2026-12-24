import { MAIN_STAIRS, PIT_ROWS, TIERS, TUNNEL } from '../demo/beroe'
import { rowDepth, rowHeight } from '../stadium/geometry'
import { atlasCard, block, C, type MainPiles, northZ, prism, STAND_Z, v } from './beroeMainKit'

/** arched tunnel profile: straight lower sides, curved top */
function archProfile(halfW: number, straightH: number, crownH: number, segs = 10): [number, number][] {
  const pts: [number, number][] = [[-halfW, 0]]
  const archH = crownH - straightH
  for (let i = 0; i <= segs; i++) {
    const a = Math.PI - (Math.PI * i) / segs
    pts.push([Math.cos(a) * halfW, straightH + Math.sin(a) * archH])
  }
  pts.push([halfW, 0])
  return pts
}

/** item 8: halfway tunnel cut in A-4, round green arched tunnel, green track walk, press pits */
function buildHalfway({ wall, solid, signs, shelter }: MainPiles) {
  const tx0 = TUNNEL.x - TUNNEL.half // -3.8
  const tx1 = TUNNEL.x + TUNNEL.half // 0.0
  const pitBackZ = northZ(PIT_ROWS * TIERS.ring.rowDepth) // -59.7
  const cutBackZ = northZ(rowDepth(TIERS.ring, PIT_ROWS + TUNNEL.rows)) // -65.72
  const frontZ = STAND_Z.frontWall // -52.4
  const pitWallH = rowHeight(TIERS.ring, PIT_ROWS) // 3.3
  const cutBackH = rowHeight(TIERS.ring, PIT_ROWS + TUNNEL.rows) // 5.82

  // sloping floor of tunnel passage from track level (y=0.04 at frontZ) up to y=0.55 at cutBackZ
  solid.quad(v(tx0, 0.04, frontZ), v(tx1, 0.04, frontZ), v(tx1, 0.55, cutBackZ), v(tx0, 0.55, cutBackZ), '#325a43')
  // green walk carpet extending forward from tunnel onto track edge
  solid.quad(v(tx0 + 0.15, 0.045, -46.5), v(tx1 - 0.15, 0.045, -46.5), v(tx1 - 0.15, 0.045, frontZ), v(tx0 + 0.15, 0.045, frontZ), C.green)

  // concrete side cheek walls along tunnel cut (from pitBackZ back to cutBackZ) + rails
  const cheekOutline: [number, number][] = [
    [pitBackZ, 0], [cutBackZ, 0], [cutBackZ, cutBackH + 0.3], [pitBackZ, pitWallH + 0.3],
  ]
  prism(wall, cheekOutline, tx0 - 0.24, tx0, C.concrete)
  prism(wall, cheekOutline, tx1, tx1 + 0.24, C.concrete)
  for (const rx of [tx0 - 0.12, tx1 + 0.12]) {
    solid.beam(v(rx, pitWallH + 1.15, pitBackZ), v(rx, cutBackH + 1.15, cutBackZ), 0.045, 0.045, C.offWhite)
    for (let k = 0; k <= 4; k++) {
      const t = k / 4
      const z = pitBackZ + (cutBackZ - pitBackZ) * t
      const y = pitWallH + (cutBackH - pitWallH) * t + 0.25
      solid.beam(v(rx, y, z), v(rx, y + 0.9, z), 0.04, 0.04, C.offWhite)
    }
  }
  solid.beam(v(tx0 - 0.12, cutBackH + 1.15, cutBackZ), v(tx1 + 0.12, cutBackH + 1.15, cutBackZ), 0.045, 0.045, C.offWhite)

  // back wall of tunnel cut: dark recessed doorway + green/white club board above
  block(wall, tx0, tx1, 0, cutBackH, cutBackZ - 0.35, cutBackZ, C.concreteDark)
  block(solid, tx0 + 0.45, tx1 - 0.45, 0.55, 3.05, cutBackZ - 0.08, cutBackZ + 0.08, '#101316')
  atlasCard(signs, v(tx0 + 0.12, 3.25, cutBackZ + 0.06), v(tx1 - 0.12, 3.25, cutBackZ + 0.06), 1.8, 7, 0.36, 0.64)

  // round arched green tunnel at front wall (3.4 m wide, 2.6 m high, 5 m long: z = -50.5..-55.5)
  const arch = archProfile(1.7, 1.1, 2.6, 10)
  const [tz0, tz1] = [-55.5, -50.5]
  for (let i = 0; i < arch.length - 1; i++) {
    const [ax, ay] = arch[i]
    const [bx, by] = arch[i + 1]
    shelter.quad(v(TUNNEL.x + ax, ay, tz0), v(TUNNEL.x + bx, by, tz0), v(TUNNEL.x + bx, by, tz1), v(TUNNEL.x + ax, ay, tz1))
  }
  for (let k = 0; k <= 5; k++) {
    const z = tz0 + (tz1 - tz0) * k / 5
    const front = k === 5
    const col = front ? C.white : C.darkGreen
    const thick = front ? 0.12 : 0.055
    for (let i = 0; i < arch.length - 1; i++) {
      const [ax, ay] = arch[i]
      const [bx, by] = arch[i + 1]
      solid.beam(v(TUNNEL.x + ax, ay, z), v(TUNNEL.x + bx, by, z), thick, thick, col)
    }
  }

  // press pits left (-18.2..-3.8) and right (0.0..13.6) of the tunnel
  const pits: [number, number, number][] = [[MAIN_STAIRS[2], tx0, 5], [tx1, MAIN_STAIRS[5], 6]]
  for (const [px0, px1, row] of pits) {
    block(wall, px0, px1, 0, 1.2, pitBackZ, frontZ, C.concrete)
    block(wall, px0, px1, 1.2, 1.5, frontZ - 0.28, frontZ, C.concrete)
    block(wall, px0 - 0.2, px0, 0, pitWallH, pitBackZ, frontZ, C.concrete)
    block(wall, px1, px1 + 0.2, 0, pitWallH, pitBackZ, frontZ, C.concrete)

    // low roofed press desk row under weathered white tarp (y = 2.86 -> 2.46 so no seat loses pitch)
    const canopyFrontZ = pitBackZ + 3.2
    solid.quad(v(px0 + 0.15, 2.48, canopyFrontZ), v(px1 - 0.15, 2.48, canopyFrontZ), v(px1 - 0.15, 2.86, pitBackZ + 0.04), v(px0 + 0.15, 2.86, pitBackZ + 0.04), '#cfd3ce')
    block(solid, px0 + 0.15, px1 - 0.15, 2.12, 2.52, canopyFrontZ - 0.06, canopyFrontZ + 0.02, '#cfd3ce')
    atlasCard(signs, v(px0 + 0.2, 2.14, canopyFrontZ + 0.04), v(px1 - 0.2, 2.14, canopyFrontZ + 0.04), 0.36, row)
    const postCount = 5
    for (let i = 0; i <= postCount; i++) {
      const x = px0 + 0.25 + (px1 - px0 - 0.5) * i / postCount
      solid.beam(v(x, 1.2, canopyFrontZ - 0.1), v(x, 2.46, canopyFrontZ - 0.1), 0.055, 0.055, C.steel)
    }
    block(solid, px0 + 0.35, px1 - 0.35, 1.85, 1.93, pitBackZ + 1.0, canopyFrontZ - 0.3, C.offWhite)
    block(solid, px0 + 0.35, px1 - 0.35, 1.2, 1.85, canopyFrontZ - 0.38, canopyFrontZ - 0.3, C.charcoal)
  }
}

/** item 9: curved green team shelters + short shelters + fourth official shelter at z ≈ -50.5 */
function buildShelters({ solid, shelter }: MainPiles) {
  const list: { cx: number; len: number; official?: boolean }[] = [
    { cx: -31, len: 4.5 },
    { cx: -20, len: 13 },
    { cx: -7, len: 4.5 },
    { cx: 2.5, len: 3.2, official: true },
    { cx: 13, len: 13 },
  ]
  const zBack = -51.45
  const depth = 1.9
  const zFront = zBack + depth // -49.55
  const h = 2.18 // <= 2.3 m

  const curve: [number, number][] = [
    [zBack, 0.08],
    [zBack, 1.25],
    [zBack + 0.18, 1.72],
    [zBack + 0.55, 2.04],
    [zBack + 1.05, h],
    [zBack + 1.55, 2.13],
    [zFront, 1.96],
  ]

  for (const { cx, len, official } of list) {
    const [x0, x1] = [cx - len / 2, cx + len / 2]
    block(solid, x0, x1, 0, 0.08, zBack, zFront, C.charcoal)

    // translucent green curved roof/back sheet & side cheeks
    for (let i = 0; i < curve.length - 1; i++) {
      const [za, ya] = curve[i]
      const [zb, yb] = curve[i + 1]
      shelter.quad(v(x0, ya, za), v(x1, ya, za), v(x1, yb, zb), v(x0, yb, zb))
    }
    for (const sx of [x0, x1]) {
      for (let i = 1; i < curve.length - 1; i++) {
        const [za, ya] = curve[i]
        const [zb, yb] = curve[i + 1]
        shelter.quad(v(sx, 0.08, za), v(sx, 0.08, zb), v(sx, yb, zb), v(sx, ya, za))
      }
    }

    const ribs = Math.max(2, Math.round(len / 2.2))
    for (let k = 0; k <= ribs; k++) {
      const rx = x0 + (len * k) / ribs
      for (let i = 0; i < curve.length - 1; i++) {
        solid.beam(v(rx, curve[i][1], curve[i][0]), v(rx, curve[i + 1][1], curve[i + 1][0]), 0.055, 0.055, C.darkGreen)
      }
    }
    for (const idx of [1, 3, 6]) {
      solid.beam(v(x0, curve[idx][1], curve[idx][0]), v(x1, curve[idx][1], curve[idx][0]), 0.048, 0.048, C.darkGreen)
    }

    // grey-green seats inside each shelter (plus small desk for fourth official)
    const seats = Math.max(2, Math.floor((len - 0.5) / 0.62))
    for (let s = 0; s < seats; s++) {
      const sx = cx + (s - (seats - 1) / 2) * 0.6
      block(solid, sx - 0.22, sx + 0.22, 0.44, 0.5, zBack + 0.35, zBack + 0.78, C.seatGrey)
      block(solid, sx - 0.22, sx + 0.22, 0.48, 0.96, zBack + 0.28, zBack + 0.36, C.seatGrey)
      block(solid, sx - 0.05, sx + 0.05, 0.08, 0.44, zBack + 0.48, zBack + 0.58, C.charcoal)
    }
    if (official) {
      block(solid, cx - 0.75, cx + 0.75, 0.74, 0.8, zFront - 0.62, zFront - 0.14, C.offWhite)
      for (const lx of [-0.65, 0.65]) solid.beam(v(cx + lx, 0.08, zFront - 0.38), v(cx + lx, 0.74, zFront - 0.38), 0.05, 0.05, C.charcoal)
    }
  }
}

export function buildField(p: MainPiles) {
  buildHalfway(p)
  buildShelters(p)
}
