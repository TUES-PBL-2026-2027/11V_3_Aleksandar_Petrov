import { EXITS, MAIN_END, RING, ROOF } from '../demo/ivaylo'
import { A, C, END, GAP, type Piles, ROOM, S, at, box, card, prism, rad, sAt, soffit, stations, upper } from './ivayloMainKit'
import { UV } from './ivayloMainTex'
import { rowHeight } from '../stadium/geometry'

const [FRONT, BACK] = ROOF.d
const SHELL = 0.35
const FLAT = ROOF.under[1] + 0.05
const EDGE = S(ROOF.end[0])
/** the back of the canopy runs a little further round than its front edge */
const sEnd = (d: number) => S(ROOF.end[0] + (ROOF.end[1] - ROOF.end[0]) * (d - FRONT) / (ROOF.back - FRONT))
const fit = (s: number, d: number) => Math.abs(s) > EDGE - 0.01 ? Math.sign(s) * sEnd(d) : s

function canopy({ solid, shell }: Piles) {
  const along = stations(-EDGE, EDGE)
  const depths = Array.from({ length: 11 }, (_, i) => FRONT + (BACK - FRONT) * i / 10)
  for (let i = 1; i < along.length; i++) {
    const [a, b] = [along[i - 1], along[i]]
    const sheet = (pile: typeof solid, d0: number, d1: number, y0: number, y1: number, colour?: string) => {
      const uv = colour ? undefined : [[a / 24, d0 / 16], [b / 24, d0 / 16], [b / 24, d1 / 16], [a / 24, d1 / 16]] as [number, number][]
      pile.quad(at(fit(a, d0), d0, y0), at(fit(b, d0), d0, y0), at(fit(b, d1), d1, y1), at(fit(a, d1), d1, y1), colour, uv)
    }
    for (let k = 1; k < depths.length; k++) {
      const [d0, d1] = [depths[k - 1], depths[k]]
      sheet(shell, d0, d1, soffit(d0), soffit(d1))
      sheet(solid, d0, d1, soffit(d0) + SHELL, soffit(d1) + SHELL, C.felt)
    }
    sheet(solid, FRONT, FRONT, soffit(FRONT), soffit(FRONT) + SHELL, C.white)
    sheet(solid, BACK, BACK, soffit(BACK), soffit(BACK) + SHELL, C.roof)
    sheet(solid, BACK, ROOF.back, FLAT, FLAT, C.roof)
    sheet(solid, ROOF.back, ROOF.back, FLAT - 0.4, FLAT, C.white)
  }
  // ribs on the felt
  for (let m = -30 * 3.07; m <= 30 * 3.07; m += 3.07) {
    const s = sAt(m, 18)
    if (Math.abs(s) > EDGE - 0.2) continue
    const top = depths.map((d): [number, number] => [d, soffit(d) + SHELL + 0.32])
    prism(solid, s - 0.09, s + 0.09, [...top, ...depths.map((d): [number, number] => [d, soffit(d) + SHELL - 0.03]).reverse()], C.rib)
  }
  // expansion joints; the one by the middle is out of line
  for (const m of [-75, -55, -35, -15, 5, 25, 45, 65, 85]) {
    for (let k = 1; k < depths.length; k++) {
      const [d0, d1] = [depths[k - 1], depths[k]]
      const skew = (d: number) => m === 5 ? 0.6 - 1.2 * (d - FRONT) / (BACK - FRONT) : 0
      const s = (d: number, w: number) => sAt(m, d) + skew(d) + w
      if (Math.abs(sAt(m, FRONT)) > EDGE - 1) continue
      shell.quad(at(s(d0, -0.07), d0, soffit(d0) - 0.02), at(s(d0, 0.07), d0, soffit(d0) - 0.02),
        at(s(d1, 0.07), d1, soffit(d1) - 0.02), at(s(d1, -0.07), d1, soffit(d1) - 0.02), undefined, [[0, 0], [0, 0], [0, 0], [0, 0]])
      solid.beam(at(s(d0, 0), d0, soffit(d0) - 0.035), at(s(d1, 0), d1, soffit(d1) - 0.035), 0.07, 0.02, C.joint)
    }
  }
  // lamps on short arms under the front edge
  for (let m = -81; m <= 81; m += 9) {
    const s = sAt(m, FRONT)
    if (Math.abs(s) > EDGE - 1) continue
    solid.beam(at(s, FRONT + 0.3, soffit(FRONT)), at(s, FRONT - 0.15, soffit(FRONT) - 0.45), 0.07, 0.07, C.lamp)
    box(solid, s - 0.2, s + 0.2, FRONT - 0.35, FRONT - 0.05, soffit(FRONT) - 0.68, soffit(FRONT) - 0.42, C.lamp)
  }
  // the grey wedges that close both ends
  for (const side of [-1, 1]) {
    const [s0, s1] = [side * END, side * (END + 0.35)].sort((p, q) => p - q)
    const top = [16, 19, 22.5, BACK].map((d): [number, number] => [d, soffit(d) + 0.1])
    prism(solid, s0, s1, [...top, [ROOF.back, FLAT - 0.05], [ROOF.back, 0], [ROOM, 0], [ROOM, rowHeight(upper, 14)], [16, rowHeight(upper, 5)]], C.wall)
  }
}

/** one long row of window bays: white frames standing forward in turn with set-back glass over purple */
function rooms({ solid, glass }: Piles) {
  const top = soffit(ROOM) + 0.08
  box(solid, -END, END, ROOM, ROOM + 0.3, rowHeight(upper, 13), top, C.wall)
  box(solid, -END, END, GAP[0] - 0.05, GAP[1] + 0.05, 5.6, 5.79, C.concrete)
  const BAY = 2.65
  for (let k = -31; k <= 31; k++) {
    const m = k * BAY
    const s = sAt(m, ROOM)
    if (Math.abs(s) > END - 0.6) continue
    const span = (w: number) => [sAt(m - w / 2, ROOM), sAt(m + w / 2, ROOM)] as const
    if (k % 2 === 0) {
      box(solid, ...span(2.62), ROOM - 0.16, ROOM + 0.05, 12.62, top - 0.04, C.white)
      box(glass, ...span(2.05), ROOM - 0.19, ROOM - 0.15, 13.45, top - 0.35, C.glass)
      for (const x of [-0.34, 0.34]) box(solid, sAt(m + x - 0.04, ROOM), sAt(m + x + 0.04, ROOM), ROOM - 0.22, ROOM - 0.18, 13.45, top - 0.35, C.white)
    } else {
      box(glass, ...span(2.6), ROOM - 0.04, ROOM + 0.02, 13.42, top - 0.2, C.glass)
      box(solid, ...span(2.62), ROOM - 0.06, ROOM + 0.03, 12.62, 13.42, C.deep)
      box(solid, ...span(0.08), ROOM - 0.08, ROOM - 0.03, 13.42, top - 0.2, C.steel)
    }
  }
}

const RE = ROOF.back + RING
const WALL_END = S(ROOF.end[1])
const street = (x: number) => 10 - 2 * Math.min(1, Math.max(0, (x + 80) / 155))

/** the back of the rooms seen from the street, the walk and the street itself */
function outside({ rear: solid, solid: ground, signs }: Piles) {
  const D = ROOF.back
  box(solid, -WALL_END, WALL_END, D - 0.3, D, 0, FLAT - 0.02, C.plaster)
  const doors = [0, ...[S(EXITS.outer) - 3, S((EXITS.ends + MAIN_END) / 2)].flatMap((s) => [-s, s])]
  for (let m = -40 * 3; m <= 40 * 3; m += 3) {
    const s = sAt(m, D)
    if (Math.abs(s) > WALL_END - 1 || doors.some((q) => Math.abs(q - s) < 2.5)) continue
    const y = street(at(s, D, 0).x)
    box(solid, sAt(m - 0.8, D), sAt(m + 0.8, D), D - 0.02, D + 0.05, y + 2.3, y + 3.7, C.pane)
    box(solid, sAt(m - 0.95, D), sAt(m + 0.95, D), D, D + 0.14, y + 2.15, y + 2.3, C.white)
  }
  for (const s of doors) {
    const y = street(at(s, D, 0).x)
    const half = sAt(A + 1.2, D) - A
    box(solid, s - half, s + half, D - 0.02, D + 0.08, y - 0.1, y + 2.5, C.pane)
    box(solid, s - half - 0.2, s + half + 0.2, D, D + 0.9, y + 2.55, y + 2.72, C.white)
  }
  card(signs, 0, D + 0.04, street(0) + 2.85, street(0) + 3.95, 4, UV.entry, true)

  const edge = RE * Math.sin(rad(ROOF.end[1])) + A
  const wallZ = (x: number) => {
    const dx = Math.min(edge, Math.abs(x)) - A
    return ivayloZ - Math.sqrt(RE ** 2 - Math.max(0, dx) ** 2)
  }
  const xs = [-86, ...Array.from({ length: 29 }, (_, i) => -84 + i * 6), 82]
  for (const [a, b] of xs.slice(1).map((x, i) => [xs[i], x])) {
    const [za, zb] = [wallZ(a), wallZ(b)]
    const flat = (z0: number, z1: number, z2: number, z3: number, colour: string) =>
      solid.quad(v(a, street(a), z0), v(b, street(b), z1), v(b, street(b), z2), v(a, street(a), z3), colour)
    flat(za, zb, zb - 2, za - 2, C.paving)
    flat(za - 2, zb - 2, -100, -100, C.asphalt)
    ground.quad(v(a, street(a), -100), v(b, street(b), -100), v(b, -0.1, -124), v(a, -0.1, -124), C.grass)
    if (Math.max(Math.abs(a), Math.abs(b)) > edge) solid.quad(v(a, street(a), za), v(b, street(b), zb), v(b, -0.1, zb), v(a, -0.1, za), C.grey)
  }
  // a kerb between walk and street
  for (let x = -40; x < 40; x += 4) solid.beam(v(x, street(x) + 0.04, wallZ(x) - 2), v(x + 4, street(x + 4) + 0.04, wallZ(x + 4) - 2), 0.2, 0.14, C.pale)
}
const ivayloZ = at(0, -RING, 0).z
const v = (x: number, y: number, z: number) => at(0, 0, 0).set(x, y, z)

export function buildRoof(piles: Piles) {
  canopy(piles)
  rooms(piles)
  outside(piles)
}
