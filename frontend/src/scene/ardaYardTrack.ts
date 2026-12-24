import { band, type Path } from './band'
import {
  arcPts, flatRect, flatShape, FRONT_D, LANE_W, LANES, lineSeg, PITCH_HX,
  R_IN, R_OUT, ringPt, samplesOf, TRK_CZ, TRK_N, TRK_S, trackOvalPts,
} from './ardaYardKit'
import type { ClubBag, V } from './minyorClubKit'

const Y_LAWN = 0.001
const Y_TRACK = 0.004
const Y_STRIP = 0.007
const Y_MARK = 0.011
const Y_LINE = 0.015

/** inner contour of the bowl tucked slightly under the front wall all round */
function bowlInside(): [number, number][] {
  const d = FRONT_D + 0.35
  const pts: [number, number][] = []
  const push = (slot: 'NW' | 'NE' | 'SE' | 'SW', s0: number, s1: number) => {
    for (const s of samplesOf(slot, s0, s1, 2.4, d)) {
      const p = ringPt(slot, s, d, 0)
      pts.push([p[0], p[2]])
    }
  }
  push('NW', 0.05, 0.96)
  push('NE', 0.01, 0.99)
  push('SE', 0.04, 0.98)
  push('SW', 0.02, 0.94)
  return pts
}

/** two D-end lawn crescents beyond the Pitch.tsx rectangle (±55.5) up to the track inner kerb */
function endLawns(bag: ClubBag) {
  const addEnd = (cx: number, sign: 1 | -1) => {
    const dx = Math.abs(sign * PITCH_HX - cx)
    const a = Math.acos(dx / R_IN)
    const pts: [number, number][] = sign > 0
      ? arcPts(cx, TRK_CZ, R_IN + 0.12, -a, a, 32)
      : arcPts(cx, TRK_CZ, R_IN + 0.12, Math.PI - a, Math.PI + a, 32)
    const g = flatShape(pts, Y_LAWN, [], [164, 76])
    const uv = g.getAttribute('uv')
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + 0.5, uv.getY(i) + 0.5)
    bag.add('endLawn', g)
  }
  addEnd(TRK_N, 1)
  addEnd(TRK_S, -1)
}

/** curved artificial-grass strip between the outer lane and the front wall */
function greenStrip(bag: ClubBag, side: -1 | 1, x0: number, x1: number) {
  const n = 28
  const wallR = 60.7 + FRONT_D + 0.35
  const wallZ = (x: number) => {
    if (x < -31) return side * (-5.1 + Math.sqrt(Math.max(1, wallR * wallR - (x + 31) ** 2)))
    if (x > 31) return side * (-5.1 + Math.sqrt(Math.max(1, wallR * wallR - (x - 31) ** 2)))
    return side * (55.6 + FRONT_D + 0.35)
  }
  const trackZ = (x: number) => {
    if (x < TRK_S) return TRK_CZ + side * Math.sqrt(Math.max(1, R_OUT * R_OUT - (x - TRK_S) ** 2))
    if (x > TRK_N) return TRK_CZ + side * Math.sqrt(Math.max(1, R_OUT * R_OUT - (x - TRK_N) ** 2))
    return TRK_CZ + side * R_OUT
  }
  const outer: [number, number][] = []
  const inner: [number, number][] = []
  for (let i = 0; i <= n; i++) {
    const x = x0 + ((x1 - x0) * i) / n
    const wz = wallZ(x)
    const tz = trackZ(x)
    // taper smoothly into the wall at curved pinch ends
    let iz = tz
    if (side === -1 && x < -42 && x0 < -45) {
      const t = Math.min(1, Math.max(0, (-42 - x) / (-42 - x0)))
      iz = tz + (wz - tz) * t * t
    } else if (side === -1 && x > 43 && x1 > 50) {
      const t = Math.min(1, Math.max(0, (x - 43) / (x1 - 43)))
      iz = tz + (wz - tz) * t * t
    } else if (side === 1 && x < -40) {
      const t = Math.min(1, Math.max(0, (-40 - x) / (-40 - x0)))
      iz = tz + (wz - tz) * t * t
    } else if (side === 1 && x > 43) {
      const t = Math.min(1, Math.max(0, (x - 43) / (x1 - 43)))
      iz = tz + (wz - tz) * t * t
    }
    outer.push([x, wz])
    inner.push([x, iz])
  }
  const poly = side < 0 ? [...outer, ...inner.reverse()] : [...inner, ...outer.reverse()]
  bag.add('greenStrip', flatShape(poly, Y_STRIP, [], [42, 24]))
}

/** low sunken team shelter on the west track: white concrete pit rim, clear curved canopy, 14 white seats */
function shelter(bag: ClubBag, x0: number, x1: number, seats: number) {
  const [zb, zf] = [-49.25, -47.75]
  const [px0, px1] = [x0 - 0.55, x1 + 0.55]
  // sunken white concrete frame around the pit (as seen in p/n1-3.jpg)
  bag.box('pitWhite', [(px0 + px1) / 2, 0.04, zb - 0.14], px1 - px0 + 0.28, 0.08, 0.24)
  bag.box('pitWhite', [(px0 + px1) / 2, 0.04, zf + 0.14], px1 - px0 + 0.28, 0.08, 0.24)
  bag.box('pitWhite', [px0 - 0.06, 0.04, (zb + zf) / 2], 0.24, 0.08, zf - zb + 0.36)
  bag.box('pitWhite', [px1 + 0.06, 0.04, (zb + zf) / 2], 0.24, 0.08, zf - zb + 0.36)
  flatRect(bag, 'pitDark', px0 + 0.06, zb - 0.02, px1 - 0.06, zf + 0.02, Y_MARK)

  // low curved clear polycarbonate canopy (max y = 1.56 so row 1 view is never blocked)
  const curve: [number, number][] = [
    [zb, 0.02], [zb, 0.92], [zb + 0.18, 1.28], [zb + 0.52, 1.5], [zb + 0.96, 1.56], [zf - 0.06, 1.48],
  ]
  for (let i = 1; i < curve.length; i++) {
    const [pz, py] = curve[i - 1]
    const [z, y] = curve[i]
    bag.quad('clear', [x0, py, pz], [x1, py, pz], [x1, y, z], [x0, y, z])
  }
  // slender light-silver aluminium frame ribs + horizontal purlins
  const ribs = 7
  for (let k = 0; k <= ribs; k++) {
    const x = x0 + ((x1 - x0) * k) / ribs
    for (let i = 1; i < curve.length; i++) {
      bag.beam('lightSteel', [x, curve[i - 1][1], curve[i - 1][0]], [x, curve[i][1], curve[i][0]], 0.042)
    }
  }
  for (const idx of [1, 3, 5]) {
    const [z, y] = curve[idx]
    bag.beam('lightSteel', [x0, y, z], [x1, y, z], 0.038)
  }
  for (const x of [x0, x1]) {
    const hub: V = [x, 0.04, zb + 0.02]
    const loop: V[] = [...curve.slice(1).map(([z, y]): V => [x, y, z]), [x, 0.04, zf - 0.06]]
    for (let i = 1; i < loop.length; i++) bag.quad('clear', hub, loop[i - 1], loop[i], hub)
  }

  // 14 white moulded seats slightly sunk on a light bench rail
  bag.box('lightSteel', [(x0 + x1) / 2, 0.14, zb + 0.42], x1 - x0 - 0.3, 0.14, 0.08)
  const pad = 0.42
  for (let i = 0; i < seats; i++) {
    const sx = x0 + pad + ((x1 - x0 - 2 * pad) * i) / (seats - 1)
    bag.box('seatWhite', [sx, 0.28, zb + 0.46], 0.44, 0.07, 0.42)
    bag.box('seatWhite', [sx, 0.62, zb + 0.24], 0.42, 0.62, 0.08)
  }

  // white painted technical area in front of each shelter down to the track inner kerb (satellite)
  const [tx0, tx1, tz0, tz1] = [x0 - 0.4, x1 + 0.4, zf + 0.35, -37.2]
  lineSeg(bag, 'techLine', tx0, tz0, tx0, tz1, 0.075, Y_LINE)
  lineSeg(bag, 'techLine', tx1, tz0, tx1, tz1, 0.075, Y_LINE)
  lineSeg(bag, 'techLine', tx0, tz1, tx1, tz1, 0.075, Y_LINE)
  lineSeg(bag, 'techLine', tx0, tz0, tx1, tz0, 0.075, Y_LINE)
}

/** a few loose white plastic chairs along the front wall beside the tunnel (p/n1-3.jpg) */
function looseChairs(bag: ClubBag) {
  const xs = [-11.4, -10.5, -9.6, -8.7, 7.8, 8.65, 9.5, 10.35, 11.2, 12.05, 12.9]
  for (const x of xs) {
    bag.box('seatWhite', [x, 0.42, -52.55], 0.44, 0.06, 0.42)
    bag.box('seatWhite', [x, 0.72, -52.76], 0.42, 0.56, 0.06)
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) {
      bag.box('seatWhite', [x + dx, 0.21, -52.55 + dz], 0.04, 0.42, 0.04)
    }
  }
}

export function buildTrack(bag: ClubBag) {
  endLawns(bag)

  // black-blue rubber track covering the whole ring from inner kerb to front wall
  const innerHole = trackOvalPts(R_IN, 56).slice(0, -1)
  bag.add('track', flatShape(bowlInside(), Y_TRACK, [innerHole], [1, 1]))

  // crisp white inner kerb + 8 very faint white lane lines
  bag.add('kerb', band([-1, 1].map((side) => ({
    paths: [trackOvalPts(R_IN + side * 0.075, 56) as Path],
    y: Y_LINE,
  }))))
  bag.add('laneLine', band([-1, 1].map((side) => ({
    paths: Array.from({ length: LANES }, (_, i) => trackOvalPts(R_IN + (i + 1) * LANE_W + side * 0.024, 56) as Path),
    y: Y_LINE,
  }))))

  // brighter artificial-grass strips between the outer lane and the front walls
  greenStrip(bag, -1, -51, -18)
  greenStrip(bag, -1, 28.2, 62)
  greenStrip(bag, 1, -49, 58)

  // east long jump: blue run-up x -14..25 at z 49.5, sand pit x -24..-14
  flatRect(bag, 'jumpBlue', -14, 48.85, 25, 50.15, Y_MARK)
  lineSeg(bag, 'kerb', -14, 48.85, 25, 48.85, 0.06, Y_LINE)
  lineSeg(bag, 'kerb', -14, 50.15, 25, 50.15, 0.06, Y_LINE)
  flatRect(bag, 'kerb', -13.15, 48.92, -12.85, 50.08, Y_LINE)
  flatRect(bag, 'kerb', -24.2, 47.7, -13.8, 51.3, Y_MARK)
  flatRect(bag, 'sand', -24, 47.9, -14, 51.1, Y_LINE - 0.002)

  // two team shelters + technical areas + loose white chairs beside the tunnel
  shelter(bag, -15, -1.5, 14)
  shelter(bag, 5.5, 19.5, 14)
  looseChairs(bag)
}
