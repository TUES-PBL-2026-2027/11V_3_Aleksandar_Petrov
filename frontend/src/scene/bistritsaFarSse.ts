import { BufferGeometry, Float32BufferAttribute, Matrix4, SphereGeometry, Vector3 } from 'three'
import { MAST_HEIGHT, MASTS } from '../demo/bistritsa'
import { MAIN_WALL_Z, SSE_WALL_X, type Bag, quadGeo, railing } from './bistritsaFarKit'

/** build a curved half-barrel polycarbonate arch geometry between two points */
function archShell(a: Vector3, b: Vector3, width: number, height: number, segs = 12) {
  const dir = b.clone().sub(a)
  const len = dir.length()
  const fwd = dir.clone().normalize()
  const right = new Vector3(0, 1, 0).cross(fwd).normalize()
  const up = new Vector3(0, 1, 0)
  const pos: number[] = []
  const uv: number[] = []
  const hw = width / 2
  const pt = (along: number, ang: number) =>
    a.clone()
      .addScaledVector(fwd, along)
      .addScaledVector(right, Math.cos(ang) * hw)
      .addScaledVector(up, Math.sin(ang) * height)

  for (let i = 0; i < segs; i++) {
    const a0 = (Math.PI * i) / segs
    const a1 = (Math.PI * (i + 1)) / segs
    const p00 = pt(0, a0).toArray()
    const p01 = pt(0, a1).toArray()
    const p10 = pt(len, a0).toArray()
    const p11 = pt(len, a1).toArray()
    pos.push(...p00, ...p10, ...p11, ...p00, ...p11, ...p01)
    uv.push(0, i / segs, len / 2, i / segs, len / 2, (i + 1) / segs, 0, i / segs, len / 2, (i + 1) / segs, 0, (i + 1) / segs)
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.computeVertexNormals()
  return g
}

/** sse (-x) hall building, annex, arched green players' tunnel, and front banner wall with gate */
export function buildSseEnd(
  bag: Bag,
  hallPitchCards: BufferGeometry[],
  hallStripeCards: BufferGeometry[],
) {
  const hx0 = -70.0
  const hx1 = -59.3
  const hz0 = 7.0
  const hz1 = 42.0
  const hh = 5.3
  const hw = hx1 - hx0
  const hl = hz1 - hz0

  // hall flat white roof slab + parapet trim
  bag.box('white', [(hx0 + hx1) / 2, hh + 0.08, (hz0 + hz1) / 2], hw + 0.16, 0.2, hl + 0.16)
  // dark interior core solid slightly inset so no light leaks through seams
  bag.box('darkSteel', [(hx0 + hx1) / 2, hh / 2, (hz0 + hz1) / 2], hw - 0.1, hh - 0.05, hl - 0.1)

  // pitch-facing wall wrapped in dark-red club banners (with 1 door and 1 green-framed opening)
  hallPitchCards.push(quadGeo([
    [hx1, 0, hz1],
    [hx1, 0, hz0],
    [hx1, hh, hz0],
    [hx1, hh, hz1],
  ], 0, 1, 0, 1))
  // 3D white frame around the green-framed opening on the pitch face
  bag.box('white', [hx1 + 0.04, 2.35, 11.4], 0.08, 1.9, 2.75)
  bag.box('greenFence', [hx1 + 0.07, 2.35, 11.4], 0.05, 1.65, 2.45)

  // back & end walls in white/mint vertical stripes
  hallStripeCards.push(
    quadGeo([[hx0, 0, hz0], [hx0, 0, hz1], [hx0, hh, hz1], [hx0, hh, hz0]], 0, hl / 7, 0, 1),
    quadGeo([[hx1, 0, hz0], [hx0, 0, hz0], [hx0, hh, hz0], [hx1, hh, hz0]], 0, hw / 7, 0, 1),
    quadGeo([[hx0, 0, hz1], [hx1, 0, hz1], [hx1, hh, hz1], [hx0, hh, hz1]], 0, hw / 7, 0, 1),
  )

  // small white annex (x -73..-59, z 42..46, h 3.6)
  bag.box('white', [-66.0, 1.8, 44.0], 14.0, 3.6, 4.0)
  bag.box('concrete', [-66.0, 3.65, 44.0], 14.16, 0.14, 4.16)

  // green translucent polycarbonate arched players' tunnel with white curved ribs (from -70,-13.8 to -59,-12)
  const tStart = new Vector3(-70.0, 0.0, -13.8)
  const tEnd = new Vector3(-58.8, 0.0, -12.0)
  bag.add('tunnelArch', archShell(tStart, tEnd, 2.4, 2.4, 14))
  // dark floor base under tunnel so it never floats
  const tMid = tStart.clone().lerp(tEnd, 0.5)
  const tLen = tStart.distanceTo(tEnd)
  const tYaw = Math.atan2(tEnd.x - tStart.x, tEnd.z - tStart.z)
  bag.box('darkSteel', [tMid.x, 0.04, tMid.z], 2.45, 0.08, tLen, tYaw)
  // white curved structural ribs + bottom rails along the tunnel arch
  const dir = tEnd.clone().sub(tStart).normalize()
  const right = new Vector3(0, 1, 0).cross(dir).normalize()
  for (const side of [-1.24, 1.24]) {
    bag.beam(
      'white',
      tStart.clone().addScaledVector(right, side).add(new Vector3(0, 0.08, 0)).toArray() as [number, number, number],
      tEnd.clone().addScaledVector(right, side).add(new Vector3(0, 0.08, 0)).toArray() as [number, number, number],
      0.08,
    )
  }
  const ribs = 8
  for (let r = 0; r <= ribs; r++) {
    const base = tStart.clone().lerp(tEnd, r / ribs)
    const segs = 10
    for (let i = 0; i < segs; i++) {
      const a0 = (Math.PI * i) / segs
      const a1 = (Math.PI * (i + 1)) / segs
      const p0 = base.clone().addScaledVector(right, Math.cos(a0) * 1.24).add(new Vector3(0, Math.sin(a0) * 2.44, 0))
      const p1 = base.clone().addScaledVector(right, Math.cos(a1) * 1.24).add(new Vector3(0, Math.sin(a1) * 2.44, 0))
      bag.beam('white', p0.toArray() as [number, number, number], p1.toArray() as [number, number, number], 0.07)
    }
  }

  // front red club banner wall at x = -58.5 between corner and hall, split at tunnel mouth (reversed z so text reads left-to-right facing +x)
  const wallX = SSE_WALL_X
  const zGap0 = -13.4
  const zGap1 = -10.6
  bag.bannerWall([[wallX, zGap0], [wallX, MAIN_WALL_Z]], 0.05, 1.9, 9)
  bag.bannerWall([[wallX, hz0], [wallX, zGap1]], 0.05, 1.9, 9)
  // white wall backing behind banners
  bag.wall('white', [[wallX - 0.08, MAIN_WALL_Z], [wallX - 0.08, zGap0]], 0.05, 1.9, 4)
  bag.wall('white', [[wallX - 0.08, zGap1], [wallX - 0.08, hz0]], 0.05, 1.9, 4)
  // steward gate frame at the tunnel mouth
  bag.box('greenFence', [wallX, 1.15, zGap0], 0.1, 2.3, 0.1)
  bag.box('greenFence', [wallX, 1.15, zGap1], 0.1, 2.3, 0.1)
  bag.beam('greenFence', [wallX, 2.28, zGap0], [wallX, 2.28, zGap1], 0.08)
  railing(bag, 'greenFence', [[wallX, 0.02, zGap0 - 2.2], [wallX, 0.02, zGap0]], 1.0, 2.2, false)
}

/** add cross-arms, railed service basket and thin rod + red aviation beacon to each shared PoleMast head */
export function buildMastHeads(bag: Bag) {
  const dx = 0.62
  const dy = 0.62
  const w = 6 * dx
  const h = 4 * dy
  const tilt = 0.3

  for (const [x, z] of MASTS) {
    const base = new Matrix4().makeRotationY(Math.atan2(-x, -z)).setPosition(x, 0, z)
    const head = base.clone().multiply(new Matrix4().makeTranslation(0, MAST_HEIGHT, 0.3)).multiply(new Matrix4().makeRotationX(tilt))
    const pt = (m: Matrix4, px: number, py: number, pz: number) =>
      new Vector3(px, py, pz).applyMatrix4(m).toArray() as [number, number, number]

    // extended horizontal cross-arms matching closeup-2023-mast-head.jpg
    for (const ry of [h / 2 - 0.28, -h / 2 + 0.34]) {
      bag.beam('steel', pt(head, -w / 2 - 0.22, ry, -0.3), pt(head, w / 2 + 0.22, ry, -0.3), 0.11, 0.13)
    }

    // wraparound railed service basket behind rows 2–3
    const by0 = MAST_HEIGHT - h / 2 - 0.44
    const by1 = by0 + 1.15
    const bw = w * 0.72
    const bz0 = -0.32
    const bz1 = -1.28
    const bCorners: [number, number, number][] = [
      pt(base, -bw / 2, by0, bz0),
      pt(base, bw / 2, by0, bz0),
      pt(base, bw / 2, by0, bz1),
      pt(base, -bw / 2, by0, bz1),
    ]
    const tCorners: [number, number, number][] = [
      pt(base, -bw / 2, by1, bz0),
      pt(base, bw / 2, by1, bz0),
      pt(base, bw / 2, by1, bz1),
      pt(base, -bw / 2, by1, bz1),
    ]
    const mCorners: [number, number, number][] = [
      pt(base, -bw / 2, (by0 + by1) / 2, bz0),
      pt(base, bw / 2, (by0 + by1) / 2, bz0),
      pt(base, bw / 2, (by0 + by1) / 2, bz1),
      pt(base, -bw / 2, (by0 + by1) / 2, bz1),
    ]
    for (let i = 0; i < 4; i++) {
      const next = (i + 1) % 4
      bag.beam('steel', bCorners[i], tCorners[i], 0.055)
      bag.beam('steel', tCorners[i], tCorners[next], 0.05)
      bag.beam('steel', mCorners[i], mCorners[next], 0.038)
      // intermediate vertical stanchion along the long rear edge
      if (i === 2) {
        const bm = pt(base, 0, by0, bz1)
        const tm = pt(base, 0, by1, bz1)
        bag.beam('steel', bm, tm, 0.045)
        for (const sx of [-bw / 4, bw / 4]) {
          bag.beam('steel', pt(base, sx, by0, bz1), pt(base, sx, by1, bz1), 0.04)
        }
      }
    }
    // basket floor grate
    bag.quad('darkSteel', [bCorners[0], bCorners[1], bCorners[2], bCorners[3]])

    // thin vertical rod + glowing red aviation beacon at top-right of the rack
    const rodBase = pt(base, w * 0.28, MAST_HEIGHT + h / 2 - 0.1, -0.35)
    const rodTop = pt(base, w * 0.28, MAST_HEIGHT + h / 2 + 1.45, -0.35)
    bag.tube('steel', rodBase, rodTop, 0.028, 6)
    bag.tube('beaconBase', pt(base, w * 0.28, MAST_HEIGHT + h / 2 + 1.38, -0.35), pt(base, w * 0.28, MAST_HEIGHT + h / 2 + 1.5, -0.35), 0.08, 8)
    const beaconGeo = new SphereGeometry(0.085, 10, 8)
    beaconGeo.translate(rodTop[0], rodTop[1] + 0.08, rodTop[2])
    bag.add('beacon', beaconGeo)
  }
}
