import { NORTH_X, SOUTH_X, TIERS, TUNNEL_ROWS } from '../demo/lazur'
import { rowDepth, rowHeight, tierBack, tierFront, tierTop } from '../stadium/geometry'
import type { TierProfile } from '../stadium/types'
import { block, BLUE, card, CELLS, CREAM, GROUND, Pile, prism, SIGN, sideOutline, STEEL, v, WHITE, zAt } from './lazurRoofsKit'

const { main, middle, far } = TIERS
const PARAPET = '#8797a6'
const TUNNEL = { x: [-5.2, 5.4], mouth: zAt(-1, rowDepth(main, TUNNEL_ROWS)) }
const north = { side: -1, x: [NORTH_X[0], NORTH_X[NORTH_X.length - 1]], wall: -66.5 }
const south = { side: 1, x: [SOUTH_X[SOUTH_X.length - 1], SOUTH_X[0]], wall: 64.8 }

export interface StandParts { wall: Pile; solid: Pile; glass: Pile; warm: Pile; fence: Pile; signs: Pile }

/** the low wall below the seats' own front wall, the white railing on it and the club's panels before it */
function front({ wall, solid, fence, signs }: StandParts, side: number, tier: TierProfile, x0: number, x1: number) {
  const d = tierFront(tier)
  const z = zAt(side, d)
  block(wall, x0, x1, GROUND, tier.h0 - tier.fascia, zAt(side, d + 0.02), zAt(side, d + 0.32))
  const rz = zAt(side, d + 0.14)
  const [y0, y1] = [tier.h0, tier.h0 + 1.1]
  fence.quad(v(x0, y0, rz), v(x1, y0, rz), v(x1, y1, rz), v(x0, y1, rz), undefined, [[x0, 0], [x1, 0], [x1, 1.6], [x0, 1.6]])
  solid.beam(v(x0, y1, rz), v(x1, y1, rz), 0.07, 0.07, WHITE)
  solid.beam(v(x0, y0 + 0.15, rz), v(x1, y0 + 0.15, rz), 0.05, 0.05, WHITE)
  const n = Math.round((x1 - x0) / 6)
  const step = (x1 - x0) / n
  const pz = z - side * 0.2
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + i * step + 0.03, x0 + (i + 1) * step - 0.03]
    const ends = side < 0 ? [a, b] : [b, a]
    card(signs, v(ends[0], tier.h0 - 1.04, pz), v(ends[1], tier.h0 - 1.04, pz), 1, i % CELLS)
  }
}

/** a closed stepped side wall at an outer end of a stand, `out` is the x direction away from the seats */
function end({ wall, solid }: StandParts, side: number, tier: TierProfile, x: number, out: number) {
  const outline = sideOutline(tier).map(([d, y]): [number, number] => [zAt(side, d), y])
  prism(wall, outline, x + out * 0.02, x + out * 0.4)
  // the slanted white parapet beside the outer stair
  const [f, b] = [zAt(side, tierFront(tier)), zAt(side, tierBack(tier))]
  prism(solid, [[f, tier.h0], [f, tier.h0 + 1], [b, tierTop(tier) + 1.1], [b, tierTop(tier)]], x + out * 0.05, x + out * 0.34, WHITE)
}

/** a slanted white cheek wall between two blocks */
function cheek({ solid }: StandParts, x: number) {
  const [f, b] = [zAt(-1, main.d0), zAt(-1, tierBack(main))]
  prism(solid, [[f, main.h0], [f, main.h0 + 0.5], [b, tierTop(main) + 0.8], [b, tierTop(main)]], x - 0.1, x + 0.1, WHITE)
}

function column({ wall }: StandParts, x: number, foot: [number, number], head: [number, number]) {
  const [fz, fy] = foot
  const [hz, hy] = head
  prism(wall, [[fz - 0.45, fy], [fz + 0.45, fy], [hz + 0.85, hy], [hz - 0.85, hy]], x - 0.22, x + 0.22)
}

/** windows and doors on the outer face of a back wall, which looks towards `side` */
function openings({ solid, glass }: StandParts, side: number, z: number, x0: number, x1: number, levels: number[]) {
  const face = z + side * 0.3
  for (let x = x0 + 4; x < x1 - 2; x += 4) {
    const door = Math.round(x / 4) % 4 === 0
    for (const [i, y] of levels.entries()) {
      const [low, high] = i === 0 && door ? [GROUND, 2.2] : [y, y + 1.3]
      block(solid, x - 0.95, x + 0.95, low, high + 0.1, face, face + side * 0.04, WHITE)
      block(glass, x - 0.82, x + 0.82, low, high, face + side * 0.04, face + side * 0.07)
    }
  }
}

function northRear(p: StandParts) {
  const { wall, solid, glass, warm } = p
  const [x0, x1] = north.x
  const spans: [number, number, TierProfile][] = [[x0, -22.4, main], [-22.4, -5.8, middle], [-5.8, 6.6, middle], [6.6, 23.4, middle], [23.4, x1, main]]
  for (const [a, b, tier] of spans) {
    const back = tierBack(tier)
    const top = tierTop(tier)
    const z = zAt(-1, back)
    // the grey-blue parapet, the gallery floor behind it
    block(solid, a, b, top - 0.4, top + 1.15, z - 0.04, zAt(-1, back + 0.2), PARAPET)
    block(solid, a, b, top + 1.15, top + 1.24, z + 0.02, zAt(-1, back + 0.24), WHITE)
    block(wall, a, b, top - 0.5, top - 0.1, z - 0.04, north.wall + 0.3)
    // dark glazing with its frames, and the cream band under the roof
    const gz = -62
    block(glass, a, b, top - 0.1, 11.2, gz - 0.2, gz)
    block(solid, a, b, 11.2, 13, gz - 0.2, gz + 0.04, '#cfc9ba')
    for (let x = a + 1; x < b; x += 2.2) block(solid, x - 0.04, x + 0.04, top - 0.1, 11.2, gz, gz + 0.06, '#6d7880')
    block(solid, a, b, top + 2.35, top + 2.5, gz, gz + 0.09, '#6d7880')
  }
  // grey boxes of the gallery, and the commentary and guest boxes in the middle, some lit
  for (let x = x0 + 5; x < x1 - 5; x += 8.07) {
    if (x > -26 && x < 25) continue
    block(solid, x, x + 3.2, tierTop(main) - 0.1, tierTop(main) + 2, -61.9, -60.6, '#7b838a')
  }
  const floor = tierTop(middle) + 1.45
  block(solid, -20, 21, floor - 0.25, floor, -62, -59.9, WHITE)
  block(solid, -20, 21, floor + 2.1, floor + 2.35, -62, -59.9, WHITE)
  for (let x = -20, i = 0; x < 20; x += 4.1, i++) {
    block(solid, x, x + 0.14, floor, floor + 2.1, -60.1, -59.95, WHITE)
    block(i % 3 === 1 ? warm : glass, x + 0.14, x + 4.1, floor, floor + 2.1, -61.9, -60.4)
    block(solid, x + 0.14, x + 4.1, floor, floor + 0.55, -60.4, -60.25, '#aeb4b6')
  }
  block(solid, 20.5, 20.64, floor, floor + 2.1, -60.1, -59.95, WHITE)
  for (let x = -60; x <= 60; x += 8) column(p, x, [-60.9, tierTop(Math.abs(x + 0.5) < 22 ? middle : main) - 0.5], [-57.2, 13])
  // the full height back wall and the walls closing the gallery's two ends
  block(wall, x0 - 0.4, x1 + 0.4, GROUND, 13, north.wall - 0.3, north.wall + 0.3)
  openings(p, -1, north.wall, x0, x1, [1.2, 4.8, 9.2])
  for (const [a, b] of [[x0 - 0.4, x0 - 0.02], [x1 + 0.02, x1 + 0.4]]) block(wall, a, b, GROUND, 13, north.wall + 0.3, zAt(-1, tierBack(main)))
}

function southRear(p: StandParts) {
  const { wall, solid, glass } = p
  const [x0, x1] = south.x
  const z = zAt(1, tierBack(far))
  const top = tierTop(far)
  // the low wall behind the top row, the walk, and the plastered wall below it
  block(solid, x0, x1, top - 0.4, top + 0.7, z + 0.04, z + 0.24, CREAM)
  block(wall, x0, x1, top - 0.5, top - 0.05, z + 0.04, south.wall - 0.3)
  block(wall, x0 - 0.4, x1 + 0.4, GROUND, top + 1, south.wall - 0.3, south.wall + 0.3)
  // the street face is painted dark between its piers, with a row of pale panes along the top
  const face = south.wall + 0.3
  for (let x = x0; x < x1 - 1; x += 8) {
    const to = Math.min(x + 7.5, x1)
    block(solid, x, to, GROUND, top - 1.1, face, face + 0.05, '#606267')
    for (let k = 0; k < 6; k++) block(solid, x + 0.2 + k * 1.2, Math.min(x + 1.25 + k * 1.2, to), top - 0.95, top - 0.15, face, face + 0.05, '#8f959b')
  }
  for (const [a, b] of [[x0 - 0.4, x0 - 0.02], [x1 + 0.02, x1 + 0.4]]) block(wall, a, b, GROUND, top + 1, z, south.wall - 0.3)
  block(glass, x0, x1, top - 0.05, top + 0.02, south.wall - 0.34, south.wall - 0.3)
  for (let x = -60; x <= 60; x += 8) column(p, x, [63.5, top - 0.1], [61, 10.75])
  for (let x = x0; x <= x1; x += 2) solid.beam(v(x, GROUND, 67.4), v(x, 0.6, 67.4), 0.09, 0.09, WHITE)
}

function wayOut(p: StandParts) {
  const { wall, solid, glass, signs } = p
  const [x0, x1] = TUNNEL.x
  const under = rowHeight(main, TUNNEL_ROWS) - TIERS.overTunnel.fascia
  const deep = -57.6
  const rows = sideOutline({ ...main, rows: TUNNEL_ROWS }).map(([d, y]): [number, number] => [zAt(-1, d), y])
  for (const [a, b] of [[NORTH_X[4] + 0.02, x0], [x1, NORTH_X[5] - 0.02]]) {
    prism(wall, rows, a, b)
    block(wall, a, b, GROUND, under, deep, TUNNEL.mouth)
  }
  // dark at the far end
  block(glass, x0, x1, GROUND, under, deep - 0.2, deep)
  const sz = TUNNEL.mouth + 0.2
  block(solid, x0 - 0.05, x1 + 0.05, under - 0.6, under + 0.3, sz - 0.12, sz, WHITE)
  card(signs, v(x0, under - 0.58, sz + 0.02), v(x1, under - 0.58, sz + 0.02), 0.86, SIGN)
  // the covered walk out to the red strip
  const [a, b] = [-1.3, 1.3]
  const [near, out] = [-50.5, -42]
  block(solid, a - 0.05, b + 0.05, 2.25, 2.38, near, out, WHITE)
  block(solid, a - 0.08, b + 0.08, 2.1, 2.25, out - 0.1, out + 0.02, BLUE)
  for (const x of [a, b]) {
    for (let z = near; z <= out; z += (out - near) / 4) solid.beam(v(x, 0, z), v(x, 2.25, z), 0.1, 0.1, BLUE)
    block(solid, x - 0.03, x + 0.03, 0.05, 1, near, out - 0.1, BLUE)
    block(solid, x - 0.05, x + 0.05, 1, 1.1, near, out - 0.1, WHITE)
    block(solid, x - 0.04, x + 0.04, 2.1, 2.25, near, out - 0.1, BLUE)
  }
}

export function buildStands(p: StandParts) {
  front(p, -1, main, north.x[0], NORTH_X[4])
  front(p, -1, main, NORTH_X[5], north.x[1])
  front(p, 1, far, south.x[0], south.x[1])
  end(p, -1, main, north.x[0], -1)
  end(p, -1, main, north.x[1], 1)
  end(p, 1, far, south.x[0], -1)
  end(p, 1, far, south.x[1], 1)
  cheek(p, NORTH_X[2])
  cheek(p, NORTH_X[7])
  for (const [a, b] of [[-31, -6.8], [7.6, 31.6]]) {
    const z = zAt(-1, rowDepth(main, TUNNEL_ROWS) + 0.05)
    const y = rowHeight(main, TUNNEL_ROWS - 1) + 1
    p.solid.beam(v(a, y, z), v(b, y, z), 0.08, 0.08, BLUE)
    for (let x = a; x <= b + 0.01; x += (b - a) / 10) p.solid.beam(v(x, y - 0.9, z), v(x, y, z), 0.06, 0.06, STEEL)
  }
  northRear(p)
  southRear(p)
  wayOut(p)
}
